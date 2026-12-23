/**
 * Acceptance crawl for the questions and answers on city pages. Read-only: GET
 * requests only.
 *
 *   npx tsx scripts/verify-city-faq.ts --base https://www.title24directory.com
 *     [--json out.json] [--concurrency 8]
 *
 * The expected answers do not come from the city pages. Each rater profile
 * prints its service area, its service types and its certification number, so
 * the counts are taken from there and the answers rebuilt from them. A city
 * page that miscounts cannot agree with the profiles and pass.
 *
 * --json writes what was counted for every city that a rater names, for the
 * report. Exits 1 if any check fails, 2 on bad usage.
 */
import { writeFileSync } from 'node:fs'
import { CITIES } from '../lib/california-data'
import { CATEGORY_LABELS } from '../lib/categories'
import { CITY_FAQ_MIN_RATERS, cityFaqs, tallyForFaq } from '../lib/city-faq'
import { cityZonesAreExact, zonesForCity } from '../lib/climate-zones'

const TIMEOUT_MS = 60_000

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`)
  return i === -1 ? undefined : process.argv[i + 1]
}

const baseArg = arg('base')
const concurrency = Number(arg('concurrency') ?? 8)
if (!baseArg || !Number.isInteger(concurrency) || concurrency < 1) {
  console.error('usage: verify-city-faq.ts --base <url> [--json <file>] [--concurrency 8]')
  process.exit(2)
}
const base = new URL(baseArg).origin

async function get(path: string): Promise<{ status: number; body: string }> {
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(base + path, { redirect: 'manual', signal: AbortSignal.timeout(TIMEOUT_MS) })
      return { status: res.status, body: await res.text() }
    } catch (err) {
      // One retry, for a dropped connection only. A wrong answer is never retried.
      if (attempt === 2) return { status: 0, body: String(err) }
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

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', '#x27': "'", '#39': "'", rsquo: '’', nbsp: ' ' }

function text(html: string): string {
  return html
    .replace(/<(script|style|svg)\b[\s\S]*?<\/\1>/g, ' ')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&(#?\w+);/g, (whole, name: string) => ENTITIES[name] ?? whole)
    .replace(/\s+/g, ' ')
    .trim()
}

const found = (html: string, re: RegExp) => new Set([...html.matchAll(re)].map(m => m[1]))

type Check = { name: string; tested: number; failures: string[] }
const checks: Check[] = []
function check(name: string): (ok: boolean, detail: string) => void {
  const c: Check = { name, tested: 0, failures: [] }
  checks.push(c)
  return (ok, detail) => {
    c.tested++
    if (!ok) c.failures.push(detail)
  }
}

// The label a profile prints -> the stored category. Aliases print the same
// label, so the first value wins: the canonical one.
const VALUE_BY_LABEL = new Map<string, string>()
for (const [value, label] of Object.entries(CATEGORY_LABELS)) {
  if (!VALUE_BY_LABEL.has(label)) VALUE_BY_LABEL.set(label, value)
}

// Things the directory has no source for, or does not advertise.
const NEVER = /CF1R|model|\$|\bfees?\b|\bcosts?\b|\bprices?\b|permit|certified|licen[cs]ed/i

type Profile = { path: string; cities: Set<string>; services: string[]; license_number: string | null }

async function main() {
  // ---- what the answers should say, from the rater profiles ---------------

  const sitemap = await get('/sitemap.xml')
  const raterPaths = [...sitemap.body.matchAll(/<loc>([^<]+)<\/loc>/g)]
    .map(m => new URL(m[1]).pathname)
    .filter(p => p.startsWith('/directory/rater/'))

  const profiles: Profile[] = []
  const countyWide = new Map<string, number>()
  const loaded = check('every rater profile in the sitemap loads and prints a service area and a service type')
  await each(raterPaths, async path => {
    const { status, body } = await get(path)
    const main = body.slice(body.indexOf('<main'), body.indexOf('</main>'))
    const [head, rest = ''] = main.split('Service area</h2>')
    const area = rest.split('Back to directory')[0]
    const cities = found(area, /href="\/directory\/([^"/?#]+)"/g)
    const counties = found(area, /href="\/directory\/county\/([^"/?#]+)"/g)
    const labels = [...head.matchAll(/<span class="tag">([\s\S]*?)<\/span>/g)].map(m => text(m[1]))
    const services = labels.map(label => VALUE_BY_LABEL.get(label) ?? label)
    const cert = main.match(/<dt[^>]*>Certification<\/dt><dd[^>]*>([\s\S]*?)<\/dd>/)
    loaded(
      status === 200 && cities.size + counties.size > 0 && services.length > 0,
      `${path} ${status} types=${JSON.stringify(labels)}`,
    )
    profiles.push({ path, cities, services, license_number: cert ? text(cert[1]) : null })
    for (const city of CITIES) {
      if (counties.has(city.county_slug) && !cities.has(city.slug)) {
        countyWide.set(city.slug, (countyWide.get(city.slug) ?? 0) + 1)
      }
    }
  })

  // ---- the city pages -----------------------------------------------------

  const ok200 = check('city page answers 200')
  const present = check(`block is on the page exactly when ${CITY_FAQ_MIN_RATERS}+ raters name the city and its own zone is known`)
  const visible = check('visible questions and answers match the count from the rater profiles')
  const schema = check('FAQPage schema is the visible text, one node, and absent without a block')
  const clean = check('no fees, permits, modeling or "certified" claims in the block')
  const indexable = check('a page with the block is indexable')

  type Row = {
    slug: string
    name: string
    county: string
    raters: number
    hers: number
    acceptance: number
    commissioning: number
    multiType: number
    withCertNumber: number
    countyWide: number
    zones: readonly string[]
    zonesAreCitys: boolean
    block: boolean
  }
  const rows: Row[] = []

  await each(CITIES, async city => {
    const path = `/directory/${city.slug}`
    const naming = profiles.filter(p => p.cities.has(city.slug))
    const tally = tallyForFaq(naming)
    const zones = zonesForCity(city.slug, city.county_slug)
    const exact = cityZonesAreExact(city.slug, city.county_slug)
    const wide = countyWide.get(city.slug) ?? 0
    const expected = cityFaqs({
      name: city.name,
      county: city.county,
      raters: tally,
      countyWide: wide > 0,
      zones,
      zonesAreCountys: !exact,
    })
    if (naming.length > 0) {
      rows.push({
        slug: city.slug,
        name: city.name,
        county: city.county,
        raters: tally.count,
        hers: tally.services.get('hers') ?? 0,
        acceptance: tally.services.get('acceptance_testing') ?? 0,
        commissioning: tally.services.get('commissioning') ?? 0,
        multiType: tally.multiType,
        withCertNumber: tally.withCertNumber,
        countyWide: wide,
        zones,
        zonesAreCitys: exact,
        block: expected.length > 0,
      })
    }

    const { status, body } = await get(path)
    ok200(status === 200, `${path} ${status}`)
    if (status !== 200) return

    const main = body.slice(body.indexOf('<main'), body.indexOf('</main>'))
    const at = main.indexOf(`>Common questions about raters in ${city.name.replace(/&/g, '&amp;')}</h2>`)
    const list = at === -1 ? '' : (main.slice(at).match(/<dl[^>]*>([\s\S]*?)<\/dl>/)?.[1] ?? '')
    const shown = [...list.matchAll(/<dt[^>]*>([\s\S]*?)<\/dt><dd[^>]*>([\s\S]*?)<\/dd>/g)].map(m => ({
      q: text(m[1]),
      a: text(m[2]),
    }))
    present((at !== -1) === expected.length > 0, `${path} raters=${tally.count} heading=${at !== -1}`)
    visible(JSON.stringify(shown) === JSON.stringify(expected), `${path}\n          page ${JSON.stringify(shown)}\n          want ${JSON.stringify(expected)}`)

    const nodes = [...body.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
      .map(m => JSON.parse(m[1]))
      .flatMap(node => node['@graph'] ?? [node])
      .filter(node => node['@type'] === 'FAQPage')
    const marked = ((nodes[0]?.mainEntity ?? []) as { name: string; acceptedAnswer: { text: string } }[]).map(e => ({
      q: e.name,
      a: e.acceptedAnswer.text,
    }))
    schema(
      shown.length === 0 ? nodes.length === 0 : nodes.length === 1 && JSON.stringify(marked) === JSON.stringify(shown),
      `${path} nodes=${nodes.length} marked=${marked.length} shown=${shown.length}`,
    )

    if (shown.length > 0) {
      const all = shown.map(f => `${f.q} ${f.a}`).join(' ')
      clean(!NEVER.test(all), `${path} "${all.match(NEVER)?.[0]}"`)
      const robots = body.match(/<meta name="robots" content="([^"]*)"/)?.[1] ?? ''
      indexable(!/noindex/.test(robots), `${path} robots="${robots}"`)
    }
  })

  // ---- report ---------------------------------------------------------------

  rows.sort((a, b) => b.raters - a.raters || a.name.localeCompare(b.name))
  const jsonFile = arg('json')
  if (jsonFile) writeFileSync(jsonFile, JSON.stringify(rows, null, 1))

  const withBlock = rows.filter(r => r.block)
  console.log(
    `${base}: ${raterPaths.length} raters, ${CITIES.length} cities, ${rows.length} named by a rater, ` +
      `${rows.filter(r => r.raters >= CITY_FAQ_MIN_RATERS).length} named by ${CITY_FAQ_MIN_RATERS} or more, ${withBlock.length} with the block`,
  )
  let failed = false
  if (sitemap.status !== 200 || raterPaths.length === 0) {
    failed = true
    console.log(`FAIL  sitemap ${sitemap.status} with ${raterPaths.length} raters: nothing to check against`)
  }
  for (const c of checks) {
    // The last two only have something to test once a block exists.
    const bad = c.failures.length > 0 || (c.tested === 0 && withBlock.length > 0)
    failed ||= bad
    console.log(`${bad ? 'FAIL' : 'PASS'}  ${c.name}: ${c.tested - c.failures.length}/${c.tested}`)
    for (const f of c.failures.slice(0, 5)) console.log(`        ${f}`)
    if (c.failures.length > 5) console.log(`        and ${c.failures.length - 5} more`)
  }
  process.exit(failed ? 1 : 0)
}

main().catch(err => {
  console.error(err)
  process.exit(1)
})
