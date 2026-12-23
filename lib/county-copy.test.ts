// Regression suite for the per-county copy.
//
// Run: npx tsx lib/county-copy.test.ts   (from the repo root)
//
// Same shape as city-copy.test.ts: no framework and no database. The listing
// counts here are made up to reach each branch; the structural checks at the
// bottom run against every real county, city and climate zone.

import { CA_COUNTIES, CITIES } from './california-data'
import { CATEGORIES } from './categories'
import { AC_CHARGE_ZONES } from './city-copy'
import { CITY_ZONES, zonesForCounty } from './climate-zones'
import {
  ENRICH_MIN_RATERS,
  TITLE_BUDGET,
  countyDescription,
  countyIntro,
  countyIsEnrichable,
  countyTitle,
  countyZoneMap,
  countyZoneNote,
  leadingCities,
  namedCities,
  serviceRows,
  tallyCounty,
  type NamedCity,
} from './county-copy'

let passed = 0
const failures: string[] = []

function same(name: string, got: unknown, want: unknown) {
  if (got === want) passed++
  else failures.push(`${name}\n      got  ${JSON.stringify(got)}\n      want ${JSON.stringify(want)}`)
}

function check(name: string, cond: boolean, detail = '') {
  if (cond) passed++
  else failures.push(`${name}${detail ? ` — ${detail}` : ''}`)
}

/** A roster of listings, each given as its list of service values. */
const roster = (...listings: string[][]) => tallyCounty(listings.map(services => ({ services })))
const H = ['hers']
const A = ['acceptance_testing']
const X = ['commissioning']
const cities = (...counts: number[]): NamedCity[] =>
  counts.map((count, i) => ({ slug: `c${i}`, name: `City${i}`, count }))

// ---- tally -------------------------------------------------------------

const mixed = roster(H, A, [...H, ...A], [...H, ...A, ...X])
same('tally, count', mixed.count, 4)
same('tally, hers', mixed.services.get('hers'), 3)
same('tally, acceptance', mixed.services.get('acceptance_testing'), 3)
same('tally, commissioning', mixed.services.get('commissioning'), 1)
same('tally, listed under more than one', mixed.multi, 2)

// 'ecc' was merged into 'hers'. A row carrying both is one HERS / ECC rater,
// and is not listed under two types.
const legacy = roster(['hers', 'ecc'], ['ecc'])
same('tally, ecc alias counts as hers', legacy.services.get('hers'), 2)
same('tally, ecc alias is not a second type', legacy.multi, 0)
same('tally, null services', tallyCounty([{ services: null }]).count, 1)

same('table, one row per category', serviceRows(mixed).length, CATEGORIES.length)
same('table, zero stays a row', serviceRows(roster(H)).find(r => r.value === 'commissioning')?.n, 0)

// ---- which counties get more than a sentence ----------------------------

same('threshold', ENRICH_MIN_RATERS, 2)
check('one listing is left thin', !countyIsEnrichable(roster(H)))
check('two listings can be broken down', countyIsEnrichable(roster(H, A)))
check('no roster, nothing to enrich', !countyIsEnrichable(null))

// ---- roster sentence ---------------------------------------------------

const lead = (r: ReturnType<typeof roster>) =>
  countyIntro({ name: 'Kings', raters: r, named: [], citiesListed: 4 }).roster

