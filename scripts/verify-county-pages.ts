/**
 * Acceptance crawl for the county pages. Read-only: GET requests only.
 *
 *   npx tsx scripts/verify-county-pages.ts --base https://www.title24directory.com
 *     [--report counties.json] [--concurrency 8]
 *
 * The expected numbers do not come from the county pages. They are counted from
 * the service types and service area each rater profile prints, so a county
 * page that miscounts cannot agree with itself and pass. The sentences are then
 * rebuilt from those counts with the page's own copy functions and compared
 * word for word.
 *
 * --report writes the per-county counts as JSON: the data behind every number
 * the pages print.
 * Exits 1 if any check fails, 2 on bad usage.
 */
import { writeFileSync } from 'node:fs'
import { CA_COUNTIES, CITIES } from '../lib/california-data'
import { CATEGORIES } from '../lib/categories'
import { zonesForCounty } from '../lib/climate-zones'
import {
  countyDescription,
  countyIntro,
  countyIsEnrichable,
  countyTitle,
  countyZoneMap,
  countyZoneNote,
  namedCities,
  tallyCounty,
} from '../lib/county-copy'

const TIMEOUT_MS = 60_000

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`)
  return i === -1 ? undefined : process.argv[i + 1]
}

const baseArg = arg('base')
const concurrency = Number(arg('concurrency') ?? 8)
if (!baseArg || !Number.isInteger(concurrency) || concurrency < 1) {
  console.error('usage: verify-county-pages.ts --base <url> [--report <file>] [--concurrency 8]')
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

/** Visible text, with the space a stripped tag leaves before punctuation removed. */
function text(html: string): string {
  return html
    .replace(/<(script|style|svg)\b[\s\S]*?<\/\1>/g, ' ')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&(#?\w+);/g, (whole, name: string) => ENTITIES[name] ?? whole)
    .replace(/\s+/g, ' ')
    .replace(/ ([,.])/g, '$1')
    .trim()
}

const hrefs = (html: string, re: RegExp) => new Set([...html.matchAll(re)].map(m => m[1]))
const listOf = (items: readonly string[]) =>
  items.length < 2 ? (items[0] ?? '') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`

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

// What the directory may not advertise, and what it has no source for.
const OFF_LIMITS = /CF1R|CF-1R|energy model|modeling|modelling|compliance report|permit office|population|\$\d/i

