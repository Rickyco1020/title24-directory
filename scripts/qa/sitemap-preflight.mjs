/**
 * Sitemap resubmission preflight. GET requests only.
 *
 *   node scripts/qa/sitemap-preflight.mjs --base https://www.title24directory.com \
 *     --previous scripts/data/sitemap-paths-2026-12-22.txt [--expect 337] [--ua googlebot] [--out /tmp/preflight]
 *
 * Run it against the live site right before pressing Submit in Search Console.
 * It answers: is this sitemap safe to hand to Google, and what becomes of every
 * URL the old one listed?
 *
 *   1. robots.txt names the sitemap and blocks none of its URLs.
 *   2. sitemap.xml is well formed, one host, no duplicates, no old-style URLs,
 *      and its lastmod dates are real dates that are not in the future.
 *   3. Every URL in it answers 200 with no redirect, is indexable, and carries
 *      exactly one canonical, in <head>, equal to the <loc> character for
 *      character.
 *   4. With --previous (a file of paths or URLs, one per line, or an old
 *      sitemap.xml): every URL the old sitemap had and the new one drops must
 *      end somewhere deliberate: a permanent redirect to a URL the new sitemap
 *      lists, a noindex page, or a 404. "Still a 200 and still indexable" is
 *      the one outcome that needs a decision.
 *
 * Writes sitemap-preflight.json and sitemap-urls.txt (--out, default the
 * current directory). Exits 1 if any check fails.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { arg, kind, pathOf, originOf, robotsOf, readHead, decode, get as fetchOnce, each as eachOf, fateOf, FATE, UA } from './lib.mjs'

const base = new URL(arg('base', 'https://www.title24directory.com')).origin
const out = arg('out', '.')
const previousFile = arg('previous')
const expectCount = arg('expect') ? Number(arg('expect')) : null
const concurrency = Number(arg('concurrency', 6))
// --ua googlebot asks as Googlebot would, to see what it is served. Any other value is sent as given.
const userAgent = UA[arg('ua', 'default')] ?? arg('ua')
const get = url => fetchOnce(url, userAgent)
const each = (items, fn) => eachOf(items, fn, concurrency)
mkdirSync(out, { recursive: true })

const checks = []
function check(name, bad, note = '') {
  checks.push({ name, pass: !bad.length, count: bad.length, note, bad })
}
const notes = []

// ---- 1 + 2. the two files Google reads first --------------------------------
const robots = await get(`${base}/robots.txt`)
const sitemap = await get(`${base}/sitemap.xml`)
check('sitemap.xml answers 200 as XML', sitemap.status === 200 && /xml/.test(sitemap.type) ? [] : [`status ${sitemap.status}, content-type "${sitemap.type}"`])
check('sitemap.xml is a <urlset> in the sitemaps.org namespace', /<urlset[^>]*xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9"/.test(sitemap.body) ? [] : ['no <urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'])

const entries = [...sitemap.body.matchAll(/<url>([\s\S]*?)<\/url>/g)].map(m => ({
  loc: decode(/<loc>([\s\S]*?)<\/loc>/.exec(m[1])?.[1]?.trim() ?? ''),
  lastmod: /<lastmod>([\s\S]*?)<\/lastmod>/.exec(m[1])?.[1]?.trim() ?? null,
}))
const locs = entries.map(e => e.loc)
const siteOrigin = originOf(locs[0] ?? '') ?? base
if (siteOrigin !== base) notes.push(`The sitemap names ${siteOrigin}; pages were fetched from ${base}. Expected for a local build, wrong for the live site.`)
const toPath = url => pathOf(url)
const paths = locs.map(toPath)

check('every <url> has one <loc>', (sitemap.body.match(/<loc>/g) ?? []).length === entries.length && locs.every(Boolean) ? [] : [`${entries.length} <url>, ${(sitemap.body.match(/<loc>/g) ?? []).length} <loc>`])
check('under the 50,000 URL and 50 MB limits', entries.length <= 50_000 && sitemap.body.length < 50 * 1024 * 1024 ? [] : [`${entries.length} URLs, ${sitemap.body.length} bytes`])
if (expectCount != null) check(`lists ${expectCount} URLs`, entries.length === expectCount ? [] : [`lists ${entries.length}`])
check('every <loc> is an absolute https URL on one host', locs.filter(l => originOf(l) !== siteOrigin || !l.startsWith('https://')))
check('no URL listed twice', locs.filter((l, i) => locs.indexOf(l) !== i))
check('no query string, fragment, upper case, template braces or trailing slash in a <loc>', locs.filter(l => {
  const u = new URL(l)
  return u.search || u.hash || /[A-Z{}%\s]/.test(u.pathname) || (u.pathname.length > 1 && u.pathname.endsWith('/'))
}))
check('no listing is listed by its old UUID address', locs.filter(l => /\/directory\/rater\/[0-9a-f]{8}-[0-9a-f-]{27}$/i.test(l)),
  'After migration 007 every listing is listed by its slug. UUIDs here mean the migration has not run on this database.')

const now = Date.now()
const dated = entries.filter(e => e.lastmod)
check('every lastmod is a real date', dated.filter(e => Number.isNaN(Date.parse(e.lastmod)) || !/^\d{4}-\d{2}-\d{2}/.test(e.lastmod)).map(e => `${e.loc}: ${e.lastmod}`))
check('no lastmod is in the future', dated.filter(e => Date.parse(e.lastmod) > now + 86_400_000).map(e => `${e.loc}: ${e.lastmod}`))
const lastmodCounts = new Map()
for (const e of dated) lastmodCounts.set(e.lastmod, (lastmodCounts.get(e.lastmod) ?? 0) + 1)
const commonest = [...lastmodCounts].sort((a, b) => b[1] - a[1])[0]

check('robots.txt answers 200', robots.status === 200 ? [] : [`status ${robots.status}`])
const declared = [...robots.body.matchAll(/^\s*sitemap:\s*(\S+)/gim)].map(m => m[1])
check('robots.txt names this sitemap', declared.includes(`${siteOrigin}/sitemap.xml`) ? [] : [`Sitemap lines: ${declared.join(', ') || 'none'}`])
// Rules for "*" and for Googlebot. Longest match wins; Allow wins a tie.
function blockedBy(robotsTxt, path) {
  const rules = []
  let applies = false
  let inGroupHeader = false
  for (const raw of robotsTxt.split(/\r?\n/)) {
    const line = raw.replace(/#.*/, '').trim()
    const m = /^([a-z-]+)\s*:\s*(.*)$/i.exec(line)
    if (!m) continue
    const [field, value] = [m[1].toLowerCase(), m[2].trim()]
    if (field === 'user-agent') {
      applies = (inGroupHeader ? applies : false) || value === '*' || /googlebot/i.test(value)
      inGroupHeader = true
    } else {
      inGroupHeader = false
      if (applies && (field === 'allow' || field === 'disallow') && value) rules.push({ allow: field === 'allow', value })
    }
  }
  const matches = rules.filter(r => new RegExp('^' + r.value.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\\\$$/, '$')).test(path))
  matches.sort((a, b) => b.value.length - a.value.length || (b.allow ? 1 : 0) - (a.allow ? 1 : 0))
  return matches.length ? !matches[0].allow : false
}
check('robots.txt blocks no sitemap URL', paths.filter(p => blockedBy(robots.body, p)))