same('one rater', lead(roster(A)), '1 rater in this directory covers Kings County, listed as an acceptance tester.')
same(
  'one rater, two types',
  lead(roster([...H, ...X])),
  '1 rater in this directory covers Kings County, listed as a HERS / ECC rater and a commissioning agent.',
)
same('one rater, nothing recorded', lead(roster([])), '1 rater in this directory covers Kings County.')
same('two, same type', lead(roster(H, H)), '2 raters in this directory cover Kings County, both listed as HERS / ECC raters.')
same('four, same type', lead(roster(A, A, A, A)), '4 raters in this directory cover Kings County, all listed as acceptance testers.')
same(
  'split, no overlap',
  lead(roster(H, H, A)),
  '3 raters in this directory cover Kings County: 2 HERS / ECC raters and 1 acceptance tester.',
)
same(
  'split, most common first',
  lead(roster(A, A, H, X)),
  '4 raters in this directory cover Kings County: 2 acceptance testers, 1 HERS / ECC rater and 1 commissioning agent.',
)
same(
  'overlap is counted',
  lead(roster(H, A, [...H, ...A])),
  '3 raters in this directory cover Kings County: 2 HERS / ECC raters and 2 acceptance testers, with 1 listed under more than one.',
)
same(
  'everyone overlaps, two',
  lead(roster([...H, ...A], [...H, ...X])),
  '2 raters in this directory cover Kings County: 2 HERS / ECC raters, 1 acceptance tester and 1 commissioning agent, with both listed under more than one.',
)
same(
  'everyone overlaps, three',
  lead(roster([...H, ...A], [...H, ...A], [...H, ...A])),
  '3 raters in this directory cover Kings County: 3 HERS / ECC raters and 3 acceptance testers, with all 3 listed under more than one.',
)
same('nothing recorded', lead(roster([], [])), '2 raters in this directory cover Kings County.')
// A service value the directory no longer has is left out, not printed raw.
check('unknown value is not printed', !lead(roster(['solar_audit'], H)).includes('solar'))

// ---- most-named cities -------------------------------------------------

const names = (list: NamedCity[]) => leadingCities(list).map(c => c.count).join(',')
same('leaders, clear top three', names(cities(18, 7, 5, 3, 3)), '18,7,5')
same('leaders, tie at the cut drops the tied', names(cities(8, 5, 3, 3, 2)), '8,5')
same('leaders, tie below one leader', names(cities(2, 1, 1, 1, 1)), '2')
same('leaders, tie from the top past three', names(cities(1, 1, 1, 1)), '')
same('leaders, three tied and no more', names(cities(2, 2, 2)), '2,2,2')
same('leaders, none named', names([]), '')

const cityLine = (named: NamedCity[], citiesListed = 10) =>
  countyIntro({ name: 'Kings', raters: roster(H, A), named, citiesListed }).cities

same('cities, none named', cityLine([]), null)
same('cities, one city in the county', cityLine(cities(9), 1), null)
same('cities, one named', cityLine(cities(9)), 'City0 is the only Kings County city that a listing names.')
same('cities, clear leaders', cityLine(cities(18, 7, 5, 3)), 'City0, City1 and City2 are the cities named most often in listings.')
same('cities, one leader', cityLine(cities(2, 1, 1, 1)), 'City0 is the city named most often in listings.')
same('cities, every named city listed', cityLine(cities(3, 2)), 'Listings name City0 and City1 in their service areas.')
same('cities, no clear lead', cityLine(cities(1, 1, 1, 1, 1)), 'Listings name 5 of its cities.')

// ---- named cities come from the city pages' own tally -------------------

const laNamed = namedCities(
  'los-angeles',
  new Map([
    ['long-beach', { count: 5 }],
    ['los-angeles', { count: 8 }],
    ['torrance', { count: 5 }],
    ['irvine', { count: 9 }], // Orange County: must not appear
    ['pasadena', { count: 0 }],
  ]),
)
same('named, own county only, most named first, ties by name', laNamed.map(c => `${c.slug}:${c.count}`).join(' '), 'los-angeles:8 long-beach:5 torrance:5')
same('named, no tally', namedCities('los-angeles', null).length, 0)

// ---- title -------------------------------------------------------------

