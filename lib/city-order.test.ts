// Regression suite for the order raters are drawn in on a city page.
//
// Run: npx tsx lib/city-order.test.ts   (from the repo root)
//
// Same shape as city-copy.test.ts: no framework, no database.

import { CITIES } from './california-data'
import {
  citiesMentioned,
  citiesNamed,
  citiesSharingRaters,
  mentionsCity,
  orderCityRaters,
  orderCountyWide,
  tieBreak,
  type OrderableRater,
} from './city-order'

let passed = 0
const failures: string[] = []

function same(name: string, got: unknown, want: unknown) {
  const g = JSON.stringify(got)
  const w = JSON.stringify(want)
  if (g === w) passed++
  else failures.push(`${name}\n      got  ${g}\n      want ${w}`)
}

function check(name: string, cond: boolean, detail = '') {
  if (cond) passed++
  else failures.push(`${name}${detail ? ` — ${detail}` : ''}`)
}

const rater = (id: string, over: Partial<OrderableRater> = {}): OrderableRater => ({
  id,
  status: 'approved',
  business_name: `Rater ${id}`,
  description: null,
  cities_served: [],
  counties_served: [],
  ...over,
})
const ids = (list: readonly OrderableRater[]) => list.map(r => r.id).join(' ')
const mentioned = (text: string) => [...citiesMentioned(text)].sort().join(' ')

// ---- which cities a text mentions ----------------------------------------

same('a plain mention', mentioned('Based in Burbank since 1994.'), 'burbank')
same('several', mentioned('Serving Burbank, Glendale and Pasadena.'), 'burbank glendale pasadena')
same('a longer name is itself, not its first word', mentioned('Offices in Bell Gardens.'), 'bell-gardens')
same('a longer name is itself, not its last word', mentioned('Offices in South Pasadena.'), 'south-pasadena')
same('West Hollywood is not Hollywood or anything else', mentioned('We test in West Hollywood.'), 'west-hollywood')
same('a county is not the city', mentioned('Serving Orange County and Los Angeles County.'), '')
same('counties, plural', mentioned('Riverside counties'), '')
same('a city next to its county', mentioned('Serving Riverside and all of Riverside County.'), 'riverside')
same('a common word is not a city', mentioned('We support local commerce and industry with a clear vista.'), '')
same('but the capitalised name is', mentioned('Based in Commerce.'), 'commerce')
same('accents fold', mentioned('Serving La Cañada Flintridge.'), CITIES.some(c => c.slug === 'la-canada-flintridge') ? 'la-canada-flintridge' : '')
same('nothing', mentioned(''), '')
check('the business name counts', mentionsCity(rater('a', { business_name: 'Fresno Air Balance' }), 'fresno'))
check('the description counts', mentionsCity(rater('a', { description: 'A Stockton company.' }), 'stockton'))
check('another city does not', !mentionsCity(rater('a', { description: 'A Stockton company.' }), 'lodi'))
check('no description, no mention', !mentionsCity(rater('a'), 'lodi'))

// ---- the tie-break ---------------------------------------------------------

same('tie-break is stable', tieBreak('burbank', 'abc'), tieBreak('burbank', 'abc'))
check('tie-break differs by city', tieBreak('burbank', 'abc') !== tieBreak('glendale', 'abc'))
check('tie-break differs by listing', tieBreak('burbank', 'abc') !== tieBreak('burbank', 'abd'))
check('tie-break is a 32-bit count', Number.isInteger(tieBreak('a', 'b')) && tieBreak('a', 'b') >= 0 && tieBreak('a', 'b') <= 0xffffffff)

// ---- raters naming the city ------------------------------------------------

same('each slug counts once', citiesNamed(rater('a', { cities_served: ['lodi', 'lodi', 'tracy'] })), 2)
same('no list, no cities', citiesNamed(rater('a', { cities_served: null })), 0)

const wide = rater('wide', { cities_served: ['burbank', 'glendale', 'pasadena', 'downey', 'lodi'] })
const narrow = rater('narrow', { cities_served: ['burbank', 'glendale'] })
const local = rater('local', { cities_served: ['burbank', 'glendale', 'pasadena'], description: 'Family firm in Burbank.' })
const paid = rater('paid', { status: 'featured', cities_served: ['burbank', 'glendale', 'pasadena', 'downey', 'lodi', 'tracy'] })

