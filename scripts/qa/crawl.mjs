/**
 * No-JavaScript link crawl. Read-only: GET requests only.
 *
 *   node scripts/qa/crawl.mjs --base https://www.title24directory.com --out /tmp/crawl
 *
 * Starts at / and follows <a href> only, exactly as served, running no scripts.
 * Every page in the sitemap is also fetched, so a URL the sitemap lists but no
 * page links to shows up as an orphan instead of being missed. Saves each body
 * under --out/pages and one record per URL in --out/index.json.
 *
 * URLs are compared by path + query, so a local build whose canonicals name the
 * production host can be crawled at http://localhost.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { join } from 'node:path'

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`)
  return i === -1 ? fallback : process.argv[i + 1]
}
const base = new URL(arg('base', 'https://www.title24directory.com')).origin
const out = arg('out')
const concurrency = Number(arg('concurrency', 5))
const maxPages = Number(arg('max', 3000))
if (!out || !(concurrency > 0)) {
  console.error('usage: crawl.mjs --base <url> --out <dir> [--concurrency 5] [--max 3000]')
  process.exit(2)
}
mkdirSync(join(out, 'pages'), { recursive: true })

const SITE_HOSTS = new Set([new URL(base).host, 'www.title24directory.com', 'title24directory.com'])
const decode = s =>
  s.replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')

/** Site path + query, or null for anything that is not a page of this site. */
export function toPath(href, from) {
  let u
  try {
    u = new URL(decode(href), base + from)
  } catch {
    return null
  }
  if (!/^https?:$/.test(u.protocol) || !SITE_HOSTS.has(u.host)) return null
  return u.pathname + u.search
}

async function get(path) {
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(base + path, {
        redirect: 'manual',
        signal: AbortSignal.timeout(60_000),
        headers: { 'user-agent': 'Mozilla/5.0 (compatible; SiteQA/1.0)' },
      })
      return { status: res.status, location: res.headers.get('location'), xRobots: res.headers.get('x-robots-tag'), type: res.headers.get('content-type') ?? '', body: await res.text() }
    } catch (err) {
      if (attempt === 3) return { status: 0, location: null, xRobots: null, type: '', body: '', error: String(err) }
    }
  }
}

const attr = (tag, name) => decode(tag.match(new RegExp(`\\b${name}="([^"]*)"`, 'i'))?.[1] ?? '')
const tags = (html, re) => [...html.matchAll(re)].map(m => ({ tag: m[0], at: m.index }))

function read(path, res) {
  const { body } = res
  const headEnd = body.indexOf('</head>')
  const where = at => (at < headEnd ? 'head' : 'body')
  // Scripts and their JSON payloads hold hrefs as text. Those are not links.
  const markup = body.replace(/<script\b[\s\S]*?<\/script>/gi, '')
  const mainEnd = markup.indexOf('</main>')
  const canonicals = tags(body, /<link\b[^>]*rel="canonical"[^>]*>/gi)
  const robots = tags(body, /<meta\b[^>]*name="(?:robots|googlebot)"[^>]*>/gi)
  const title = /<title>([\s\S]*?)<\/title>/i.exec(body)
  const links = tags(markup, /<a\b[^>]*\bhref="[^"]*"[^>]*>/gi).map(({ tag, at }) => ({
    path: toPath(attr(tag, 'href'), path),
    href: attr(tag, 'href'),
    // Streamed in after </main> inside <div hidden>: in the source, but not on
    // the page until a script moves it.
    hidden: mainEnd !== -1 && at > mainEnd && markup.lastIndexOf('<div hidden id="S:', at) > mainEnd,
  }))
  return {
    title: title && decode(title[1]),
    titleIn: title && where(title.index),
    canonical: canonicals.map(c => attr(c.tag, 'href')),
    canonicalIn: canonicals[0] && where(canonicals[0].at),
    robots: robots.map(r => attr(r.tag, 'content')),
    robotsIn: robots[0] && where(robots[0].at),
    description: decode(/<meta name="description" content="([^"]*)"/i.exec(body)?.[1] ?? ''),
    links,
  }
}

const sitemapRes = await get('/sitemap.xml')
const sitemap = [...sitemapRes.body.matchAll(/<loc>(.*?)<\/loc>/g)].map(m => toPath(m[1], '/'))
writeFileSync(join(out, 'sitemap.xml'), sitemapRes.body)

const pages = {}
const depth = new Map([['/', 0]])
const parent = {}
let frontier = ['/']

async function visit(path, via) {
  if (pages[path]) return
  if (Object.keys(pages).length >= maxPages) throw new Error(`more than ${maxPages} URLs: a crawl trap, or raise --max`)
  pages[path] = { via }
  const res = await get(path)
  const file = `${createHash('sha1').update(path).digest('hex').slice(0, 16)}.html`
  writeFileSync(join(out, 'pages', file), res.body)
  pages[path] = {
    path, via, file, status: res.status, location: res.location, xRobots: res.xRobots, error: res.error, bytes: res.body.length,
    ...(res.type.includes('text/html') ? read(path, res) : { links: [] }),
  }
}

async function visitAll(paths, via) {
  let next = 0
  await Promise.all(Array.from({ length: concurrency }, async () => {
    while (next < paths.length) await visit(paths[next++], via)
  }))
}

// Breadth-first, one level at a time, so `depth` is the true minimum click count.
for (let d = 0; frontier.length; d++) {
  await visitAll(frontier, 'link')
  const found = []
  for (const from of frontier) {
    const p = pages[from]
    const targets = p.links.map(l => l.path)
    if (p.location) targets.push(toPath(p.location, from))
    for (const t of targets) {
      if (!t || depth.has(t)) continue
      depth.set(t, d + 1)
      parent[t] = from
      found.push(t)
    }
  }
  console.log(`depth ${d}: ${frontier.length} URLs`)
  frontier = found
}
const orphans = sitemap.filter(p => p && !pages[p])
await visitAll(orphans, 'sitemap')

for (const [path, p] of Object.entries(pages)) {
  p.depth = depth.get(path) ?? null
  p.parent = parent[path] ?? null
}
writeFileSync(join(out, 'index.json'), JSON.stringify({ base, at: new Date().toISOString(), sitemap, pages }))
console.log(`${Object.keys(pages).length} URLs, ${sitemap.length} in sitemap, ${orphans.length} in sitemap but unlinked`)