same('title, roster unknown', countyTitle('Kings', null), 'HERS Raters in Kings County, CA')
same('title, has a HERS rater', countyTitle('Kings', roster(H, A)), 'HERS Raters in Kings County, CA')
same('title, no HERS rater', countyTitle('Kings', roster(A)), 'Title 24 Raters in Kings County, CA')
same('title, empty roster claims nothing new', countyTitle('Kings', roster()), 'HERS Raters in Kings County, CA')
same('title, long name drops the state', countyTitle('San Luis Obispo', roster(H)), 'HERS Raters in San Luis Obispo County')
same('title, long name with no HERS rater', countyTitle('San Luis Obispo', roster(A)), 'Title 24 Raters: San Luis Obispo County')

// ---- description -------------------------------------------------------

const GENERIC = 'Find HERS and ECC raters, commissioning agents and Title 24 acceptance testers in Kings County, California.'
same('description, roster unknown', countyDescription({ name: 'Kings', raters: null, zones: ['13'] }), GENERIC)
same('description, nobody listed', countyDescription({ name: 'Kings', raters: roster(), zones: ['13'] }), GENERIC)
same(
  'description, one rater',
  countyDescription({ name: 'Kings', raters: roster(A), zones: ['13'] }),
  '1 Title 24 rater covers Kings County, CA, listed as an acceptance tester. Climate zone 13.',
)
same(
  'description, several',
  countyDescription({ name: 'Kings', raters: roster(A, A, H), zones: ['13', '16'] }),
  '3 Title 24 raters cover Kings County, CA. By service type: 2 acceptance testing and 1 HERS/ECC. Climate zones 13 and 16.',
)
same(
  'description, no zone on file',
  countyDescription({ name: 'Kings', raters: roster(A, H), zones: [] }),
  '2 Title 24 raters cover Kings County, CA. By service type: 1 HERS/ECC and 1 acceptance testing.',
)

// ---- climate zones -----------------------------------------------------

same('zone note, no zone, no claim', countyZoneNote('Humboldt', []), null)
check('zone note, split names both sides', countyZoneNote('Orange', ['6', '8'])!.includes('in zone 8 but not in zone 6'))
check('zone note, split starts with the county', countyZoneNote('Orange', ['6', '8'])!.startsWith('Orange County is split between climate zones 6 and 8'))
check(
  'zone note, one zone',
  countyZoneNote('Sacramento', ['12'])!.startsWith('Sacramento County is in one climate zone, 12, so the same rule applies across the county. Under the 2025'),
)
check(
  'zone note, two zones, one rule',
  countyZoneNote('Monterey', ['3', '4'])!.startsWith('Monterey County spans climate zones 3 and 4, and the refrigerant charge rule is the same in both. Under the 2025'),
)
check(
  'zone note, three zones, one rule',
  countyZoneNote('Santa Barbara', ['4', '5', '6'])!.includes('is the same in all of them.'),
)

same('zone map, one zone has nothing to sort', countyZoneMap('sacramento'), null)
same('zone map, no zone on file', countyZoneMap('humboldt'), null)
const la = countyZoneMap('los-angeles')!
same('zone map, zone order', la.groups.map(g => g.zone).join(','), '6,8,9,14,16')
check('zone map, a split city is under each of its zones', ['6', '8', '9'].every(z => la.groups.find(g => g.zone === z)!.cities.includes('Los Angeles')))
check('zone map, says so', la.split)
check('zone map, a city with no ZIP in the CEC list is not given a zone', la.unmapped.includes('Signal Hill') && la.groups.every(g => !g.cities.includes('Signal Hill')))

// ---- every real county -------------------------------------------------
// Rosters a county could plausibly have, including ones far larger than today's,
// so the length limits hold as the directory grows.

const big = tallyCounty([
  ...Array.from({ length: 140 }, () => ({ services: H })),
  ...Array.from({ length: 120 }, () => ({ services: [...H, ...A] })),
  ...Array.from({ length: 110 }, () => ({ services: [...A, ...X] })),
])
const samples = [roster(A), roster(H), roster(H, A), roster(H, A, X, [...H, ...A]), big]
const BANNED = /CF1R|CF-1R|energy model|modeling|modelling|compliance report|permit office|population|\$\d/i

