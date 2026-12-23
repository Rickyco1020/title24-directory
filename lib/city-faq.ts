// The questions and answers on a city page.
//
// Same rule as lib/city-copy.ts: every sentence is built from what the page
// already holds about the city. That is how many raters name it, the service
// types those raters are listed under, how many of them show a certification
// number, the county, and the climate zones. Nothing about fees, permit
// offices or turnaround, because we have no source for any of it, and nothing
// about energy modeling: the directory lists field services only.
//
// Plain text in the {q, a} shape components/FaqSection.tsx draws, so the visible
// block and its FAQPage schema come from the one array.

import { displayServices } from './categories'
import type { Faq } from './faqs'

/**
 * How many raters have to name a city before its page gets the block.
 *
 * The block was written for the 50 cities with the most listings. On
 * 2026-12-22 the fiftieth had three raters, and ranks 36 to 53 were tied on
 * three, so the line is the count rather than a list of slugs: a list would
 * have to drop three of eighteen equal cities, and would go stale the day a
 * listing changed. Below three the answers only repeat the intro.
 */
export const CITY_FAQ_MIN_RATERS = 3

/** What the answers need to know about the raters naming a city. */
export type FaqRaters = {
  count: number
  /** Category value -> how many of those raters are listed under it. */
  services: ReadonlyMap<string, number>
  /** Listed under more than one service type. */
  multiType: number
  /** Listed under none. */
  untyped: number
  /** Have a certification number on their listing. */
  withCertNumber: number
}

/**
 * Tally the raters naming a city. Pass every one of them: the page's rows stop
 * at its card limit, and a tally of the first fifty is not a tally of the group.
 */
export function tallyForFaq(
  rows: readonly { services: readonly string[] | null; license_number: string | null }[],
): FaqRaters {
  const services = new Map<string, number>()
  let multiType = 0
  let untyped = 0
  let withCertNumber = 0
  for (const row of rows) {
    const listed = displayServices(row.services)
    for (const service of listed) services.set(service, (services.get(service) ?? 0) + 1)
    if (listed.length > 1) multiType++
    if (listed.length === 0) untyped++
    // The listing prints the field whenever it holds anything.
    if (row.license_number?.trim()) withCertNumber++
  }
  return { count: rows.length, services, multiType, untyped, withCertNumber }
}

// Display order, and the order ties are broken in. The gloss names the
// certificate each role signs, in the words lib/categories.ts and
// lib/rater-services.ts already use. Commissioning has no certificate named
// here because the site has no vetted sentence that names one.
const TYPES: readonly { value: string; one: string; plural: string; gloss: string }[] = [
  {
    value: 'hers',
    one: 'a HERS / ECC rater',
    plural: 'HERS / ECC raters',
    gloss: 'field verification, recorded on a CF3R',
  },
  {
    value: 'acceptance_testing',
    one: 'an acceptance tester',
    plural: 'acceptance testers',
    gloss: 'functional tests on non-residential buildings, recorded on NRCA certificates',
  },
  {
    value: 'commissioning',
    one: 'a commissioning agent',
    plural: 'commissioning agents',
    gloss: 'HVAC and mechanical systems in non-residential buildings',
  },
]

