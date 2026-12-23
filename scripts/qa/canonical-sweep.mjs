/**
 * Canonical / noindex consistency sweep. GET requests only.
 *
 *   node scripts/qa/crawl.mjs --base https://www.title24directory.com --out /tmp/crawl
 *   node scripts/qa/canonical-sweep.mjs --crawl /tmp/crawl [--no-probe] [--out /tmp/crawl]
 *
 * Part 1 reads the crawl and checks every URL against the rules a search engine
 * holds a site to: what the sitemap lists must be a 200, indexable and its own
 * canonical; a page must not say "noindex" and "the real page is over there" at
 * once; a canonical must land on a page that can itself be indexed.
 *
 * Part 2 asks the server (the crawl's --base) for URLs no page links to but
 * anyone can type or mint: trailing slashes, upper case, tracking parameters,
 * out-of-range pages, searches, unknown slugs. Each has one right answer, set
 * out in PROBES below.
 *
 * Findings are 'error' (two signals contradict each other), 'warn' (a gap worth
 * a decision) or 'info' (intended; counted so a change shows up). Writes
 * canonical-sweep.json. Exits 1 on any error.
 */
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { arg, kind, pathOf, originOf, robotsOf, readHead, loadCrawl, decode } from './lib.mjs'

const dir = arg('crawl')
if (!dir) {
  console.error('usage: canonical-sweep.mjs --crawl <dir written by crawl.mjs> [--no-probe] [--out <dir>]')
  process.exit(2)
}
const out = arg('out', dir)
const crawl = loadCrawl(dir)
const { pages, sitemapSet, siteOrigin } = crawl
const all = Object.values(pages)
const html = all.filter(p => p.status === 200 && p.canonical !== undefined)

const findings = []
function finding(level, rule, urls, note = '') {
  findings.push({ level, rule, count: urls.length, note, urls })
}
const noindex = p => robotsOf(p).noindex
const canonPath = p => (p.canonical?.length ? pathOf(p.canonical[0]) : null)
const selfCanonical = p => canonPath(p) === p.path
const byKind = ps => {
  const t = {}
  for (const p of ps) t[kind(p.path)] = (t[kind(p.path)] ?? 0) + 1
  return Object.entries(t).map(([k, n]) => `${n} ${k}`).join(', ')
}

// ---- A. what the sitemap promises -------------------------------------------
const listed = crawl.sitemap.map(path => pages[path] ?? { path, status: null })
finding('error', 'sitemap URL does not answer 200', listed.filter(p => p.status !== 200).map(p => `${p.path} (${p.status})`))
finding('error', 'sitemap URL is noindex', listed.filter(p => p.status === 200 && noindex(p)).map(p => p.path))
finding('error', 'sitemap URL has no canonical', listed.filter(p => p.status === 200 && !p.canonical?.length).map(p => p.path))
finding('error', 'sitemap URL canonicalises to another URL', listed.filter(p => p.status === 200 && p.canonical?.length && !selfCanonical(p)).map(p => `${p.path} -> ${p.canonical[0]}`))
finding('error', 'sitemap <loc> on a host other than the first one listed', crawl.locs.filter(l => originOf(l) !== siteOrigin))
finding('error', 'sitemap lists the same URL twice', crawl.sitemap.filter((p, i, a) => a.indexOf(p) !== i))

// ---- B. tags a crawler can actually read ------------------------------------
finding('error', 'canonical on a host other than the sitemap host', html.filter(p => p.canonical.some(c => originOf(c) !== siteOrigin)).map(p => `${p.path} -> ${p.canonical.join(' | ')}`))
finding('error', 'more than one canonical tag', html.filter(p => p.canonical.length > 1).map(p => `${p.path} -> ${p.canonical.join(' | ')}`))
finding('error', 'canonical outside <head>', html.filter(p => p.canonical.length && p.canonicalIn !== 'head').map(p => p.path))
finding('error', 'robots meta outside <head>', html.filter(p => p.robots.length && p.robotsIn !== 'head').map(p => p.path))
finding('error', 'title outside <head>, or missing', html.filter(p => p.titleIn !== 'head').map(p => p.path))
finding('error', 'robots meta says both index and noindex', html.filter(p => {
  const { meta, header } = robotsOf(p)
  const d = [...meta, ...header]
  return d.includes('noindex') && d.includes('index')
}).map(p => `${p.path}: ${[...p.robots, p.xRobots].filter(Boolean).join(' | ')}`))
finding('error', 'X-Robots-Tag header and robots meta disagree on noindex', html.filter(p => {
  const { meta, header } = robotsOf(p)
  if (!header.length || !meta.length) return false
  return (meta.includes('noindex') || meta.includes('none')) !== (header.includes('noindex') || header.includes('none'))
}).map(p => `${p.path}: meta "${p.robots.join(' | ')}" header "${p.xRobots}"`))