for (const county of CA_COUNTIES) {
  const zones = zonesForCounty(county.slug)
  const inCounty = CITIES.filter(c => c.county_slug === county.slug)

  for (const raters of [null, ...samples]) {
    const title = countyTitle(county.name, raters)
    check(`"${county.name}" title fits`, title.length <= TITLE_BUDGET, title)
    check(`"${county.name}" title keeps the county`, title.includes(`${county.name} County`), title)
    check(
      `"${county.name}" title claims HERS only when one is listed`,
      !title.startsWith('HERS') || raters === null || (raters.services.get('hers') ?? 0) > 0,
      title,
    )

    const description = countyDescription({ name: county.name, raters, zones })
    check(`"${county.name}" description fits`, description.length <= 155, `${description.length}: ${description}`)
    check(`"${county.name}" description names the county`, description.includes(`${county.name} County`), description)
    check(`"${county.name}" description, field services only`, !BANNED.test(description), description)
    if (raters) {
      check(`"${county.name}" description leads with the count`, description.startsWith(`${raters.count} Title 24 rater`), description)
    } else {
      check(`"${county.name}" description, no roster, no number`, !/\d/.test(description.replace('Title 24', '')), description)
    }
  }

  for (const raters of samples) {
    const everyCity = inCounty.map((c, i) => ({ slug: c.slug, name: c.name, count: (i % 4) + 1 }))
    for (const named of [[], everyCity.slice(0, 1), everyCity]) {
      const intro = countyIntro({ name: county.name, raters, named, citiesListed: inCounty.length })
      const text = `${intro.roster} ${intro.cities ?? ''}`
      check(`"${county.name}" intro opens with the count`, intro.roster.startsWith(`${raters.count} rater`), intro.roster)
      check(`"${county.name}" intro, field services only`, !BANNED.test(text), text)
      check(`"${county.name}" intro has no raw slug`, !/_|undefined|null|NaN/.test(text), text)
    }
  }

  const note = countyZoneNote(county.name, zones)
  if (!zones.length) {
    same(`"${county.name}" no zone on file, no zone note`, note, null)
  } else {
    check(`"${county.name}" zone note names the county`, note!.includes(`${county.name} County`), note!)
    check(`"${county.name}" zone note, field services only`, !BANNED.test(note!), note!)
    const checked = zones.filter(z => AC_CHARGE_ZONES.has(z)).length
    const split = checked > 0 && checked < zones.length
    same(`"${county.name}" zone note says "split" only when the rule splits`, note!.includes('is split between'), split)
    same(`"${county.name}" zone note says "the same" only when it is`, /the same rule applies across|rule is the same in/.test(note!), !split)
  }

  const map = countyZoneMap(county.slug)
  same(`"${county.name}" zone map only for several zones`, map !== null, zones.length > 1)
  for (const city of inCounty) {
    const own = CITY_ZONES[city.slug] ?? []
    // A city's zones must be among its county's, or the map would hide one.
    if (zones.length) {
      check(`"${city.name}" zones are inside ${county.name} County's`, own.every(z => zones.includes(z)), `${own} vs ${zones}`)
    }
    if (!map) continue
    const under = map.groups.filter(g => g.cities.includes(city.name)).map(g => g.zone)
    same(`"${city.name}" is under exactly its own zones`, under.join(','), own.filter(z => zones.includes(z)).join(','))
    same(`"${city.name}" is unmapped only when it has no zone`, map.unmapped.includes(city.name), under.length === 0)
  }
}

console.log(`\n${passed} passed, ${failures.length} failed\n`)
if (failures.length) {
  console.log('FAILURES:')
  for (const f of failures.slice(0, 60)) console.log(`  ✗ ${f}`)
  process.exit(1)
}
console.log('All green.')
