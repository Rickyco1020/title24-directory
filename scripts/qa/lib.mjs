/**
 * Shared by the indexing-pack scripts (link-audit, canonical-sweep,
 * sitemap-preflight). No side effects on import.
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

export const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`)
  return i === -1 ? fallback : process.argv[i + 1]
}

export const decode = s =>
  s.replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')

/** Page type from a site path. Order matters: the most specific prefix first. */
export function kind(path) {
  const [p, query] = path.split('?')
  if (p === '/') return 'home'
  if (p === '/directory') return query ? 'directory-filter' : 'directory'
  if (p.startsWith('/directory/rater/')) return 'rater'
  if (p.startsWith('/directory/county/')) return 'county'
  if (p.startsWith('/directory/zone/')) return 'zone'
  if (p.startsWith('/directory/')) return 'city'
  if (p.startsWith('/resources/')) return 'guide'
  if (p.startsWith('/claim')) return 'claim'
  if (p.startsWith('/admin')) return 'admin'
  return 'core'
}

/** Path + query of a URL, with the bare origin read as "/". Null if it will not parse. */
export function pathOf(url, base = 'https://x') {
  try {
    const u = new URL(url, base)
    return (u.pathname || '/') + u.search
  } catch {
    return null
  }
}

export const originOf = url => {
  try {
    return new URL(url).origin
  } catch {
    return null
  }
}

const directives = values => values.flatMap(v => v.toLowerCase().split(',').map(s => s.trim())).filter(Boolean)

/**
 * What a page says about indexing, from both places it can say it.
 * `p` is a crawl record or anything with { robots: string[], xRobots: string|null }.
 */
export function robotsOf(p) {
  const meta = directives(p.robots ?? [])
  const header = directives(p.xRobots ? [p.xRobots] : [])
  const all = [...meta, ...header]
  // "none" is shorthand for "noindex, nofollow".
  return { meta, header, noindex: all.includes('noindex') || all.includes('none'), nofollow: all.includes('nofollow') || all.includes('none') }
}

const attr = (tag, name) => decode(tag.match(new RegExp(`\\b${name}="([^"]*)"`, 'i'))?.[1] ?? '')
const tags = (html, re) => [...html.matchAll(re)].map(m => ({ tag: m[0], at: m.index }))

/** The indexing signals in one HTML body: the same fields crawl.mjs records. */
export function readHead(body) {
  const headEnd = body.indexOf('</head>')
  const where = at => (at < headEnd ? 'head' : 'body')
  const canonicals = tags(body, /<link\b[^>]*rel="canonical"[^>]*>/gi)
  const robots = tags(body, /<meta\b[^>]*name="(?:robots|googlebot)"[^>]*>/gi)
  const title = /<title>([\s\S]*?)<\/title>/i.exec(body)
  return {
    title: title && decode(title[1]),
    titleIn: title && where(title.index),
    canonical: canonicals.map(c => attr(c.tag, 'href')),
    canonicalIn: canonicals[0] && where(canonicals[0].at),
    robots: robots.map(r => attr(r.tag, 'content')),
    robotsIn: robots[0] && where(robots[0].at),
    description: decode(/<meta name="description" content="([^"]*)"/i.exec(body)?.[1] ?? ''),
  }
}

/**
 * Every <a href> in a body with what a crawler weighs: rel, the visible anchor
 * text, and which part of the page it sits in. Scripts are dropped first, since
 * their JSON payloads hold hrefs as text.
 */
export function readLinks(body) {
  const markup = body.replace(/<script\b[\s\S]*?<\/script>/gi, '')
  const span = name => {
    const start = markup.search(new RegExp(`<${name}\\b`, 'i'))
    return start === -1 ? null : [start, markup.indexOf(`</${name}>`, start)]
  }
  const header = span('header')
  const footer = span('footer')
  const main = span('main')
  const within = (s, at) => s && at >= s[0] && at <= s[1]
  const mainEnd = markup.indexOf('</main>')
  return [...markup.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi)]
    .filter(m => /\bhref="/i.test(m[1]))
    .map(m => {
      const at = m.index
      const rel = attr(`<a ${m[1]}>`, 'rel').toLowerCase().split(/\s+/).filter(Boolean)
      const alt = [...m[2].matchAll(/\balt="([^"]*)"/gi)].map(a => a[1]).join(' ')
      const text = decode(`${m[2].replace(/<[^>]+>/g, ' ')} ${alt}`).replace(/\s+/g, ' ').trim()
      return {
        href: attr(`<a ${m[1]}>`, 'href'),
        rel,
        nofollow: rel.includes('nofollow'),
        text,
        region: within(header, at) ? 'header' : within(footer, at) ? 'footer' : within(main, at) ? 'main' : 'other',
        // Streamed in after </main> inside <div hidden>: in the source, but not
        // on the page until a script moves it. Same test as crawl.mjs.
        hidden: mainEnd !== -1 && at > mainEnd && markup.lastIndexOf('<div hidden id="S:', at) > mainEnd,
      }
    })
}