async function main() {
  // ---- what the pages should say, from the rater profiles ---------------

  const sitemap = await get('/sitemap.xml')
  const listed = [...sitemap.body.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => new URL(m[1]).pathname)
  const raterPaths = listed.filter(p => p.startsWith('/directory/rater/'))
  const listedCounties = new Set(listed.filter(p => p.startsWith('/directory/county/')))

  const labelToValue = new Map<string, string>(CATEGORIES.map(c => [c.label, c.value]))
  const rosters = new Map<string, { services: string[] }[]>()
  const naming = new Map<string, { count: number }>()
  const profiles = check('every rater profile in the sitemap loads, with a service type and a service area')
  await each(raterPaths, async path => {
    const { status, body } = await get(path)
    const header = body.split('<h1')[1]?.split('</header>')[0] ?? ''
    const services = [...header.matchAll(/<span class="tag">([\s\S]*?)<\/span>/g)]
      .map(m => labelToValue.get(text(m[1])))
      .filter((v): v is string => !!v)
    const area = body.split('Service area</h2>')[1]?.split('Back to directory')[0] ?? ''
    const cities = hrefs(area, /href="\/directory\/([^"/?#]+)"/g)
    const counties = hrefs(area, /href="\/directory\/county\/([^"/?#]+)"/g)
    profiles(status === 200 && services.length > 0 && cities.size + counties.size > 0, `${path} ${status}`)
    for (const slug of counties) {
      const list = rosters.get(slug)
      if (list) list.push({ services })
      else rosters.set(slug, [{ services }])
    }
    for (const slug of cities) naming.set(slug, { count: (naming.get(slug)?.count ?? 0) + 1 })
  })

  // ---- the county pages -------------------------------------------------

  const ok200 = check('county page answers 200')
  const robots = check('noindex,follow exactly when no rater covers the county')
  const inSitemap = check('in the sitemap exactly when a rater covers the county')
  const canonical = check('canonical is the page itself')
  const headline = check('"Raters" cell is the number of profiles covering the county')
  const title = check('title is the one the profile counts produce')
  const description = check('description is the one the profile counts produce')
  const lead = check('lead paragraph is the one the profile counts produce')
  const table = check('service-type table: there exactly when 2+ raters, and its rows are the profile counts')
  const zoneSection = check('zone section: there exactly when 2+ raters, with the county’s own note and city lists')
  const grid = check('city grid lists every city, and the numbers are the raters naming each one')
  const scope = check('county copy says nothing about CF1R, modeling, permits, population or prices')

  const report: Record<string, unknown>[] = []

  await each(CA_COUNTIES, async county => {
    const path = `/directory/county/${county.slug}`
    const raters = tallyCounty(rosters.get(county.slug) ?? [])
    const n = raters.count
    const inCounty = CITIES.filter(c => c.county_slug === county.slug)
    const named = namedCities(county.slug, naming)
    const zones = zonesForCounty(county.slug)
    const enriched = countyIsEnrichable(raters)
    const rows = CATEGORIES.map(c => ({ ...c, n: raters.services.get(c.value) ?? 0 }))

    report.push({
      county: county.name,
      slug: county.slug,
      raters: n,
      ...Object.fromEntries(rows.map(r => [r.value, r.n])),
      listed_under_more_than_one: raters.multi,
      cities_listed: inCounty.length,
      cities_named: named.length,
      named: named.map(c => `${c.name} (${c.count})`),
      zones,
      treatment: n === 0 ? 'none (noindex)' : enriched ? 'enriched' : 'left thin',
    })

    const { status, body } = await get(path)
    ok200(status === 200, `${path} ${status}`)
    if (status !== 200) return

    const robotsMeta = body.match(/<meta name="robots" content="([^"]*)"/)?.[1] ?? ''
    robots(
      n > 0 ? !/noindex/.test(robotsMeta) : robotsMeta.replace(/\s/g, '') === 'noindex,follow',
      `${path} n=${n} robots="${robotsMeta}"`,
    )
    inSitemap(listedCounties.has(path) === n > 0, `${path} n=${n}`)
    const canon = body.match(/<link rel="canonical" href="([^"]+)"/)?.[1]
    canonical(!!canon && new URL(canon).pathname === path, `${path} ${canon}`)

    const main = body.slice(body.indexOf('<main'), body.indexOf('</main>'))
    const cell = main.match(/<dt[^>]*>Raters<\/dt><dd[^>]*>([\s\S]*?)<\/dd>/)
    headline(!!cell && text(cell[1]) === String(n), `${path} n=${n} cell=${cell && text(cell[1])}`)

    const roster = n > 0 ? raters : null
    const t = text(body.match(/<title>([\s\S]*?)<\/title>/)?.[1] ?? '').replace(/ \| .*$/, '')
    title(t === countyTitle(county.name, roster), `${path} "${t}" want "${countyTitle(county.name, roster)}"`)
    const wantDescription = countyDescription({ name: county.name, raters: roster, zones })
    const d = text(body.match(/<meta name="description" content="([^"]*)"/)?.[1] ?? '')
    description(d === wantDescription, `${path} "${d}" want "${wantDescription}"`)

    const intro = roster
      ? countyIntro({ name: county.name, raters: roster, named, citiesListed: inCounty.length })
      : null
    const wantLead = [
      intro
        ? `${intro.roster}${intro.cities ? ` ${intro.cities}` : ''}`
        : `No rater covers ${county.name} County, California in this directory yet.`,
      ...(zones.length
        ? [`The county ${zones.length === 1 ? 'is in' : 'spans'} CEC climate ${zones.length === 1 ? 'zone' : 'zones'} ${listOf(zones)}.`]
        : []),
    ].join(' ')
    const gotLead = text(main.match(/<\/h1>([\s\S]*?)<dl/)?.[1] ?? '')
    lead(gotLead === wantLead, `${path}\n          got  "${gotLead}"\n          want "${wantLead}"`)

    const section = (heading: string) => {
      const at = main.search(new RegExp(`<h2[^>]*>${heading}`))
      return at === -1 ? null : main.slice(at, main.indexOf('</section>', at))
    }

    const tableHtml = section('Raters by service type')
    const items = tableHtml ? [...tableHtml.matchAll(/<li[^>]*>([\s\S]*?)<\/li>/g)].map(m => text(m[1])) : []
    table(
      enriched
        ? items.length === rows.length &&
            rows.every((r, i) => items[i] === `${r.label} ${r.code} ${r.n > 0 ? r.n : '— none listed'}`) &&
            text(tableHtml!).includes(`Counted from the ${n} listings covering ${county.name} County.`)
        : tableHtml === null,
      `${path} n=${n} rows=${JSON.stringify(items)}`,
    )

    const zoneHtml = section('Climate zones? ')
    const zoneText = zoneHtml ? text(zoneHtml) : ''
    const map = countyZoneMap(county.slug)
    zoneSection(
      enriched && zones.length
        ? zoneText.includes(countyZoneNote(county.name, zones)!) &&
            (map?.groups ?? []).every(g =>
              zoneText.includes(`Zone ${g.zone} ${g.cities.length ? g.cities.join(', ') : 'None of the cities listed here'}`),
            )
        : zoneHtml === null,
      `${path} n=${n} zones=${zones} "${zoneText.slice(0, 160)}"`,
    )

    // React puts comment nodes around the county name, so match the fixed part.
    const gridHtml = section('Cities in ') ?? ''
    const cells = new Map(
      [...gridHtml.matchAll(/<a [^>]*href="\/directory\/([^"/?#]+)"[^>]*>([\s\S]*?)<\/a>/g)].map(m => [
        m[1],
        Number(m[2].match(/<span class="t-label[^"]*"[^>]*>(\d+)/)?.[1] ?? 0),
      ]),
    )
    const want = new Map(named.map(c => [c.slug, c.count]))
    grid(
      cells.size === inCounty.length && inCounty.every(c => cells.get(c.slug) === (want.get(c.slug) ?? 0)),
      `${path} cells=${cells.size}/${inCounty.length} wrong=${inCounty
        .filter(c => cells.get(c.slug) !== (want.get(c.slug) ?? 0))
        .map(c => `${c.slug}:${cells.get(c.slug)}≠${want.get(c.slug) ?? 0}`)
        .slice(0, 5)}`,
    )

    // The rater cards carry each business's own description, which this page
    // does not write. Everything else in <main> is county copy.
    const own = [gotLead, tableHtml ? text(tableHtml) : '', zoneText, text(gridHtml), t, d].join(' ')
    scope(!OFF_LIMITS.test(own), `${path} "${own.match(OFF_LIMITS)?.[0]}"`)
  })

  // ---- report -----------------------------------------------------------

  report.sort((a, b) => String(a.county).localeCompare(String(b.county)))
  const reportFile = arg('report')
  if (reportFile) writeFileSync(reportFile, JSON.stringify(report, null, 1))

  const withListings = report.filter(r => (r.raters as number) > 0).length
  const enrichedCount = report.filter(r => r.treatment === 'enriched').length
  console.log(
    `${base}: ${raterPaths.length} raters, ${CA_COUNTIES.length} counties, ${withListings} with a listing ` +
      `(${enrichedCount} enriched, ${withListings - enrichedCount} left thin), ${listedCounties.size} county URLs in the sitemap`,
  )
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

main()