// ---- C. contradictions ------------------------------------------------------
finding('error', 'noindex page whose canonical names a different URL', html.filter(p => noindex(p) && p.canonical.length && !selfCanonical(p)).map(p => `${p.path} -> ${p.canonical[0]}`),
  'Two instructions that cannot both be followed: drop this page, and treat that one as this page.')
const pointing = html.filter(p => !noindex(p) && p.canonical.length && !selfCanonical(p))
const targetProblems = []
const untested = []
for (const p of pointing) {
  const t = pages[canonPath(p)]
  if (!t) untested.push(`${p.path} -> ${p.canonical[0]}`)
  else if (t.status !== 200) targetProblems.push(`${p.path} -> ${p.canonical[0]} (answers ${t.status})`)
  else if (noindex(t)) targetProblems.push(`${p.path} -> ${p.canonical[0]} (noindex)`)
  else if (t.canonical?.length && !selfCanonical(t)) targetProblems.push(`${p.path} -> ${p.canonical[0]} (which canonicalises on to ${t.canonical[0]})`)
}
finding('error', 'canonical lands on a page that is not a 200, is noindex, or canonicalises on again', targetProblems)
finding('warn', 'canonical names a URL the crawl never fetched', untested)
const selfNoindex = html.filter(p => noindex(p) && p.canonical.length && selfCanonical(p))
finding('info', 'noindex page with a canonical naming itself', selfNoindex.map(p => p.path),
  `Not a contradiction: the canonical names no other page. ${byKind(selfNoindex)}.`)
const noindexFollowLost = html.filter(p => noindex(p) && robotsOf(p).nofollow)
finding('info', 'noindex page that also says nofollow', noindexFollowLost.map(p => p.path), byKind(noindexFollowLost))

// ---- D. coverage ------------------------------------------------------------
const unlisted = html.filter(p => !noindex(p) && selfCanonical(p) && !sitemapSet.has(p.path))
// /directory?page=N is the one kind left out on purpose: a crawl path to the
// listings, not a page anyone should land on from a search.
const paged = p => /^\/directory\?page=\d+$/.test(p.path)
finding('warn', 'indexable, self-canonical page that the sitemap leaves out', unlisted.filter(p => !paged(p)).map(p => p.path), byKind(unlisted.filter(p => !paged(p))))
finding('info', 'pages 2+ of /directory: indexable and self-canonical, left out of the sitemap on purpose', unlisted.filter(paged).map(p => p.path))
finding('info', 'indexable page that hands its canonical to another URL', pointing.map(p => `${p.path} -> ${p.canonical[0]}`), byKind(pointing))
const bare = html.filter(p => !noindex(p) && !p.canonical.length)
finding('warn', 'indexable page with no canonical', bare.map(p => p.path), byKind(bare))
const noindexed = html.filter(noindex)
finding('info', 'noindex pages reached by the crawl', noindexed.map(p => p.path), byKind(noindexed))

// ---- E. redirects the crawl met ---------------------------------------------
const redirects = all.filter(p => p.status >= 300 && p.status < 400)
finding('error', 'redirect that does not land on an indexable 200 in one hop', redirects.filter(p => {
  const t = pages[pathOf(p.location ?? '', crawl.base + p.path)]
  return !t || t.status !== 200 || noindex(t)
}).map(p => `${p.path} -> ${p.location}`))
finding('info', 'redirects met by the crawl', redirects.map(p => `${p.path} -> ${p.location} (${p.status})`))

// ---- F. the same page twice, as a crawler sees it ---------------------------
const indexableListed = listed.filter(p => p.status === 200 && !noindex(p))
function duplicates(field) {
  const groups = new Map()
  for (const p of indexableListed) {
    const v = (p[field] ?? '').trim()
    if (!groups.has(v)) groups.set(v, [])
    groups.get(v).push(p.path)
  }
  return [...groups].filter(([v, paths]) => v && paths.length > 1).map(([v, paths]) => `${paths.length}x "${v.slice(0, 70)}": ${paths.slice(0, 4).join(', ')}${paths.length > 4 ? ', ...' : ''}`)
}
finding('warn', 'sitemap pages sharing one <title>', duplicates('title'))
finding('warn', 'sitemap pages sharing one meta description', duplicates('description'))
finding('warn', 'sitemap page with no meta description', indexableListed.filter(p => !(p.description ?? '').trim()).map(p => p.path))