same('fewest cities named first', ids(orderCityRaters([wide, narrow], 'burbank')), 'narrow wide')
same('whatever order they arrive in', ids(orderCityRaters([narrow, wide], 'burbank')), 'narrow wide')
same('a mention of the city outranks reach', ids(orderCityRaters([wide, narrow, local], 'burbank')), 'local narrow wide')
same('but only on the city it mentions', ids(orderCityRaters([wide, narrow, local], 'glendale')), 'narrow local wide')
same('featured outranks both', ids(orderCityRaters([wide, narrow, local, paid], 'burbank')), 'paid local narrow wide')
same('nothing in, nothing out', orderCityRaters([], 'burbank'), [])
const input = [wide, narrow, local]
orderCityRaters(input, 'burbank')
same('the input is left as it was', ids(input), 'wide narrow local')

// Raters level on everything: the order is the city's own, and not the same
// everywhere. Twelve of them, so "every city happens to agree" is not luck.
const level = Array.from({ length: 12 }, (_, i) => rater(`r${i}`, { cities_served: ['burbank', 'glendale'], counties_served: ['los-angeles'] }))
const orders = new Set(CITIES.slice(0, 40).map(c => ids(orderCityRaters(level, c.slug))))
check('tied raters are ordered by city', orders.size > 30, `${orders.size} distinct orders over 40 cities`)
same('and the same way every time', ids(orderCityRaters(level, 'burbank')), ids(orderCityRaters([...level].reverse(), 'burbank')))
const firsts = new Set(CITIES.map(c => orderCityRaters(level, c.slug)[0].id))
same('every tied rater is first somewhere', firsts.size, level.length)

// ---- county-wide raters ----------------------------------------------------

const one = rater('one', { counties_served: ['los-angeles'] })
const three = rater('three', { counties_served: ['los-angeles', 'orange', 'ventura'] })
const ten = rater('ten', { counties_served: ['los-angeles', 'orange', 'ventura', 'kern', 'fresno', 'tulare', 'kings', 'inyo', 'mono', 'madera'] })
const paidWide = rater('paidwide', { status: 'featured', counties_served: ['los-angeles', 'orange', 'ventura', 'kern'] })
same('fewest counties first', ids(orderCountyWide([ten, three, one], 'burbank')), 'one three ten')
same('featured first', ids(orderCountyWide([ten, three, one, paidWide], 'burbank')), 'paidwide one three ten')
const countyOrders = new Set(CITIES.slice(0, 40).map(c => ids(orderCountyWide(level, c.slug))))
check('tied county-wide raters are ordered by city', countyOrders.size > 30, `${countyOrders.size} distinct orders`)

// ---- the cities sharing a city's raters ------------------------------------

const names = (list: { slug: string }[]) => list.map(c => c.slug).join(' ')
same('same county, named by all', names(citiesSharingRaters([wide, narrow], 'burbank')), 'glendale')
same('one rater: everything else it names in the county', names(citiesSharingRaters([wide], 'burbank')), 'downey glendale pasadena')
same('another county is left out', names(citiesSharingRaters([wide], 'lodi')), '')
same('no raters, no cities', names(citiesSharingRaters([], 'burbank')), '')
same('a city we do not list', names(citiesSharingRaters([wide], 'not-a-city')), '')
same('a slug we do not list is dropped', names(citiesSharingRaters([rater('x', { cities_served: ['burbank', 'glendale', 'nowhere-ca'] })], 'burbank')), 'glendale')
check('Lathrop is a city, in San Joaquin County', CITIES.some(c => c.slug === 'lathrop' && c.county === 'San Joaquin'))
same('Lathrop shares a rater with its neighbours', names(citiesSharingRaters([rater('c', { cities_served: ['lodi', 'manteca', 'lathrop', 'tracy', 'modesto'] })], 'lathrop')), 'lodi manteca tracy')

console.log(`\n${passed} passed, ${failures.length} failed\n`)
if (failures.length) {
  console.log('FAILURES:')
  for (const f of failures.slice(0, 60)) console.log(`  ✗ ${f}`)
  process.exit(1)
}
console.log('All green.')