// ---- 3. every URL the sitemap lists -----------------------------------------
const canonicalForm = url => (pathOf(url) === '/' ? `${originOf(url)}/` : url)
const fetched = await each(entries, async e => {
  const path = toPath(e.loc)
  const res = await get(base + path)
  const head = res.status === 200 ? readHead(res.body) : { canonical: [], robots: [] }
  return { ...e, path, status: res.status, location: res.location, head, noindex: robotsOf({ robots: head.robots, xRobots: res.xRobots }).noindex }
})
check('every sitemap URL answers 200 with no redirect', fetched.filter(f => f.status !== 200).map(f => `${f.path} (${f.status}${f.location ? ` -> ${f.location}` : ''})`))
check('no sitemap URL is noindex', fetched.filter(f => f.status === 200 && f.noindex).map(f => f.path))
check('every sitemap URL has exactly one canonical, in <head>', fetched.filter(f => f.status === 200 && (f.head.canonical.length !== 1 || f.head.canonicalIn !== 'head')).map(f => `${f.path}: ${f.head.canonical.length} canonical(s) in ${f.head.canonicalIn ?? 'nowhere'}`))
check('every canonical equals its <loc>', fetched.filter(f => f.status === 200 && f.head.canonical.length === 1 && canonicalForm(f.head.canonical[0]) !== canonicalForm(f.loc)).map(f => `${f.loc} -> ${f.head.canonical[0]}`))
check('every sitemap URL has a <title> in <head>', fetched.filter(f => f.status === 200 && (!f.head.title || f.head.titleIn !== 'head')).map(f => f.path))

