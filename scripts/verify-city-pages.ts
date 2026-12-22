/**
 * Acceptance crawl for the two-tier city pages. Read-only: GET requests only.
 *
 *   npx tsx scripts/verify-city-pages.ts --base https://www.title24directory.com
 *     [--previous paths.txt] [--concurrency 8]
 *
 * The expected numbers do not come from the city pages. They are counted from
 * the service area each rater profile prints, so a city page that miscounts
 * cannot agree with itself and pass.
 *
 * --previous is a list of city paths, one per line, that were in the sitemap
 * before this rule shipped; every one must still answer 200.
 * Exits 1 if any check fails, 2 on bad usage.
 */
import { readFileSync } from 'node:fs'
import { CITIES } from '../lib/california-data'

const TIMEOUT_MS = 60_000

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`)
  return i === -1 ? undefined : process.argv[i + 1]
}

const baseArg = arg('base')
const concurrency = Number(arg('concurrency') ?? 8)
if (!baseArg || !Number.isInteger(concurrency) || concurrency < 1) {
  console.error('usage: verify-city-pages.ts --base <url> [--previous <file>] [--concurrency 8]')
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

const count = (path: string, re: RegExp) => new Set([...path.matchAll(re)].map(m => m[1]))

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

async function main() {
  // ---- what the page should say, from the rater profiles ----------------

  const sitemap = await get('/sitemap.xml')
  const listed = [...sitemap.body.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => new URL(m[1]).pathname)
  const raterPaths = listed.filter(p => p.startsWith('/directory/rater/'))
  const listedCities = new Set(listed.filter(p => /^\/directory\/[^/]+$/.test(p)))

  const named = new Map<string, number>()
  const countyWide = new Map<string, number>()
  const profiles = check('every rater profile in the sitemap loads and prints a service area')
  await each(raterPaths, async path => {
    const { status, body } = await get(path)
    const area = body.split('Service area</h2>')[1]?.split('Back to directory')[0] ?? ''
    const cities = count(area, /href="\/directory\/([^"/?#]+)"/g)
    const counties = count(area, /href="\/directory\/county\/([^"/?#]+)"/g)
    profiles(status === 200 && cities.size + counties.size > 0, `${path} ${status}`)
    for (const slug of cities) named.set(slug, (named.get(slug) ?? 0) + 1)
    // County-wide on a city page means covering the county without naming the city.
    for (const city of CITIES) {
      if (counties.has(city.county_slug) && !cities.has(city.slug)) {
        countyWide.set(city.slug, (countyWide.get(city.slug) ?? 0) + 1)
      }
    }
  })

  // ---- the city pages ---------------------------------------------------

  const ok200 = check('city page answers 200')
  const robots = check('noindex,follow exactly when no rater names the city')
  const inSitemap = check('in the sitemap exactly when a rater names the city')
  const agree = check('sitemap and robots agree')
  const canonical = check('canonical is the page itself')
  const headline = check('headline count is the city-specific count')
  const title = check('title number, if any, is the city-specific count')
  const description = check('description number, if any, is the city-specific count')
  const intro = check('intro gives the city-specific count, never the county-wide one')
  const tiers = check('tiers: "Serving <City>" first, "Also serving <County> County" second')
  const cards = check('full cards are the city-specific raters only')
  const itemList = check('ItemList holds the full cards, in order; absent when there are none')

  const CARD_LIMIT = 50

  await each(CITIES, async city => {
    const path = `/directory/${city.slug}`
    const n = named.get(city.slug) ?? 0
    const wide = countyWide.get(city.slug) ?? 0
    const { status, body } = await get(path)
    ok200(status === 200, `${path} ${status}`)
    if (status !== 200) return

    const robotsMeta = body.match(/<meta name="robots" content="([^"]*)"/)?.[1] ?? ''
    const noindex = /noindex/.test(robotsMeta)
    robots(n > 0 ? !noindex : robotsMeta.replace(/\s/g, '') === 'noindex,follow', `${path} n=${n} robots="${robotsMeta}"`)
    inSitemap(listedCities.has(path) === n > 0, `${path} n=${n}`)
    agree(listedCities.has(path) !== noindex, path)

    const canon = body.match(/<link rel="canonical" href="([^"]+)"/)?.[1]
    canonical(!!canon && new URL(canon).pathname === path, `${path} ${canon}`)

    const main = body.slice(body.indexOf('<main'), body.indexOf('</main>'))
    const cell = main.match(/<dt[^>]*>City-specific raters<\/dt><dd[^>]*>([\s\S]*?)<\/dd>/)
    headline(!!cell && text(cell[1]) === String(n), `${path} n=${n} headline=${cell && text(cell[1])}`)

    // Standalone numbers, with "Title 24" and the climate-zone list taken out.
    const numbers = (s: string) =>
      (s.replace(/Title 24/g, '').replace(/climate zones? [\d, and]*\d/g, '').match(/\d+/g) ?? []).map(Number)
    const t = text(body.match(/<title>([\s\S]*?)<\/title>/)?.[1] ?? '').replace(/ \| .*$/, '')
    title(t.includes(city.name) && numbers(t).every(x => n > 0 && x === n), `${path} n=${n} "${t}"`)
    const d = text(body.match(/<meta name="description" content="([^"]*)"/)?.[1] ?? '')
    description(
      d.includes(city.name) && (n > 0 ? numbers(d)[0] === n : numbers(d).length === 0),
      `${path} n=${n} "${d}"`,
    )

    const lead = text(main.match(/<\/h1>([\s\S]*?)<dl/)?.[1] ?? '')
    intro(
      lead.includes(city.name) &&
        lead.includes(`${city.county} County`) &&
        (n > 0 ? numbers(lead)[0] === n : numbers(lead).length === 0),
      `${path} n=${n} "${lead}"`,
    )

    const h2s = [...main.matchAll(/<h2[^>]*>([\s\S]*?)<\/h2>/g)].map(m => text(m[1]))
    const first = h2s.indexOf(`Serving ${city.name}`)
    const second = h2s.findIndex(h => h.startsWith(`Also serving ${city.county} County`))
    tiers(
      n + wide === 0 ? second === -1 : first !== -1 && (wide > 0 ? second > first : second === -1),
      `${path} n=${n} wide=${wide} h2=${JSON.stringify(h2s)}`,
    )

    const at = main.indexOf('<details')
    const full = at === -1 ? main : main.slice(0, at)
    const hrefs = [...full.matchAll(/<h3[^>]*><a [^>]*href="(\/directory\/rater\/[^"]+)"/g)].map(m => m[1])
    cards(hrefs.length === Math.min(n, CARD_LIMIT), `${path} n=${n} cards=${hrefs.length}`)

    const lists = [...body.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
      .map(m => JSON.parse(m[1]))
      .flatMap(node => node['@graph'] ?? [node])
      .filter(node => node['@type'] === 'ItemList')
    const items = (lists[0]?.itemListElement ?? []) as { position: number; url: string }[]
    itemList(
      n === 0
        ? lists.length === 0
        : lists.length === 1 &&
            lists[0].numberOfItems === n &&
            items.length === hrefs.length &&
            items.every((item, i) => item.position === i + 1 && new URL(item.url).pathname === hrefs[i]),
      `${path} n=${n} lists=${lists.length} numberOfItems=${lists[0]?.numberOfItems} items=${items.length}`,
    )
  })

  const previousFile = arg('previous')
  if (previousFile) {
    const previous = check('every city URL that was in the old sitemap still answers 200')
    const paths = readFileSync(previousFile, 'utf8').split(/\s+/).filter(Boolean)
    await each(paths, async path => {
      const { status } = await get(path)
      previous(status === 200, `${path} ${status}`)
    })
  }

  // ---- report -----------------------------------------------------------

  const indexable = CITIES.filter(c => (named.get(c.slug) ?? 0) > 0).length
  console.log(`${base}: ${raterPaths.length} raters, ${CITIES.length} cities, ${indexable} with a city-specific rater, ${listedCities.size} city URLs in the sitemap`)
  let failed = false
  if (sitemap.status !== 200 || raterPaths.length === 0) {
    failed = true
    console.log(`FAIL  sitemap ${sitemap.status} with ${raterPaths.length} raters: nothing to check against`)
  }
  for (const c of checks) {
    const bad = c.failures.length > 0 || c.tested === 0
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
