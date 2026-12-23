/**
 * Internal-link audit of a finished crawl. Reads the crawl; fetches nothing.
 *
 *   node scripts/qa/crawl.mjs --base https://www.title24directory.com --out /tmp/crawl
 *   node scripts/qa/link-audit.mjs --crawl /tmp/crawl [--min 3] [--out /tmp/crawl]
 *
 * For every URL in the sitemap it answers the two questions behind "Discovered,
 * currently not indexed": how far is the page from the homepage, and how many
 * other pages vouch for it. A link only counts toward a page when Google would
 * count it: it sits on a 200 page that is itself indexable, it is in the HTML
 * as served, and it is not rel="nofollow". Links on noindex pages are tallied
 * separately, because a page kept out of the index long enough stops passing
 * its links on.
 *
 * Writes link-audit.json (totals and every finding) and link-audit.csv (one row
 * per sitemap URL). Exits 1 if a sitemap URL is unreachable through counting
 * links or any internal link is broken. Pages with fewer than --min counting
 * inlinks are listed as a warning: thin support is a weakness, not a defect.
 */
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { arg, kind, pathOf, robotsOf, readLinks, loadCrawl, median, csv, originOf } from './lib.mjs'

const dir = arg('crawl')
if (!dir) {
  console.error('usage: link-audit.mjs --crawl <dir written by crawl.mjs> [--min 3] [--out <dir>]')
  process.exit(2)
}
const out = arg('out', dir)
const min = Number(arg('min', 3))
const crawl = loadCrawl(dir)
const { pages } = crawl
const siteHosts = new Set([new URL(crawl.base).host, 'www.title24directory.com', 'title24directory.com'])

const ok = p => p?.status === 200
const indexable = p => ok(p) && !robotsOf(p).noindex
/** A redirect is followed to where it lands, so a link to an old URL counts for the new one. */
function land(path, hops = 0) {
  const p = pages[path]
  if (!p || !p.location || p.status < 300 || p.status >= 400 || hops > 5) return path
  return land(pathOf(p.location, crawl.base + path), hops + 1)
}

// ---- every link on every page ------------------------------------------------
const edges = []
for (const p of Object.values(pages)) {
  if (!ok(p) || !p.file || !p.links?.length) continue
  const pageNofollow = robotsOf(p).nofollow
  for (const l of readLinks(crawl.body(p))) {
    let u
    try {
      u = new URL(l.href, crawl.base + p.path)
    } catch {
      continue
    }
    if (!/^https?:$/.test(u.protocol) || !siteHosts.has(u.host)) continue
    const raw = u.pathname + u.search
    edges.push({
      from: p.path,
      raw,
      to: land(raw),
      fragment: u.hash,
      // An absolute link naming a host or scheme other than the canonical one
      // costs a redirect on every crawl of it.
      offHost: /^https?:/i.test(l.href) && originOf(l.href) !== crawl.siteOrigin,
      follow: !l.nofollow && !pageNofollow,
      hidden: l.hidden,
      region: l.region,
      text: l.text,
      fromIndexable: indexable(p),
    })
  }
}

// ---- clicks from "/" over counting links only -------------------------------
const counting = e => e.follow && !e.hidden && e.fromIndexable
const outgoing = new Map()
for (const e of edges) {
  if (!counting(e)) continue
  if (!outgoing.has(e.from)) outgoing.set(e.from, new Set())
  outgoing.get(e.from).add(e.to)
}
const strictDepth = new Map([['/', 0]])
for (let frontier = ['/'], d = 1; frontier.length; d++) {
  const next = []
  for (const from of frontier) {
    for (const to of outgoing.get(from) ?? []) {
      if (strictDepth.has(to)) continue
      strictDepth.set(to, d)
      next.push(to)
    }
  }
  frontier = next
}

// ---- per sitemap URL --------------------------------------------------------
const inbound = new Map()
for (const e of edges) {
  if (e.to === e.from) continue
  if (!inbound.has(e.to)) inbound.set(e.to, [])
  inbound.get(e.to).push(e)
}
const uniq = (es, f = () => true) => new Set(es.filter(f).map(e => e.from)).size
const rows = crawl.sitemap.map(path => {
  const es = inbound.get(path) ?? []
  const anchors = new Map()
  for (const e of es.filter(counting)) anchors.set(e.text, (anchors.get(e.text) ?? 0) + 1)
  return {
    path,
    kind: kind(path),
    status: pages[path]?.status ?? null,
    depth: pages[path]?.depth ?? null,
    strictDepth: strictDepth.get(path) ?? null,
    inAny: uniq(es),
    inCounting: uniq(es, counting),
    inMain: uniq(es, e => counting(e) && e.region === 'main'),
    inFromNoindex: uniq(es, e => !e.fromIndexable),
    inNofollowOnly: uniq(es, e => !e.follow) && !uniq(es, e => e.follow) ? 1 : 0,
    anchors: anchors.size,
    topAnchor: [...anchors].sort((a, b) => b[1] - a[1])[0]?.[0] ?? '',
  }
})