// ---- G. the other places a page names URLs ----------------------------------
// og:url and structured data are read alongside the canonical. One naming an
// address the canonical does not is a second opinion about where the page lives.
const ogMismatch = []
const schemaStrays = new Map()
for (const p of indexableListed) {
  const body = crawl.body(p)
  const og = /<meta\b[^>]*property="og:url"[^>]*>/i.exec(body)?.[0].match(/\bcontent="([^"]*)"/i)?.[1]
  if (og !== undefined && pathOf(decode(og)) !== p.path) ogMismatch.push(`${p.path}: og:url ${decode(og)}`)
  for (const block of body.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)) {
    for (const m of block[1].matchAll(/"(https?:\/\/[^"\\]+)"/g)) {
      const url = m[1]
      if (originOf(url) !== siteOrigin && !/title24directory\.com|title24-directory\.vercel\.app/.test(url)) continue
      const path = pathOf(url.split('#')[0])
      // Images and other files are not pages and carry no canonical.
      if (/\.(png|jpe?g|svg|webp|ico|js|css|xml|txt)$|opengraph-image|\/badge\//.test(path)) continue
      const t = pages[path]
      const reason = originOf(url) !== siteOrigin ? `on ${originOf(url)}`
        : !t ? 'not a URL the crawl found'
        : t.status !== 200 ? `answers ${t.status}`
        : noindex(t) ? 'noindex'
        : t.canonical?.length && !selfCanonical(t) ? `canonicalises to ${t.canonical[0]}`
        : null
      if (!reason) continue
      const key = `${url} (${reason})`
      schemaStrays.set(key, [...(schemaStrays.get(key) ?? []), p.path])
    }
  }
}
finding('error', 'og:url differs from the canonical', ogMismatch)
finding('warn', 'structured data names a site URL that is not an indexable canonical page',
  [...schemaStrays].map(([k, on]) => `${k} on ${on.length} page(s), e.g. ${on[0]}`))