/** 'a', 'a and b', 'a, b and c' */
function listOf(items: readonly string[]): string {
  if (items.length < 2) return items[0] ?? ''
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`
}

function typesAnswer(name: string, raters: FaqRaters): string | null {
  const { count, services, multiType } = raters
  // A rater with no service type, or one this file cannot describe, would be
  // counted in the total and missing from the breakdown. The answer is
  // withheld instead.
  if (raters.untyped > 0) return null
  if ([...services.keys()].some(value => !TYPES.some(t => t.value === value))) return null
  const present = TYPES.map(t => ({ ...t, n: services.get(t.value) ?? 0 }))
    .filter(t => t.n > 0)
    .sort((a, b) => b.n - a.n)
  if (!present.length) return null

  const label = (t: (typeof present)[number]) => `${t.n === 1 ? t.one : t.plural} (${t.gloss})`
  const split = (types: typeof present, also = '') =>
    listOf(types.map((t, i) => `${t.n} ${i === 0 ? `${t.n === 1 ? 'is' : 'are'} ${also}listed ` : ''}as ${label(t)}`))
  // When one type covers everybody, anyone under a second type is under both,
  // and "also" says so without a sentence about the arithmetic.
  if (present[0].n === count) {
    const all = `All ${count} raters naming ${name} are listed as ${label(present[0])}.`
    return present.length === 1 ? all : `${all} ${split(present.slice(1), 'also ')}.`
  }
  const overlap =
    multiType === 0
      ? ''
      : ` ${multiType} ${multiType === 1 ? 'is' : 'are'} listed under ${
          present.length === 2 ? 'both' : 'more than one type'
        }, so the figures add up to more than ${count}.`
  return `Of the ${count} raters naming ${name}, ${split(present)}.${overlap}`
}

/**
 * Null when no listing shows a number. There is nothing to report then, and the
 * listings themselves stay silent in that case: the field is only drawn when a
 * number is stored.
 */
function certificationAnswer(name: string, { count, withCertNumber }: FaqRaters): string | null {
  if (withCertNumber === 0) return null
  const share = withCertNumber === count ? `all ${count}` : `${withCertNumber} of the ${count}`
  // The second sentence is the Terms page's own statement about these numbers.
  return `This directory shows a certification number on ${share} listings naming ${name}. It is the number the business gave or published, and the directory has not checked it.`
}

function zoneAnswer(name: string, zones: readonly string[]): string {
  // The Energy Commission draws the zones along ZIP code boundaries
  // (lib/climate-zones.ts), which is why one city can sit in several.
  return zones.length === 1
    ? `${name} is in California climate zone ${zones[0]}. The Energy Commission sets the zone by ZIP code, and some of what a rater has to verify depends on it.`
    : `${name} is split between California climate zones ${listOf(zones)}. The Energy Commission sets the zone by ZIP code, so check the project address. Some of what a rater has to verify depends on the zone.`
}

/**
 * The block for one city, or nothing.
 *
 * Nothing when fewer than CITY_FAQ_MIN_RATERS raters name the city, when a
 * listing among them has no service type this file can describe, or when the
 * zones in hand are the county's rather than the city's own. A block missing
 * the count, the service types or the zone would be padding, so it is those
 * three or none. The certification answer joins them only where at least one
 * listing shows a number.
 */
export function cityFaqs({
  name,
  county,
  raters,
  countyWide,
  zones,
  zonesAreCountys,
}: {
  name: string
  county: string
  raters: FaqRaters
  /** Whether anyone covers the whole county without naming the city. A yes or no: the number is the county's. */
  countyWide: boolean
  zones: readonly string[]
  /** True when `zones` is the whole set of a county with several, not the city's own. */
  zonesAreCountys: boolean
}): Faq[] {
  if (raters.count < CITY_FAQ_MIN_RATERS) return []
  if (!zones.length || zonesAreCountys) return []
  const types = typesAnswer(name, raters)
  if (!types) return []

  const elsewhere = countyWide
    ? ` Any rater who covers all of ${county} County without naming ${name} is listed separately on this page, under "Also serving ${county} County".`
    : ''
  const certs = certificationAnswer(name, raters)
  return [
    {
      q: `How many Title 24 raters serve ${name}?`,
      a: `This directory lists ${raters.count} raters who name ${name} in their service area.${elsewhere} The figure counts this directory's listings, not every rater who works in ${name}.`,
    },
    { q: `What do the raters serving ${name} do?`, a: types },
    ...(certs ? [{ q: `Do the listings for ${name} show certification numbers?`, a: certs }] : []),
    { q: `Which climate zone is ${name} in?`, a: zoneAnswer(name, zones) },
  ]
}
