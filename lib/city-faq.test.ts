// Regression suite for the city page's questions and answers.
//
// Run: npx tsx lib/city-faq.test.ts   (from the repo root)
//
// Same shape as city-copy.test.ts: no framework, no database. The wording is
// pinned on a few real shapes of data, then swept across every real city name
// and zone set for the things that must never appear.

import { CITIES } from './california-data'
import { cityZonesAreExact, zonesForCity } from './climate-zones'
import { CITY_FAQ_MIN_RATERS, cityFaqs, tallyForFaq, type FaqRaters } from './city-faq'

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

const raters = (
  count: number,
  services: Record<string, number>,
  rest: Partial<Pick<FaqRaters, 'multiType' | 'untyped' | 'withCertNumber'>> = {},
): FaqRaters => ({
  count,
  services: new Map(Object.entries(services)),
  multiType: 0,
  untyped: 0,
  withCertNumber: 0,
  ...rest,
})

const city = (over: Partial<Parameters<typeof cityFaqs>[0]> = {}) =>
  cityFaqs({
    name: 'Sacramento',
    county: 'Sacramento',
    raters: raters(18, { hers: 8, acceptance_testing: 11 }, { multiType: 1, withCertNumber: 4 }),
    countyWide: true,
    zones: ['12'],
    zonesAreCountys: false,
    ...over,
  })

// ---- the tally ---------------------------------------------------------

{
  const t = tallyForFaq([
    { services: ['hers'], license_number: 'CC-1' },
    { services: ['hers', 'ecc'], license_number: '  ' }, // one type under two names, blank number
    { services: ['acceptance_testing', 'hers'], license_number: null },
    { services: null, license_number: 'ME-2' },
  ])
  same('tally: count', t.count, 4)
  same('tally: hers, alias collapsed', t.services.get('hers'), 3)
  same('tally: acceptance', t.services.get('acceptance_testing'), 1)
  same('tally: no ecc key', t.services.has('ecc'), false)
  same('tally: hers + ecc is one type, not two', t.multiType, 1)
  same('tally: no services', t.untyped, 1)
  same('tally: a blank number is not a number', t.withCertNumber, 2)
}

// ---- when there is no block ---------------------------------------------

same('minimum is three', CITY_FAQ_MIN_RATERS, 3)
same('two raters: nothing', city({ raters: raters(2, { hers: 2 }) }).length, 0)
same('three raters, no number shown: three answers', city({ raters: raters(3, { hers: 3 }) }).length, 3)
same('three raters, a number shown: four answers', city({ raters: raters(3, { hers: 3 }, { withCertNumber: 1 }) }).length, 4)
same('no zone: nothing', city({ zones: [] }).length, 0)
same("the county's zones, not the city's: nothing", city({ zones: ['6', '8', '9'], zonesAreCountys: true }).length, 0)
same('a rater with no service type: nothing', city({ raters: raters(3, { hers: 2 }, { untyped: 1 }) }).length, 0)
same('no service type at all: nothing', city({ raters: raters(3, {}, { untyped: 3 }) }).length, 0)
same('a category with no wording: nothing', city({ raters: raters(3, { hers: 2, air_balancing: 1 }) }).length, 0)

// ---- the wording ---------------------------------------------------------

{
  const [many, types, certs, zone] = city()
  same('count: question', many.q, 'How many Title 24 raters serve Sacramento?')
  same(
    'count: answer',
    many.a,
    'This directory lists 18 raters who name Sacramento in their service area. Any rater who covers all of Sacramento County without naming Sacramento is listed separately on this page, under "Also serving Sacramento County". The figure counts this directory\'s listings, not every rater who works in Sacramento.',
  )
  same('types: question', types.q, 'What do the raters serving Sacramento do?')
  same(
    'types: two, most common first, with the overlap',
    types.a,
    'Of the 18 raters naming Sacramento, 11 are listed as acceptance testers (functional tests on non-residential buildings, recorded on NRCA certificates) and 8 as HERS / ECC raters (field verification, recorded on a CF3R). 1 is listed under both, so the figures add up to more than 18.',
  )
  same('certs: question', certs.q, 'Do the listings for Sacramento show certification numbers?')
  same(
    'certs: some',
    certs.a,
    'This directory shows a certification number on 4 of the 18 listings naming Sacramento. It is the number the business gave or published, and the directory has not checked it.',
  )
  same('zone: question', zone.q, 'Which climate zone is Sacramento in?')
  same(
    'zone: one',
    zone.a,
    'Sacramento is in California climate zone 12. The Energy Commission sets the zone by ZIP code, and some of what a rater has to verify depends on it.',
  )
}

