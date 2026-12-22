/**
 * Acceptance crawl for readable rater URLs. Read-only: GET requests only.
 *
 *   npx tsx scripts/verify-rater-slugs.ts --base https://www.title24directory.com \
 *     --ids scripts/data/rater-uuids-2026-12-22.txt [--concurrency 8]
 *
 * --ids is a list of listing UUIDs, one per line, that were public before slugs
 * shipped. Exits 1 if any check fails, 2 on bad usage.
 *
 * Canonicals and sitemap entries name the production host whatever --base is,
 * so URLs are compared by path and fetched from --base.
 */
import { readFileSync } from 'node:fs'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const RATER_PATH = /^\/directory\/rater\/([^/?#]+)$/
const TIMEOUT_MS = 30_000

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`)
  return i === -1 ? undefined : process.argv[i + 1]
}

const baseArg = arg('base')
const idsFile = arg('ids')
const concurrency = Number(arg('concurrency') ?? 8)
if (!baseArg || !idsFile || !Number.isInteger(concurrency) || concurrency < 1) {
  console.error('usage: verify-rater-slugs.ts --base <url> --ids <file> [--concurrency 8]')
  process.exit(2)
}
const base = new URL(baseArg).origin
const ids = [...new Set(readFileSync(idsFile, 'utf8').split(/\s+/).filter(Boolean))]
if (!ids.length || ids.some(id => !UUID.test(id))) {
  console.error(`${idsFile}: expected one UUID per line`)
  process.exit(2)
}

type Page = { status: number; location: string | null; body: string }

async function get(path: string): Promise<Page> {
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(base + path, { redirect: 'manual', signal: AbortSignal.timeout(TIMEOUT_MS) })
      return { status: res.status, location: res.headers.get('location'), body: await res.text() }
    } catch (err) {
      // One retry, for a dropped connection only. A wrong answer is never retried.
      if (attempt === 2) return { status: 0, location: null, body: String(err) }
    }
  }
}

async function each<T>(items: readonly T[], fn: (item: T) => Promise<void>): Promise<void> {
  let next = 0
  await Promise.all(
    Array.from({ length: Math.min(concurrency, items.length) }, async () => {
      while (next < items.length) await fn(items[next++])
    }),
  )
}

const decode = (s: string) => s.replace(/&amp;/g, '&').replace(/&#x27;/g, "'").replace(/&quot;/g, '"')
const pathOf = (url: string) => {
  const u = new URL(url, base)
  return u.pathname + u.search
}

/** Attribute `want` of the first <tag> that also has key="value". */
function tagAttr(html: string, tag: string, key: string, value: string, want: string): string | null {
  for (const [el] of html.matchAll(new RegExp(`<${tag}\\b[^>]*>`, 'gi'))) {
    if (!el.includes(`${key}="${value}"`)) continue
    const m = el.match(new RegExp(`\\b${want}="([^"]*)"`, 'i'))
    if (m) return decode(m[1])
  }
  return null
}

let failedChecks = 0
function report(name: string, problems: string[], detail: string) {
  console.log(`${problems.length ? 'FAIL' : 'PASS'}  ${name}: ${detail}`)
  for (const p of problems.slice(0, 10)) console.log(`        ${p}`)
  if (problems.length > 10) console.log(`        ...and ${problems.length - 10} more`)
  if (problems.length) failedChecks++
}