const byKind = list => {
  const t = {}
  for (const p of list) t[kind(p)] = (t[kind(p)] ?? 0) + 1
  return t
}

// ---- 4. what happened to the old sitemap's URLs -----------------------------
let diff = null
if (previousFile) {
  const text = readFileSync(previousFile, 'utf8')
  const previous = [...new Set((/<loc>/.test(text) ? [...text.matchAll(/<loc>(.*?)<\/loc>/g)].map(m => decode(m[1])) : text.split(/\r?\n/))
    .map(s => s.trim()).filter(s => s && !s.startsWith('#')).map(s => pathOf(s)))]
  const current = new Set(paths)
  const kept = previous.filter(p => current.has(p))
  const removed = previous.filter(p => !current.has(p))
  const added = paths.filter(p => !previous.includes(p))

  const fates = await each(removed, path => fateOf(base, path, current, userAgent))
  const fateTable = {}
  for (const f of fates) {
    const k = kind(f.path)
    fateTable[k] ??= {}
    fateTable[k][f.fate] = (fateTable[k][f.fate] ?? 0) + 1
  }
  const deliberate = f => [FATE.redirectListed, FATE.noindex, FATE.gone].includes(f.fate)
  check('every URL dropped from the old sitemap ends somewhere deliberate', fates.filter(f => !deliberate(f)).map(f => `${f.path}: ${f.fate}${f.to ? ` (${f.to})` : ''}`),
    'Deliberate means: a permanent redirect to a URL the new sitemap lists, a noindex page, or a 404.')
  diff = { previousFile, previous: previous.length, kept: kept.length, added: added.length, removed: removed.length, keptByKind: byKind(kept), addedByKind: byKind(added), removedByKind: byKind(removed), fateTable, fates }
}

// ---- report -----------------------------------------------------------------
const summary = {
  base, siteOrigin, userAgent, at: new Date().toISOString(),
  urls: entries.length, byKind: byKind(paths),
  lastmod: { with: dated.length, without: entries.length - dated.length, distinct: lastmodCounts.size, commonest: commonest ? { value: commonest[0], urls: commonest[1] } : null, newest: dated.map(e => e.lastmod).sort().at(-1) ?? null, oldest: dated.map(e => e.lastmod).sort()[0] ?? null },
  robotsTxt: robots.body, notes, checks, diff,
}
writeFileSync(join(out, 'sitemap-preflight.json'), JSON.stringify(summary, null, 1))
writeFileSync(join(out, 'sitemap-urls.txt'), locs.join('\n') + '\n')

console.log(`${base}/sitemap.xml: ${entries.length} URLs on ${siteOrigin} (asked as "${userAgent}")`)
console.log(`  ${Object.entries(summary.byKind).map(([k, n]) => `${n} ${k}`).join(', ')}`)
console.log(`  lastmod on ${dated.length} of ${entries.length}; ${lastmodCounts.size} distinct values; newest ${summary.lastmod.newest}; most common value is on ${commonest?.[1] ?? 0} URLs`)
for (const n of notes) console.log(`  note: ${n}`)
console.log()
for (const c of checks) {
  console.log(`${c.pass ? 'PASS' : 'FAIL'}  ${c.name}${c.pass ? '' : `  (${c.count})`}`)
  if (!c.pass) {
    for (const b of c.bad.slice(0, 10)) console.log(`        ${b}`)
    if (c.bad.length > 10) console.log(`        ... ${c.bad.length - 10} more in sitemap-preflight.json`)
    if (c.note) console.log(`        ${c.note}`)
  }
}
if (diff) {
  console.log(`\nagainst ${previousFile}: ${diff.previous} before, ${diff.kept} kept, ${diff.removed} dropped, ${diff.added} new`)
  console.log(`  new: ${Object.entries(diff.addedByKind).map(([k, n]) => `${n} ${k}`).join(', ') || 'none'}`)
  for (const [k, fates] of Object.entries(diff.fateTable)) for (const [fate, n] of Object.entries(fates)) console.log(`  dropped ${k}: ${n} -> ${fate}`)
}
const failed = checks.filter(c => !c.pass).length
console.log(failed ? `\nFAIL: ${failed} check(s). Do not resubmit yet.` : '\nPASS: safe to resubmit.')
console.log(`wrote ${join(out, 'sitemap-preflight.json')} and sitemap-urls.txt`)
process.exit(failed ? 1 : 0)