const kinds = [...new Set(rows.map(r => r.kind))]
const byKind = kinds.map(k => {
  const rs = rows.filter(r => r.kind === k)
  const depths = {}
  for (const r of rs) depths[r.strictDepth ?? 'unreachable'] = (depths[r.strictDepth ?? 'unreachable'] ?? 0) + 1
  const ins = rs.map(r => r.inCounting)
  const mains = rs.map(r => r.inMain)
  return {
    kind: k, urls: rs.length, depths,
    inCounting: { min: Math.min(...ins), median: median(ins), max: Math.max(...ins) },
    inMain: { min: Math.min(...mains), median: median(mains), max: Math.max(...mains) },
    belowMin: rs.filter(r => r.inCounting < min).length,
  }
})

// ---- link hygiene across the whole site -------------------------------------
const group = (es, key) => {
  const m = new Map()
  for (const e of es) {
    const k = key(e)
    if (!m.has(k)) m.set(k, { target: k, links: 0, pages: new Set() })
    const g = m.get(k)
    g.links++
    g.pages.add(e.from)
  }
  return [...m.values()].map(g => ({ target: g.target, links: g.links, pages: g.pages.size, example: [...g.pages][0] })).sort((a, b) => b.links - a.links)
}
const targetOf = e => pages[e.to]
const broken = edges.filter(e => !ok(targetOf(e)))
const viaRedirect = edges.filter(e => e.raw !== e.to)
const toNoindex = edges.filter(e => ok(targetOf(e)) && robotsOf(targetOf(e)).noindex)
const nonCanonical = edges.filter(e => {
  const t = targetOf(e)
  if (!indexable(t) || !t.canonical?.length) return false
  return pathOf(t.canonical[0]) !== e.to
})
const nofollowToIndexable = edges.filter(e => !e.follow && indexable(targetOf(e)))
const emptyAnchor = edges.filter(e => !e.text)
const offHost = edges.filter(e => e.offHost)
const hidden = edges.filter(e => e.hidden)

const summary = {
  crawl: { base: crawl.base, at: crawl.at, urls: Object.keys(pages).length, sitemapUrls: crawl.sitemap.length },
  links: {
    total: edges.length,
    uniquePairs: new Set(edges.map(e => `${e.from} ${e.to}`)).size,
    counting: edges.filter(counting).length,
    onNoindexPages: edges.filter(e => !e.fromIndexable).length,
    nofollow: edges.filter(e => !e.follow).length,
    byRegion: Object.fromEntries(['header', 'main', 'footer', 'other'].map(r => [r, edges.filter(e => e.region === r).length])),
  },
  sitemap: {
    unreachableByCountingLinks: rows.filter(r => r.strictDepth == null).map(r => r.path),
    belowMin: rows.filter(r => r.inCounting < min).map(r => ({ path: r.path, inCounting: r.inCounting })),
    maxStrictDepth: Math.max(...rows.map(r => r.strictDepth ?? -1)),
    byKind,
  },
  hygiene: {
    broken: { links: broken.length, targets: group(broken, e => e.to) },
    viaRedirect: { links: viaRedirect.length, targets: group(viaRedirect, e => e.raw).slice(0, 50) },
    toNoindex: {
      links: toNoindex.length,
      shareOfAllLinks: +(toNoindex.length / edges.length).toFixed(4),
      followed: toNoindex.filter(e => e.follow).length,
      // The ones that spend crawl on a page Google is told to drop.
      counting: toNoindex.filter(counting).length,
      byKind: Object.fromEntries([...new Set(toNoindex.map(e => kind(e.to)))].map(k => [k, {
        links: toNoindex.filter(e => kind(e.to) === k).length,
        followed: toNoindex.filter(e => kind(e.to) === k && e.follow).length,
        counting: toNoindex.filter(e => kind(e.to) === k && counting(e)).length,
        targets: new Set(toNoindex.filter(e => kind(e.to) === k).map(e => e.to)).size,
      }])),
    },
    toNonCanonicalUrl: { links: nonCanonical.length, targets: group(nonCanonical, e => e.to) },
    nofollowToIndexable: { links: nofollowToIndexable.length, targets: group(nofollowToIndexable, e => e.to).slice(0, 50) },
    emptyAnchor: { links: emptyAnchor.length, targets: group(emptyAnchor, e => e.to).slice(0, 50) },
    offHost: { links: offHost.length, targets: group(offHost, e => e.to).slice(0, 50) },
    hidden: { links: hidden.length, targets: group(hidden, e => e.to).slice(0, 50) },
  },
}