async function main() {
  const started = Date.now()
  console.log(`${base}, ${ids.length} UUIDs, concurrency ${concurrency}\n`)

  // 1. Each old URL answers 301, straight to a readable URL that answers 200.
  const redirectProblems: string[] = []
  const slugByPath = new Map<string, string>() // slug path -> uuid
  const raterPages = new Map<string, Page>()
  let goodHops = 0
  await each(ids, async id => {
    const from = `/directory/rater/${id}`
    const res = await get(from)
    if (res.status !== 301 || !res.location) {
      redirectProblems.push(`${from} -> ${res.status} ${res.location ?? '(no Location)'}`)
      return
    }
    const target = new URL(res.location, base + from)
    const slug = target.pathname.match(RATER_PATH)?.[1]
    if (!slug || UUID.test(slug)) {
      redirectProblems.push(`${from} -> 301 to a non-slug URL: ${res.location}`)
      return
    }
    // Path comparison would hide a hop through another host.
    if (target.origin !== base) redirectProblems.push(`${from} -> leaves ${base}: ${res.location}`)
    const other = slugByPath.get(target.pathname)
    if (other) redirectProblems.push(`${id} and ${other} both redirect to ${target.pathname}`)
    slugByPath.set(target.pathname, id)
    const page = await get(target.pathname)
    raterPages.set(target.pathname, page)
    if (page.status !== 200) redirectProblems.push(`${target.pathname} answers ${page.status}, expected 200`)
    else goodHops++
  })
  report('UUID redirects', redirectProblems, `${goodHops}/${ids.length} answer 301 then 200 in one hop`)

  // 2. Sitemap: no UUIDs, and the same rater set the redirects lead to.
  const sitemap = await get('/sitemap.xml')
  const locs = [...sitemap.body.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => pathOf(decode(m[1])))
  const sitemapRaters = locs.filter(p => p.startsWith('/directory/rater/'))
  const uuidLocs = sitemapRaters.filter(p => UUID.test(p.split('/').pop() ?? ''))
  const sitemapSet = new Set(sitemapRaters)
  const sitemapProblems: string[] = []
  if (sitemap.status !== 200) sitemapProblems.push(`/sitemap.xml answers ${sitemap.status}`)
  if (!sitemapRaters.length) sitemapProblems.push('no rater URLs in the sitemap')
  if (sitemapSet.size !== sitemapRaters.length) sitemapProblems.push('duplicate rater URLs in the sitemap')
  sitemapProblems.push(...uuidLocs.map(p => `UUID URL: ${p}`))
  for (const p of slugByPath.keys()) if (!sitemapSet.has(p)) sitemapProblems.push(`redirect target missing: ${p}`)
  for (const p of sitemapSet)
    if (!slugByPath.has(p) && !uuidLocs.includes(p)) sitemapProblems.push(`not a redirect target of any listed UUID: ${p}`)
  report('sitemap', sitemapProblems, `${sitemapRaters.length} rater URLs, ${uuidLocs.length} of them UUIDs`)

  // 3. Every page that lists raters links to slugs only.
  type Kind = 'directory' | 'county' | 'zone' | 'city'
  const kindOf = (p: string): Kind | null =>
    p === '/directory' ? 'directory'
    : /^\/directory\/county\/[^/]+$/.test(p) ? 'county'
    : /^\/directory\/zone\/[^/]+$/.test(p) ? 'zone'
    : /^\/directory\/[^/]+$/.test(p) ? 'city'
    : null
  const listing = new Map<string, Kind>()
  for (const p of locs) {
    const kind = kindOf(p)
    if (kind) listing.set(p, kind)
  }
  const linkProblems: string[] = []
  const seen = { directory: [0, 0], county: [0, 0], zone: [0, 0], city: [0, 0] } // pages, slug hrefs
  const inDirectory = new Set<string>()
  const queued = new Set<string>()

  const scan = async (path: string, kind: Kind) => {
    const page = await get(path)
    if (page.status !== 200) {
      linkProblems.push(`${path} answers ${page.status}`)
      return
    }
    seen[kind][0]++
    let slugs = 0
    for (const m of page.body.matchAll(/\bhref="([^"]*\/directory\/rater\/[^"]*)"/g)) {
      const target = new URL(decode(m[1]), base).pathname
      const last = target.split('/')[3] ?? ''
      if (UUID.test(last)) continue // counted below
      slugs++
      if (kind === 'directory') inDirectory.add(target)
    }
    // Anywhere in the document, so the client-side payload is covered as well as the markup.
    const uuids = page.body.match(/\/directory\/rater\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi)
    if (uuids) linkProblems.push(`${path}: ${uuids.length} UUID rater links`)
    seen[kind][1] += slugs
    // Only places with listings are in the sitemap, so none of these may be empty.
    // Zone pages are exempt: they count raters without drawing cards.
    if (!slugs && kind !== 'zone') linkProblems.push(`${path}: no slug rater links at all`)
    if (kind === 'directory')
      for (const m of page.body.matchAll(/href="(\/directory\?page=\d+)"/g)) queued.add(m[1])
  }

  const order = ['directory', 'county', 'zone', 'city'] as const
  for (const kind of order) if (![...listing.values()].includes(kind)) linkProblems.push(`no ${kind} pages in the sitemap`)
  await each([...listing], ([path, kind]) => scan(path, kind))
  // Follow pagination until no page links to one we have not read.
  const done = new Set<string>()
  for (;;) {
    const todo = [...queued].filter(p => !done.has(p))
    if (!todo.length) break
    todo.forEach(p => done.add(p))
    await each(todo, p => scan(p, 'directory'))
  }
  for (const p of slugByPath.keys()) if (!inDirectory.has(p)) linkProblems.push(`not linked from any /directory page: ${p}`)
  report(
    'internal links',
    linkProblems,
    order.map(k => `${k} ${seen[k][0]} pages / ${seen[k][1]} slug links`).join(', '),
  )

  // 4. Each rater page names its own slug URL as canonical and og:url.
  const headProblems: string[] = []
  await each([...sitemapSet].filter(p => !raterPages.has(p)), async p => {
    raterPages.set(p, await get(p))
  })
  let goodHeads = 0
  for (const [path, page] of raterPages) {
    const slug = path.split('/').pop() ?? ''
    const canonical = tagAttr(page.body, 'link', 'rel', 'canonical', 'href')
    const ogUrl = tagAttr(page.body, 'meta', 'property', 'og:url', 'content')
    const before = headProblems.length
    if (UUID.test(slug)) headProblems.push(`${path}: still a UUID URL`)
    if (page.status !== 200) headProblems.push(`${path} answers ${page.status}`)
    if (!canonical || pathOf(canonical) !== path) headProblems.push(`${path}: canonical is ${canonical ?? 'missing'}`)
    if (!ogUrl || pathOf(ogUrl) !== path) headProblems.push(`${path}: og:url is ${ogUrl ?? 'missing'}`)
    if (headProblems.length === before) goodHeads++
  }
  if (!raterPages.size) headProblems.push('no rater pages were checked')
  report('canonical and og:url', headProblems, `${goodHeads}/${raterPages.size} rater pages match their slug URL`)

  console.log(`\n${failedChecks ? `${failedChecks} of 4 checks FAILED` : 'all 4 checks passed'} in ${((Date.now() - started) / 1000).toFixed(1)}s`)
  process.exitCode = failedChecks ? 1 : 0
}

main().catch(err => {
  console.error(err)
  process.exitCode = 1
})