// ---- H. URLs nobody links to ------------------------------------------------
// Each probe states the one right answer. `canonical` is a path; `noCanonical`
// means the page must not name one; `to` is where a redirect must point.
const LOCAL = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(new URL(crawl.base).hostname)
const first = k => crawl.sitemap.find(p => kind(p) === k)
const sample = { city: first('city'), county: first('county'), zone: first('zone'), rater: first('rater'), guide: first('guide') }
const noindexCity = html.find(p => kind(p.path) === 'city' && noindex(p))?.path
const PROBES = [
  // A tracking parameter must not mint a second indexable copy.
  ...['/', '/directory', '/resources', sample.city, sample.county, sample.zone, sample.rater, sample.guide].filter(Boolean)
    .map(p => ({ path: `${p}?utm_source=sweep`, expect: { status: 200, index: true, canonical: p }, why: 'tracking parameter canonicalises to the clean URL' })),
  // Next answers a trailing slash with a 308 to the bare path.
  ...['/directory', sample.city, sample.rater, sample.guide].filter(Boolean)
    .map(p => ({ path: `${p}/`, expect: { status: 308, to: p }, why: 'trailing slash redirects to the one true URL' })),
  // Paths are case-sensitive, so the capitalised form is a 404 in production.
  // NEVER send these to a build running on a case-insensitive disk (macOS):
  // Next renders the 404 and saves it under the upper-case name, which on that
  // disk is the same file as the real page, and the real page then answers 404
  // until the next build. Seen on 2026-12-22; hence the localhost guard.
  // A UUID is the same listing in either case, so only slugs are tried.
  ...(LOCAL ? [] : [sample.city, sample.rater, sample.guide].filter(p => p && !/[0-9a-f]{8}-[0-9a-f-]{27}$/i.test(p))
    .map(p => ({ path: p.replace(/[^/]+$/, s => s.toUpperCase()), expect: { status: 404 }, why: 'upper-case slug is not a page' }))),
  { path: '/directory?page=1', expect: { status: 200, index: true, canonical: '/directory' }, why: 'page 1 is /directory' },
  { path: '/directory?page=2', expect: { status: 200, index: true, canonical: '/directory?page=2' }, why: 'each page of the list is its own canonical' },
  { path: '/directory?page=0', expect: { status: 200, index: true, canonical: '/directory' }, why: 'a nonsense page number falls back to page 1' },
  { path: '/directory?page=abc', expect: { status: 200, index: true, canonical: '/directory' }, why: 'a nonsense page number falls back to page 1' },
  { path: '/directory?page=99', expect: { status: 404 }, why: 'past the last page is not a page' },
  { path: '/directory?foo=bar', expect: { status: 200, index: true, canonical: '/directory' }, why: 'an unknown parameter canonicalises to the clean URL' },
  { path: '/directory?type=hers', expect: { status: 200, index: true, canonical: '/directory' }, why: 'a service filter is a view of /directory' },
  { path: '/directory?type=bogus', expect: { status: 200, index: false, noCanonical: true }, why: 'a filter we do not offer stays out of the index' },
  { path: '/directory?q=zzzzqqq', expect: { status: 200, index: false, noCanonical: true }, why: 'a search stays out of the index (empty results would be a Soft 404)' },
  { path: '/directory?q=hers', expect: { status: 200, index: false, noCanonical: true }, why: 'a search stays out of the index' },
  { path: '/directory?county=los-angeles', expect: { status: 200, index: false, noCanonical: true }, why: 'a county filter has a county page of its own' },
  { path: '/directory?q=%7Bsearch_term_string%7D', expect: { status: 404 }, why: 'the unfilled search template (the Soft 404 pattern) is a real 404' },
  { path: '/directory?q={search_term_string}', expect: { status: 404 }, why: 'the same template, unencoded' },
  { path: '/directory/nowhere-ca', expect: { status: 404 }, why: 'unknown city' },
  { path: '/directory/county/nowhere', expect: { status: 404 }, why: 'unknown county' },
  { path: '/directory/zone/17', expect: { status: 404 }, why: 'there are 16 climate zones' },
  { path: '/directory/zone/0', expect: { status: 404 }, why: 'there are 16 climate zones' },
  { path: '/directory/rater/no-such-listing', expect: { status: 404 }, why: 'unknown listing' },
  { path: '/directory/rater/00000000-0000-4000-8000-000000000000', expect: { status: 404 }, why: 'unknown listing id' },
  { path: '/resources/no-such-guide', expect: { status: 404 }, why: 'unknown guide' },
  { path: '/claim', expect: { status: 200, index: false, noCanonical: true }, why: 'forms about one listing stay out of the index' },
  { path: '/claim/verify', expect: { status: 200, index: false, noCanonical: true }, why: 'forms about one listing stay out of the index' },
  { path: '/admin/login', expect: { status: 200, index: false }, why: 'the admin area stays out of the index' },
  ...(noindexCity ? [{ path: noindexCity, expect: { status: 200, index: false, follow: true, canonical: noindexCity }, why: 'a city no listing names is noindex, follow' }] : []),
]

async function probe({ path, expect, why, origin = crawl.base }) {
  let res
  try {
    res = await fetch(origin + path, { redirect: 'manual', signal: AbortSignal.timeout(60_000), headers: { 'user-agent': 'Mozilla/5.0 (compatible; SiteQA/1.0)' } })
  } catch (err) {
    return { path, why, pass: false, got: `no answer: ${err}` }
  }
  const body = await res.text()
  const head = readHead(body)
  const robots = robotsOf({ robots: head.robots, xRobots: res.headers.get('x-robots-tag') })
  const got = { status: res.status }
  const wrong = []
  if (res.status !== expect.status && !(expect.status === 308 && res.status === 301)) wrong.push(`status ${res.status}, expected ${expect.status}`)
  if (expect.to !== undefined) {
    got.to = pathOf(res.headers.get('location') ?? '', origin + path)
    if (got.to !== expect.to) wrong.push(`redirects to ${got.to}, expected ${expect.to}`)
  }
  if (expect.toOrigin !== undefined) {
    got.toOrigin = originOf(new URL(res.headers.get('location') ?? '', origin + path).href)
    if (got.toOrigin !== expect.toOrigin) wrong.push(`redirects to ${got.toOrigin}, expected ${expect.toOrigin}`)
  }
  if (res.status === 200) {
    got.index = !robots.noindex
    got.canonical = head.canonical.map(c => pathOf(c))
    if (expect.index !== undefined && got.index !== expect.index) wrong.push(expect.index ? 'is noindex, expected indexable' : 'is indexable, expected noindex')
    if (expect.follow && robots.nofollow) wrong.push('says nofollow, expected follow')
    if (expect.canonical !== undefined && (got.canonical.length !== 1 || got.canonical[0] !== expect.canonical)) wrong.push(`canonical ${got.canonical.join(' | ') || 'missing'}, expected ${expect.canonical}`)
    if (expect.noCanonical && got.canonical.length) wrong.push(`canonical ${got.canonical.join(' | ')}, expected none`)
    if (head.canonical.some(c => originOf(c) !== siteOrigin)) wrong.push(`canonical on ${head.canonical.map(originOf).join(' | ')}, expected ${siteOrigin}`)
  }
  // A 404 that a crawler could still index is the definition of a Soft 404.
  if (res.status === 404 && !robots.noindex) wrong.push('404 without noindex')
  return { path: origin === crawl.base ? path : origin + path, why, pass: !wrong.length, got, wrong }
}