writeFileSync(join(out, 'link-audit.json'), JSON.stringify(summary, null, 1))
writeFileSync(join(out, 'link-audit.csv'), csv([
  ['path', 'kind', 'status', 'depth_any_link', 'depth_counting_links', 'inlinks_any', 'inlinks_counting', 'inlinks_counting_in_main', 'inlinks_from_noindex_pages', 'distinct_anchors', 'top_anchor'],
  ...rows.map(r => [r.path, r.kind, r.status, r.depth, r.strictDepth, r.inAny, r.inCounting, r.inMain, r.inFromNoindex, r.anchors, r.topAnchor]),
]))

// ---- report -----------------------------------------------------------------
const L = summary.links
console.log(`${summary.crawl.urls} URLs crawled at ${crawl.base}, ${summary.crawl.sitemapUrls} in the sitemap`)
console.log(`${L.total} internal links (${L.uniquePairs} page pairs): ${L.counting} counting, ${L.onNoindexPages} on noindex pages, ${L.nofollow} nofollow`)
console.log(`by region: header ${L.byRegion.header}, main ${L.byRegion.main}, footer ${L.byRegion.footer}, other ${L.byRegion.other}`)
console.log('\nsitemap URLs, counting links only (clicks from /; pages linking in; of those, linking from <main>)')
for (const k of byKind) {
  const d = Object.entries(k.depths).map(([depth, n]) => `${n} at ${depth}`).join(', ')
  console.log(`  ${k.kind.padEnd(10)} ${String(k.urls).padStart(4)}  clicks: ${d}  |  inlinks min ${k.inCounting.min} / median ${k.inCounting.median} / max ${k.inCounting.max}  |  from main min ${k.inMain.min} / median ${k.inMain.median}  |  under ${min}: ${k.belowMin}`)
}
const H = summary.hygiene
console.log('\nhygiene')
console.log(`  broken links (target not 200): ${H.broken.links}`)
console.log(`  links that go through a redirect: ${H.viaRedirect.links}`)
console.log(`  links to noindex pages: ${H.toNoindex.links} (${(H.toNoindex.shareOfAllLinks * 100).toFixed(1)}% of all); followed: ${H.toNoindex.followed}; followed and on an indexable page: ${H.toNoindex.counting}`)
for (const [k, v] of Object.entries(H.toNoindex.byKind)) console.log(`      ${k}: ${v.links} links to ${v.targets} pages; ${v.followed} followed; ${v.counting} followed and on an indexable page`)
console.log(`  links to a URL that canonicalises elsewhere: ${H.toNonCanonicalUrl.links} (${H.toNonCanonicalUrl.targets.length} targets)`)
console.log(`  nofollow links to indexable pages: ${H.nofollowToIndexable.links}`)
console.log(`  links with no anchor text: ${H.emptyAnchor.links}`)
console.log(`  absolute links off the canonical host: ${H.offHost.links}`)
console.log(`  links in markup hidden until a script runs: ${H.hidden.links}`)

const weak = summary.sitemap.belowMin
if (weak.length) {
  console.log(`\nWARN: ${weak.length} sitemap URLs with fewer than ${min} counting inlinks`)
  for (const k of kinds) {
    const ws = weak.filter(w => kind(w.path) === k)
    if (ws.length) console.log(`  ${k}: ${ws.slice(0, 8).map(w => `${w.path} (${w.inCounting})`).join(', ')}${ws.length > 8 ? `, ... ${ws.length - 8} more in link-audit.json` : ''}`)
  }
}
const failures = [
  summary.sitemap.unreachableByCountingLinks.length && `${summary.sitemap.unreachableByCountingLinks.length} sitemap URLs unreachable by counting links`,
  H.broken.links && `${H.broken.links} broken internal links`,
].filter(Boolean)
console.log(failures.length ? `\nFAIL: ${failures.join('; ')}` : '\nPASS: every sitemap URL is reachable from / by counting links; no broken internal links')
console.log(`wrote ${join(out, 'link-audit.json')} and link-audit.csv`)
process.exit(failures.length ? 1 : 0)
