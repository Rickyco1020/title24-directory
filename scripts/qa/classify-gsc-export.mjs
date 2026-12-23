/**
 * Sort a Search Console export into what each URL is now. GET requests only.
 *
 *   node scripts/qa/classify-gsc-export.mjs --urls ~/Downloads/Table.csv \
 *     [--base https://www.title24directory.com] [--links /tmp/crawl/link-audit.csv] [--out .]
 *
 * --urls is any text file with URLs in it: the Table.csv inside the zip that
 * Pages > "Discovered - currently not indexed" > Export gives you works as is.
 * Each URL is fetched once and filed under one outcome:
 *
 *   in the sitemap ...            still wanted. These are the ones to chase.
 *   permanent redirect ...        an old address; Google will swap it by itself.
 *   200, noindex                  deliberately out; the count should drain.
 *   404 or 410                    gone; the count should drain.
 *   200 and indexable, unlisted   a decision: list it, or keep it out.
 *
 * With --links (written by link-audit.mjs for the same site) the still-wanted
 * URLs come out strongest first, which is the order to spend the daily
 * "Request indexing" allowance in. Writes gsc-classified.csv and
 * gsc-request-indexing.txt.
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { arg, kind, pathOf, decode, get, each, fateOf, FATE, csv } from './lib.mjs'

const file = arg('urls')
if (!file) {
  console.error('usage: classify-gsc-export.mjs --urls <export file> [--base <url>] [--links <link-audit.csv>] [--out <dir>]')
  process.exit(2)
}
const base = new URL(arg('base', 'https://www.title24directory.com')).origin
const out = arg('out', '.')
mkdirSync(out, { recursive: true })

const SITE = /^https?:\/\/(www\.)?title24directory\.com(?=[/?#]|$)/i
const found = [...readFileSync(file, 'utf8').matchAll(/https?:\/\/[^\s",<>]+/g)].map(m => m[0])
const paths = [...new Set(found.filter(u => SITE.test(u)).map(u => pathOf(u)))]
if (!paths.length) {
  console.error(`no title24directory.com URLs in ${file}`)
  process.exit(2)
}

const sitemap = await get(`${base}/sitemap.xml`)
const listed = new Set([...sitemap.body.matchAll(/<loc>(.*?)<\/loc>/g)].map(m => pathOf(decode(m[1]))))
if (sitemap.status !== 200 || !listed.size) {
  console.error(`could not read ${base}/sitemap.xml (status ${sitemap.status})`)
  process.exit(1)
}

// inlinks_counting and depth per path, if a link audit of this site is to hand.
const strength = new Map()
if (arg('links')) {
  const [header, ...rows] = readFileSync(arg('links'), 'utf8').trim().split('\n').map(l => l.split(','))
  const col = name => header.indexOf(name)
  for (const r of rows) strength.set(r[col('path')], { inlinks: Number(r[col('inlinks_counting')]), depth: Number(r[col('depth_counting_links')]) })
}

const fates = await each(paths, path => fateOf(base, path, listed))
const table = {}
for (const f of fates) {
  table[f.fate] ??= {}
  table[f.fate][kind(f.path)] = (table[f.fate][kind(f.path)] ?? 0) + 1
}

// Hubs before leaves, then the better-linked first.
const ORDER = ['home', 'directory', 'core', 'zone', 'county', 'guide', 'city', 'rater']
const wanted = fates.filter(f => f.fate === FATE.listed).sort((a, b) =>
  ORDER.indexOf(kind(a.path)) - ORDER.indexOf(kind(b.path)) ||
  (strength.get(b.path)?.inlinks ?? 0) - (strength.get(a.path)?.inlinks ?? 0) ||
  a.path.localeCompare(b.path))

writeFileSync(join(out, 'gsc-classified.csv'), csv([
  ['url', 'kind', 'outcome', 'status', 'redirects_to', 'canonical', 'inlinks_counting', 'clicks_from_home'],
  ...fates.map(f => [base + f.path, kind(f.path), f.fate, f.status, f.to ?? '', f.canonical ?? '', strength.get(f.path)?.inlinks ?? '', strength.get(f.path)?.depth ?? '']),
]))
writeFileSync(join(out, 'gsc-request-indexing.txt'), wanted.map(f => base + f.path).join('\n') + (wanted.length ? '\n' : ''))

console.log(`${paths.length} URLs from ${file}, checked against ${base} (${listed.size} URLs in its sitemap)`)
for (const [fate, kinds] of Object.entries(table)) {
  const n = Object.values(kinds).reduce((a, b) => a + b, 0)
  console.log(`  ${String(n).padStart(4)}  ${fate}  (${Object.entries(kinds).map(([k, c]) => `${c} ${k}`).join(', ')})`)
}
console.log(`\nstill wanted: ${wanted.length}. In order, in ${join(out, 'gsc-request-indexing.txt')}`)
console.log(`every URL with its outcome: ${join(out, 'gsc-classified.csv')}`)