// Every other address the site answers at must hand over to the canonical host
// with a permanent redirect. Only the real host can be asked this.
const HOST_PROBES = []
if (new URL(crawl.base).origin === siteOrigin) {
  const { host } = new URL(siteOrigin)
  const apex = host.replace(/^www\./, '')
  const path = sample.city ?? '/directory'
  // http on the apex takes two hops (to https, then to www); the first is checked here.
  HOST_PROBES.push(
    { origin: `https://${apex}`, path, expect: { status: 308, to: path, toOrigin: siteOrigin }, why: 'the bare domain redirects to www' },
    { origin: `http://${host}`, path, expect: { status: 308, to: path, toOrigin: siteOrigin }, why: 'http redirects to https' },
    { origin: `http://${apex}`, path, expect: { status: 308, to: path, toOrigin: `https://${apex}` }, why: 'http on the bare domain redirects to https first' },
    { origin: 'https://title24-directory.vercel.app', path, expect: { status: 308, to: path, toOrigin: siteOrigin }, why: 'the Vercel address redirects to the real domain' },
  )
}

let probes = []
if (!process.argv.includes('--no-probe')) {
  for (const p of [...PROBES, ...HOST_PROBES]) probes.push(await probe(p))
  finding('error', 'URL variant answered differently from its one right answer', probes.filter(p => !p.pass).map(p => `${p.path}: ${p.wrong?.join('; ') ?? p.got} [${p.why}]`))
}

// ---- report -----------------------------------------------------------------
const counts = level => findings.filter(f => f.level === level && f.count).length
writeFileSync(join(out, 'canonical-sweep.json'), JSON.stringify({ base: crawl.base, crawledAt: crawl.at, siteOrigin, urls: all.length, sitemapUrls: crawl.sitemap.length, findings, probes }, null, 1))

console.log(`${all.length} URLs from the crawl of ${crawl.base}; ${crawl.sitemap.length} in the sitemap; canonical host ${siteOrigin}`)
console.log(`  200 HTML pages: ${html.length} (${html.filter(p => !noindex(p)).length} indexable, ${noindexed.length} noindex)`)
for (const level of ['error', 'warn', 'info']) {
  console.log(`\n${level.toUpperCase()}`)
  for (const f of findings.filter(f => f.level === level)) {
    console.log(`  ${String(f.count).padStart(4)}  ${f.rule}${f.note && f.count ? `  (${f.note})` : ''}`)
    if (level !== 'info' || f.count <= 12) for (const u of f.urls.slice(0, 12)) console.log(`          ${u}`)
    if (level !== 'info' && f.urls.length > 12) console.log(`          ... ${f.urls.length - 12} more in canonical-sweep.json`)
  }
}
if (probes.length) console.log(`\nURL variants probed: ${probes.length}, as expected: ${probes.filter(p => p.pass).length}${LOCAL ? ' (upper-case and host-redirect probes only run against the live site)' : ''}`)
console.log(counts('error') ? `\nFAIL: ${counts('error')} rule(s) with contradictions` : `\nPASS: no contradictory signals (${counts('warn')} rule(s) with warnings to read)`)
console.log(`wrote ${join(out, 'canonical-sweep.json')}`)
process.exit(counts('error') ? 1 : 0)