same(
  'count: nobody county-wide',
  city({ countyWide: false })[0].a,
  "This directory lists 18 raters who name Sacramento in their service area. The figure counts this directory's listings, not every rater who works in Sacramento.",
)

same(
  'types: one type',
  city({ name: 'Vacaville', county: 'Solano', raters: raters(6, { hers: 6 }) })[1].a,
  'All 6 raters naming Vacaville are listed as HERS / ECC raters (field verification, recorded on a CF3R).',
)
same(
  'types: three, a single one of the last, more than one overlap',
  city({
    name: 'San Jose',
    county: 'Santa Clara',
    raters: raters(16, { hers: 6, acceptance_testing: 10, commissioning: 1 }, { multiType: 2 }),
  })[1].a,
  'Of the 16 raters naming San Jose, 10 are listed as acceptance testers (functional tests on non-residential buildings, recorded on NRCA certificates), 6 as HERS / ECC raters (field verification, recorded on a CF3R) and 1 as a commissioning agent (HVAC and mechanical systems in non-residential buildings). 2 are listed under more than one type, so the figures add up to more than 16.',
)
same(
  'types: one type covers everybody, another is held as well',
  city({ name: 'Daly City', county: 'San Mateo', raters: raters(3, { hers: 3, commissioning: 1 }, { multiType: 1 }) })[1].a,
  'All 3 raters naming Daly City are listed as HERS / ECC raters (field verification, recorded on a CF3R). 1 is also listed as a commissioning agent (HVAC and mechanical systems in non-residential buildings).',
)
same(
  'types: one type covers everybody, two others are held as well',
  city({
    name: 'Folsom',
    county: 'Sacramento',
    raters: raters(7, { hers: 7, acceptance_testing: 2, commissioning: 1 }, { multiType: 3 }),
  })[1].a,
  'All 7 raters naming Folsom are listed as HERS / ECC raters (field verification, recorded on a CF3R). 2 are also listed as acceptance testers (functional tests on non-residential buildings, recorded on NRCA certificates) and 1 as a commissioning agent (HVAC and mechanical systems in non-residential buildings).',
)
same(
  'types: a tie keeps the display order, and no overlap says nothing',
  city({ name: 'Fremont', county: 'Alameda', raters: raters(4, { acceptance_testing: 2, hers: 2 }) })[1].a,
  'Of the 4 raters naming Fremont, 2 are listed as HERS / ECC raters (field verification, recorded on a CF3R) and 2 as acceptance testers (functional tests on non-residential buildings, recorded on NRCA certificates).',
)
same(
  'types: a single rater of the leading type',
  city({ raters: raters(3, { commissioning: 1, hers: 1, acceptance_testing: 1 }) })[1].a,
  'Of the 3 raters naming Sacramento, 1 is listed as a HERS / ECC rater (field verification, recorded on a CF3R), 1 as an acceptance tester (functional tests on non-residential buildings, recorded on NRCA certificates) and 1 as a commissioning agent (HVAC and mechanical systems in non-residential buildings).',
)

