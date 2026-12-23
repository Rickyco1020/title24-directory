// Regression suite for the per-city copy.
//
// Run: npx tsx lib/city-copy.test.ts   (from the repo root)
//
// Same shape as place-match.test.ts: no framework, no database, and the length
// limits are checked against every real city name.

import { CITIES } from './california-data'
import { cityZonesAreExact, zonesForCity } from './climate-zones'
import { TITLE_BUDGET, chargeCheck, cityDescription, cityIntro, cityTitle, sharedCities } from './city-copy'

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

const raters = (count: number, services: Record<string, number> = {}) => ({
  count,
  services: new Map(Object.entries(services)),
})

// ---- titles ------------------------------------------------------------

same('no raters, no number', cityTitle('Avalon', 0, 0), 'HERS Raters in Avalon, CA')
same('one HERS rater', cityTitle('Avalon', 1, 1), '1 HERS Rater in Avalon, CA')
same('all HERS', cityTitle('Avalon', 3, 3), '3 HERS Raters in Avalon, CA')
same('some HERS', cityTitle('Irvine', 8, 5), '8 HERS/Title 24 Raters in Irvine, CA')
same('some HERS, no room for the state', cityTitle('Los Angeles', 8, 4), '8 HERS/Title 24 Raters in Los Angeles')
same('some HERS, no room for both kinds', cityTitle('Rancho Cucamonga', 2, 1), '2 Title 24 Raters in Rancho Cucamonga')
same('no HERS', cityTitle('Fresno', 6, 0), '6 Title 24 Raters in Fresno, CA')
same('no room for the state', cityTitle('Rancho Santa Margarita', 2, 2), '2 HERS Raters in Rancho Santa Margarita')
same('no room for the count', cityTitle('Rancho Santa Margarita', 12, 12), 'HERS Raters in Rancho Santa Margarita')

// ---- refrigerant charge ------------------------------------------------

const charge = (zones: string[], zonesAreCountys = false) =>
  chargeCheck({ name: 'Avalon', county: 'Los Angeles', zones, zonesAreCountys })

same('charge, no zone, no claim', charge([]), null)
for (let z = 1; z <= 16; z++) {
  // 2025 Single-Family Compliance Manual: air conditioners in Zones 2 and 8-15.
  const covered = z === 2 || (z >= 8 && z <= 15)
  check(`charge, zone ${z}`, charge([String(z)])!.includes(covered ? 'a new or altered air conditioner in climate zone' : 'An air conditioner does not'))
}
check('charge, split city names both sides', charge(['6', '8', '9'])!.includes('in zones 8 and 9 but not in zone 6'))
check('charge, split city names the city', charge(['6', '8'])!.startsWith('Avalon is split between climate zones 6 and 8'))
check('charge, county zones name the county', charge(['6', '8'], true)!.startsWith('Los Angeles County is split'))
check('charge, two zones, one rule', charge(['3', '4'])!.includes('climate zones 3 and 4'))

// ---- intro -------------------------------------------------------------

const intro = (r: ReturnType<typeof raters>, countyWide = true) =>
  cityIntro({ name: 'Avalon', county: 'Los Angeles', raters: r, countyWide })

same('intro, none', intro(raters(0)).count, 'No rater in this directory names Avalon in its service area yet.')
same('intro, none, pointer', intro(raters(0)).pointer, 'Raters who cover the whole county are listed below.')
same('intro, none, nobody county-wide', intro(raters(0), false).pointer, null)
same('intro, one', intro(raters(1)).count, '1 rater in this directory names Avalon in its service area.')
same('intro, many', intro(raters(8)).count, '8 raters in this directory name Avalon in their service area.')
same('intro, many, no pointer', intro(raters(8)).pointer, null)
same('services, unrecorded', intro(raters(2)).services, null)
same('services, one rater', intro(raters(1, { commissioning: 1, hers: 1 })).services, 'It offers HERS / ECC field verification and commissioning.')
same('services, both alike', intro(raters(2, { hers: 2 })).services, 'Both offer HERS / ECC field verification.')
same('services, all alike', intro(raters(6, { acceptance_testing: 6 })).services, 'All 6 offer acceptance testing.')
same(
  'services, mixed, most common first',
  intro(raters(8, { hers: 2, acceptance_testing: 7 })).services,
  'They offer acceptance testing (7 of 8) and HERS / ECC field verification (2 of 8).',
)
same('services, one kind, not all', intro(raters(4, { hers: 3 })).services, 'They offer HERS / ECC field verification (3 of 4).')

// ---- intro, who the raters are ------------------------------------------

const who = (named: { name: string; cities: number }[], count = named.length) =>
  cityIntro({ name: 'Avalon', county: 'Los Angeles', raters: raters(count), countyWide: true, named })