/** A finished crawl: index.json plus a reader for each saved body. */
export function loadCrawl(dir) {
  const index = JSON.parse(readFileSync(join(dir, 'index.json'), 'utf8'))
  const sitemap = index.sitemap.filter(Boolean)
  // The host the site says it lives at. A local build names production here.
  const sitemapXml = readFileSync(join(dir, 'sitemap.xml'), 'utf8')
  const locs = [...sitemapXml.matchAll(/<loc>(.*?)<\/loc>/g)].map(m => decode(m[1]))
  return {
    ...index,
    sitemap,
    sitemapSet: new Set(sitemap),
    locs,
    siteOrigin: originOf(locs[0] ?? index.base),
    body: p => readFileSync(join(dir, 'pages', p.file), 'utf8'),
  }
}

export const median = xs => {
  if (!xs.length) return null
  const s = [...xs].sort((a, b) => a - b)
  return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2
}

export const csv = rows => rows.map(r => r.map(v => (/[",\n]/.test(String(v ?? '')) ? `"${String(v).replace(/"/g, '""')}"` : String(v ?? ''))).join(',')).join('\n') + '\n'

export const UA = { default: 'Mozilla/5.0 (compatible; SiteQA/1.0)', googlebot: 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)' }

/** One GET, redirects not followed, three tries. Never throws. */
export async function get(url, userAgent = UA.default) {
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(60_000), headers: { 'user-agent': userAgent } })
      return { status: res.status, location: oneLocation(res.headers.get('location')), xRobots: res.headers.get('x-robots-tag'), type: res.headers.get('content-type') ?? '', body: await res.text() }
    } catch (err) {
      if (attempt === 3) return { status: 0, location: null, xRobots: null, type: '', body: '', error: String(err) }
    }
  }
}

/**
 * fetch joins repeated headers with ", ". Next sends Location twice when a page
 * (rather than the proxy) answers with permanentRedirect(); both name the same
 * place, so read them as the one redirect they are.
 */
export function oneLocation(value) {
  if (!value) return value
  const parts = value.split(', ')
  return parts.length > 1 && parts.every(p => p === parts[0]) ? parts[0] : value
}

/** fn over items, a few at a time, results in order. */
export async function each(items, fn, concurrency = 6) {
  const results = new Array(items.length)
  let next = 0
  await Promise.all(Array.from({ length: concurrency }, async () => {
    while (next < items.length) {
      const i = next++
      results[i] = await fn(items[i])
    }
  }))
  return results
}

export const FATE = {
  listed: 'in the sitemap: 200, indexable, self-canonical',
  listedBroken: 'in the sitemap but NOT a clean indexable 200',
  redirectListed: 'permanent redirect to a URL in the sitemap',
  redirectUnlisted: 'permanent redirect to a URL NOT in the sitemap',
  redirectTemporary: 'temporary redirect',
  noindex: '200, noindex',
  alternate: '200, canonical names another URL',
  indexableUnlisted: '200 and indexable, but not in the sitemap',
  gone: '404 or 410',
  other: 'unexpected answer',
}

/**
 * Where one URL of this site ends up, as Search Console would report it.
 * `listed` is the set of paths in the current sitemap.
 */
export async function fateOf(base, path, listed, userAgent) {
  const res = await get(base + path, userAgent)
  const at = { path, status: res.status }
  if (res.status >= 300 && res.status < 400) {
    const to = pathOf(res.location ?? '', base + path)
    const permanent = res.status === 301 || res.status === 308
    return { ...at, to, fate: !permanent ? FATE.redirectTemporary : listed.has(to) ? FATE.redirectListed : FATE.redirectUnlisted }
  }
  if (res.status === 404 || res.status === 410) return { ...at, fate: FATE.gone }
  if (res.status !== 200) return { ...at, fate: FATE.other }
  const head = readHead(res.body)
  const canonical = head.canonical[0] ?? null
  const self = head.canonical.length === 1 && pathOf(canonical) === path
  if (robotsOf({ robots: head.robots, xRobots: res.xRobots }).noindex) return { ...at, canonical, fate: FATE.noindex }
  if (listed.has(path)) return { ...at, canonical, fate: self && head.canonicalIn === 'head' ? FATE.listed : FATE.listedBroken }
  if (canonical && !self) return { ...at, canonical, fate: FATE.alternate }
  return { ...at, canonical, fate: FATE.indexableUnlisted }
}