check(
  'certs: no question when no listing shows a number',
  city({ raters: raters(9, { hers: 9 }) }).every(f => !/certification/i.test(`${f.q} ${f.a}`)),
)
same(
  'certs: one',
  city({ raters: raters(8, { hers: 8 }, { withCertNumber: 1 }) })[2].a,
  'This directory shows a certification number on 1 of the 8 listings naming Sacramento. It is the number the business gave or published, and the directory has not checked it.',
)
same(
  'certs: all',
  city({ raters: raters(3, { hers: 3 }, { withCertNumber: 3 }) })[2].a,
  'This directory shows a certification number on all 3 listings naming Sacramento. It is the number the business gave or published, and the directory has not checked it.',
)

same(
  'zone: several',
  city({ name: 'Los Angeles', county: 'Los Angeles', zones: ['6', '8', '9'] }).at(-1)?.a,
  'Los Angeles is split between California climate zones 6, 8 and 9. The Energy Commission sets the zone by ZIP code, so check the project address. Some of what a rater has to verify depends on the zone.',
)

// ---- every real city, every shape of data ----------------------------------

// Things this directory has no source for, or does not advertise.
const NEVER = /CF1R|model|\$|\bfees?\b|\bcosts?\b|\bprices?\b|permit|certified|licen[cs]ed|verified raters|best|top-rated|review/i
const SHAPES: FaqRaters[] = [
  raters(3, { hers: 3 }),
  raters(3, { acceptance_testing: 3 }, { withCertNumber: 3 }),
  raters(7, { hers: 5, acceptance_testing: 2 }, { withCertNumber: 1 }),
  raters(18, { hers: 8, acceptance_testing: 11 }, { multiType: 1, withCertNumber: 4 }),
  raters(16, { hers: 6, acceptance_testing: 10, commissioning: 1 }, { multiType: 1, withCertNumber: 6 }),
  raters(120, { hers: 70, acceptance_testing: 60, commissioning: 12 }, { multiType: 20, withCertNumber: 55 }),
]

let withBlock = 0
for (const c of CITIES) {
  const zones = zonesForCity(c.slug, c.county_slug)
  const exact = cityZonesAreExact(c.slug, c.county_slug)
  for (const shape of SHAPES) {
    for (const countyWide of [true, false]) {
      const faqs = cityFaqs({ name: c.name, county: c.county, raters: shape, countyWide, zones, zonesAreCountys: !exact })
      const where = `${c.slug} n=${shape.count}`
      if (!zones.length || !exact) {
        check(`no block without the city's own zone: ${where}`, faqs.length === 0)
        continue
      }
      withBlock++
      check(`three answers, four with a number shown: ${where}`, faqs.length === (shape.withCertNumber > 0 ? 4 : 3))
      check(`questions differ: ${where}`, new Set(faqs.map(f => f.q)).size === faqs.length)
      for (const { q, a } of faqs) {
        const both = `${q} ${a}`
        check(`names the city: ${where}`, q.includes(c.name) && a.includes(c.name), q)
        check(`nothing we have no source for: ${where}`, !NEVER.test(both), both.match(NEVER)?.[0])
        check(`clean text: ${where}`, !/undefined|NaN|null|\s{2}|\s[.,]|\.\.|^\s|\s$/.test(both), both)
        check(`a question, then a sentence: ${where}`, q.endsWith('?') && a.endsWith('.'), both)
      }
      // Every number in the answers is one the page was given.
      const given = new Set([
        shape.count,
        shape.multiType,
        shape.withCertNumber,
        ...shape.services.values(),
        ...zones.map(Number),
      ])
      const printed = faqs
        .map(f => f.a.replace(/Title 24/g, '').replace(/CF3R/g, ''))
        .join(' ')
        .match(/\d+/g)
      check(`no number of its own: ${where}`, (printed ?? []).every(n => given.has(Number(n))), String(printed))
      check(`county-wide line only when someone is: ${where}`, faqs[0].a.includes('Also serving') === countyWide)
    }
  }
}
check('the sweep reached real cities', withBlock > 2000, String(withBlock))

console.log(`${passed} passed, ${failures.length} failed`)
for (const f of failures) console.log(`  FAIL ${f}`)
process.exit(failures.length ? 1 : 0)