same('who, not passed, no names', intro(raters(2)).focus, null)
same('who, one', who([{ name: 'Acme Testing', cities: 3 }]).count, '1 rater in this directory names Avalon in its service area: Acme Testing.')
same('who, one, no doubled full stop', who([{ name: 'Acme Inc.', cities: 3 }]).count, '1 rater in this directory names Avalon in its service area: Acme Inc.')
same('who, one, only city', who([{ name: 'Acme', cities: 1 }]).focus, 'Avalon is the only city it names.')
same('who, one, several cities', who([{ name: 'Acme', cities: 7 }]).focus, 'Avalon is one of 7 cities it names.')
same(
  'who, two, in the order given',
  who([{ name: 'Acme', cities: 5 }, { name: 'Bolt Inc.', cities: 23 }]).count,
  '2 raters in this directory name Avalon in their service area: Acme and Bolt Inc.',
)
same('who, two, different reach', who([{ name: 'Acme', cities: 5 }, { name: 'Bolt', cities: 23 }]).focus, 'Acme names 5 cities and Bolt names 23 cities.')
same('who, two, one names only this city', who([{ name: 'Acme', cities: 1 }, { name: 'Bolt', cities: 4 }]).focus, 'Acme names only Avalon and Bolt names 4 cities.')
same('who, two, same reach', who([{ name: 'Acme', cities: 12 }, { name: 'Bolt', cities: 12 }]).focus, 'Each names 12 cities in all.')
same('who, two, neither names another', who([{ name: 'Acme', cities: 1 }, { name: 'Bolt', cities: 1 }]).focus, 'Neither names another city.')
same('who, three, none names another', who([{ name: 'A', cities: 1 }, { name: 'B', cities: 1 }, { name: 'C', cities: 1 }]).focus, 'None of them names another city.')
same(
  'who, four are still named',
  who([{ name: 'A', cities: 2 }, { name: 'B', cities: 3 }, { name: 'C', cities: 4 }, { name: 'D', cities: 9 }]).count,
  '4 raters in this directory name Avalon in their service area: A, B, C and D.',
)
const five = [1, 1, 3, 4, 9].map((cities, i) => ({ name: `R${i}`, cities }))
same('who, five are not named', who(five).count, '5 raters in this directory name Avalon in their service area.')
same('who, five, some name only this city', who(five).focus, '2 of them name no other city.')
same('who, five, one names only this city', who(five.map((r, i) => ({ ...r, cities: i ? 5 : 1 }))).focus, '1 of them names no other city.')
same('who, five, all name others', who(five.map(r => ({ ...r, cities: 6 }))).focus, null)
// A capped page holds fifty of sixty: a sentence about fifty would read as about all.
same('who, some of them is not all of them', who([{ name: 'Acme', cities: 2 }], 60).count, '60 raters in this directory name Avalon in their service area.')
same('who, some of them, no focus', who([{ name: 'Acme', cities: 2 }], 60).focus, null)
check('who, the count still leads', /^\d+ raters? in this directory/.test(who(five).count) && /^1 rater in/.test(who([{ name: '24 Hour Testing', cities: 2 }]).count))

// ---- intro, the cities sharing its raters --------------------------------

const cityRow = (name: string) => ({ slug: name.toLowerCase().replace(/ /g, '-'), name })
const also = (count: number, names: string[]) => sharedCities({ county: 'Los Angeles', count, shared: names.map(cityRow) })
same('shared, none', also(2, []), null)
same('shared, no raters', also(0, ['Glendale']), null)
same('shared, one rater', also(1, ['Glendale'])!.lead, 'It also names')
same('shared, two raters', also(2, ['Glendale'])!.lead, 'Both also name')
same('shared, more raters', also(3, ['Glendale'])!.lead, 'All 3 also name')
same('shared, names the county', also(2, ['Glendale'])!.tail, ' in Los Angeles County.')
same('shared, short list is whole', also(1, ['A', 'B', 'C'])!.more, 0)
const long = also(1, ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I'])!
same('shared, long list is cut', long.cities.length, 6)
same('shared, and says how many are left', long.more, 3)

// ---- zones -------------------------------------------------------------

const zoned = (zonesAreCountys: boolean) =>
  cityDescription({ name: 'Avalon', county: 'Los Angeles', zones: ['6', '8'], zonesAreCountys, raters: raters(1, { hers: 1 }), countyWide: true })
check('description, own zones', zoned(false).endsWith(' Los Angeles County, climate zones 6 and 8.'), zoned(false))
check('description, county zones', zoned(true).endsWith(' Los Angeles County spans climate zones 6 and 8.'), zoned(true))
check('Bradbury only has its county\'s zones', !cityZonesAreExact('bradbury', 'los-angeles'))
check('Fort Bragg is Zone 1, not Ukiah\'s Zone 2', zonesForCity('fort-bragg').join() === '1')
check('Thousand Oaks includes Newbury Park', zonesForCity('thousand-oaks').join() === '6,9')
check('Los Angeles has its own zones', cityZonesAreExact('los-angeles', 'los-angeles'))

// ---- every real city, worst case ----------------------------------------

const everything = { hers: 12, acceptance_testing: 11, commissioning: 10 }
for (const city of CITIES) {
  const zones = zonesForCity(city.slug, city.county_slug)
  const base = { name: city.name, county: city.county, zones, zonesAreCountys: !cityZonesAreExact(city.slug, city.county_slug) }

  for (const [count, hers] of [[0, 0], [1, 1], [1, 0], [12, 12], [12, 5], [12, 0]]) {
    const title = cityTitle(city.name, count, hers)
    check(`"${city.name}" title fits`, title.length <= TITLE_BUDGET, title)
    check(`"${city.name}" title keeps the city`, title.includes(city.name), title)
    check(`"${city.name}" claims HERS only when all are`, count === hers || !/\d HERS Rater/.test(title), title)
  }

  const full = cityDescription({ ...base, raters: raters(12, everything), countyWide: true })
  check(`"${city.name}" description fits`, full.length <= 155, `${full.length}: ${full}`)
  check(`"${city.name}" description leads with the count`, full.startsWith('12 Title 24 raters name '), full)
  check(`"${city.name}" description keeps the services`, full.includes('commissioning'), full)

  for (const countyWide of [true, false]) {
    const none = cityDescription({ ...base, raters: raters(0), countyWide })
    check(`"${city.name}" zero description fits, no number`, none.length <= 155 && !/\d/.test(none), none)
  }
}

console.log(`\n${passed} passed, ${failures.length} failed\n`)
if (failures.length) {
  console.log('FAILURES:')
  for (const f of failures.slice(0, 60)) console.log(`  ✗ ${f}`)
  process.exit(1)
}
console.log('All green.')
