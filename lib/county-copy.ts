// What a county page says that differs from county to county.
//
// Everything here is built from what the directory holds: the listings that
// cover the county, the service types on those listings, the cities listings
// name, and the CEC climate zones. Nothing about population, permit offices,
// fees or typical costs, because no listing records any of it.
//
// A county with a single listing gets one true sentence and nothing more. One
// listing cannot be broken down, and a block of zone text under it would be
// the same block on every other one-listing county.

import { CITIES } from './california-data'
import { CATEGORIES, displayServices } from './categories'
import { AC_CHARGE_ZONES, chargeCheck } from './city-copy'
import { CITY_ZONES, zonesForCounty } from './climate-zones'

/** What a county page knows about the raters covering it. */
export type CountyRaters = {
  count: number
  /** Category value -> how many of those raters are listed under it. */
  services: ReadonlyMap<string, number>
  /** How many are listed under more than one category. */
  multi: number
}

/** A city in the county that at least one listing names. */
export type NamedCity = { slug: string; name: string; count: number }

/**
 * Below this a county page keeps its lead sentence and adds nothing: no
 * service-type table and no zone section.
 */
export const ENRICH_MIN_RATERS = 2

export function countyIsEnrichable(raters: CountyRaters | null): raters is CountyRaters {
  return (raters?.count ?? 0) >= ENRICH_MIN_RATERS
}

/** Tally a county's roster by service type, retired aliases collapsed. */
export function tallyCounty(rows: readonly { services: string[] | null }[]): CountyRaters {
  const services = new Map<string, number>()
  let multi = 0
  for (const row of rows) {
    const listed = displayServices(row.services)
    if (listed.length > 1) multi++
    for (const service of listed) services.set(service, (services.get(service) ?? 0) + 1)
  }
  return { count: rows.length, services, multi }
}

// One entry per category in lib/categories.ts; the test fails if one is
// missing. A value not listed here is left out of the prose rather than printed
// as a raw database slug.
const KINDS: readonly { value: string; a: string; one: string; many: string; short: string }[] = [
  { value: 'hers', a: 'a', one: 'HERS / ECC rater', many: 'HERS / ECC raters', short: 'HERS/ECC' },
  { value: 'acceptance_testing', a: 'an', one: 'acceptance tester', many: 'acceptance testers', short: 'acceptance testing' },
  { value: 'commissioning', a: 'a', one: 'commissioning agent', many: 'commissioning agents', short: 'commissioning' },
]

/** 'a', 'a and b', 'a, b and c' */
function listOf(items: readonly string[]): string {
  if (items.length < 2) return items[0] ?? ''
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`
}

/** Categories at least one of these raters is listed under, most common first. */
function ranked(services: ReadonlyMap<string, number>) {
  return KINDS.map(k => ({ ...k, n: services.get(k.value) ?? 0 }))
    .filter(k => k.n > 0)
    .sort((x, y) => y.n - x.n)
}

/** The service-type table: every category, in the directory's own order. */
export function serviceRows(raters: CountyRaters): { value: string; label: string; code: string; n: number }[] {
  return CATEGORIES.map(c => ({ value: c.value, label: c.label, code: c.code, n: raters.services.get(c.value) ?? 0 }))
}

/**
 * The county's cities that a listing names, most named first.
 *
 * `citySpecific` is the same tally the city pages print, so the number beside a
 * city here is the number on the page it links to. It counts every rater naming
 * the city, including one who has not ticked the county.
 */
export function namedCities(
  countySlug: string,
  citySpecific: ReadonlyMap<string, { count: number }> | null | undefined,
): NamedCity[] {
  if (!citySpecific) return []
  return CITIES.filter(c => c.county_slug === countySlug)
    .map(c => ({ slug: c.slug, name: c.name, count: citySpecific.get(c.slug)?.count ?? 0 }))
    .filter(c => c.count > 0)
    .sort((x, y) => y.count - x.count || x.name.localeCompare(y.name))
}

/**
 * The cities that can be called the most named: up to three, and never a cut
 * through a tie. Four cities on 4, 2, 1 and 1 lead with the first two, since a
 * third would be whichever of the tied pair sorts first. Empty when the tie
 * starts at the top and runs past three.
 */
export function leadingCities(named: readonly NamedCity[]): NamedCity[] {
  let k = Math.min(3, named.length)
  while (k > 0 && k < named.length && named[k].count === named[k - 1].count) k--
  return named.slice(0, k)
}

export type CountyIntro = {
  /** How many raters cover the county and what they are listed as. */
  roster: string
  /** The cities listings name. Null when none is named, or the county has one city. */
  cities: string | null
}

function rosterSentence(name: string, raters: CountyRaters): string {
  const { count, multi } = raters
  const kinds = ranked(raters.services)
  if (count === 1) {
    const lead = `1 rater in this directory covers ${name} County`
    return kinds.length ? `${lead}, listed as ${listOf(kinds.map(k => `${k.a} ${k.one}`))}.` : `${lead}.`
  }
  const lead = `${count} raters in this directory cover ${name} County`
  if (!kinds.length) return `${lead}.`
  // One category, and everyone is in it.
  if (kinds.length === 1 && kinds[0].n === count) {
    return `${lead}, ${count === 2 ? 'both' : 'all'} listed as ${kinds[0].many}.`
  }
  const breakdown = listOf(kinds.map(k => `${k.n} ${k.n === 1 ? k.one : k.many}`))
  // The categories overlap, so the numbers can add up to more than the total.
  // Saying how many raters are counted twice is what makes that add up.
  const overlap =
    multi === 0
      ? ''
      : multi === count
        ? `, with ${count === 2 ? 'both' : `all ${count}`} listed under more than one`
        : `, with ${multi} listed under more than one`
  return `${lead}: ${breakdown}${overlap}.`
}

function citiesSentence(name: string, named: readonly NamedCity[], citiesListed: number): string | null {
  // A county with one city has nothing to rank.
  if (!named.length || citiesListed < 2) return null
  if (named.length === 1) {
    return `${named[0].name} is the only ${name} County city that a listing names.`
  }
  const leaders = leadingCities(named)
  if (!leaders.length) return `Listings name ${named.length} of its cities.`
  const names = listOf(leaders.map(c => c.name))
  // Every named city made the list, so none of them is named "most".
  if (leaders.length === named.length) return `Listings name ${names} in their service areas.`
  return leaders.length === 1
    ? `${names} is the city named most often in listings.`
    : `${names} are the cities named most often in listings.`
}

/** The sentences under the heading. The page appends the linked climate zones. */
export function countyIntro({
  name,
  raters,
  named,
  citiesListed,
}: {
  name: string
  raters: CountyRaters
  named: readonly NamedCity[]
  /** How many of the county's cities the directory has a page for. */
  citiesListed: number
}): CountyIntro {
  return {
    roster: rosterSentence(name, raters),
    cities: citiesSentence(name, named, citiesListed),
  }
}

// Same 60-character ceiling as the city pages, minus the 21 characters the
// layout appends. San Bernardino and San Luis Obispo are the two counties long
// enough to cross it, so they drop the ", CA" rather than have Google cut the
// county name or the site name off the end.
export const TITLE_BUDGET = 60 - ' | Title 24 Directory'.length

/**
 * The page title. It says "HERS Raters" unless the roster is known and has no
 * HERS / ECC rater on it, which is the same rule the city titles follow: three
 * counties are covered by one acceptance tester and nobody else.
 */
export function countyTitle(name: string, raters: CountyRaters | null): string {
  const noHers = raters !== null && raters.count > 0 && !raters.services.get('hers')
  const kind = noHers ? 'Title 24 Raters' : 'HERS Raters'
  // The state goes first when it runs long, then the "in". The colon form is
  // only reached by the two longest names with no HERS rater on the roster.
  const candidates = [`${kind} in ${name} County, CA`, `${kind} in ${name} County`, `${kind}: ${name} County`]
  return candidates.find(t => t.length <= TITLE_BUDGET) ?? candidates[candidates.length - 1]
}

const DESCRIPTION_BUDGET = 155

/**
 * The meta description. `raters` is null when the roster could not be read or
 * is empty, in which case it claims no number at all.
 */
export function countyDescription({
  name,
  raters,
  zones,
}: {
  name: string
  raters: CountyRaters | null
  zones: readonly string[]
}): string {
  if (!raters || raters.count === 0) {
    return `Find HERS and ECC raters, commissioning agents and Title 24 acceptance testers in ${name} County, California.`
  }
  const { count } = raters
  const kinds = ranked(raters.services)
  const lead = `${count} Title 24 ${count === 1 ? 'rater covers' : 'raters cover'} ${name} County, CA`
  const withKinds = !kinds.length
    ? `${lead}.`
    : count === 1
      ? `${lead}, listed as ${listOf(kinds.map(k => `${k.a} ${k.one}`))}.`
      : `${lead}. By service type: ${listOf(kinds.map(k => `${k.n} ${k.short}`))}.`
  const zoneText = `Climate ${zones.length === 1 ? 'zone' : 'zones'} ${listOf(zones)}.`
  // Zones go first when it runs long, then the service types.
  const candidates = [...(zones.length ? [`${withKinds} ${zoneText}`] : []), withKinds]
  return candidates.find(d => d.length <= DESCRIPTION_BUDGET) ?? `${lead}.`
}

export type CountyZoneMap = {
  /** One entry per zone the county touches, in zone order. */
  groups: { zone: string; cities: string[] }[]
  /** Cities whose ZIP codes are not in the CEC list, so no zone is claimed. */
  unmapped: string[]
  /** True when a city appears under more than one zone. */
  split: boolean
}

/**
 * Which of a county's cities sit in which of its climate zones. Null for a
 * county with one zone or none: with one there is nothing to sort, and the
 * page already says which zone it is.
 */
export function countyZoneMap(countySlug: string): CountyZoneMap | null {
  const zones = zonesForCounty(countySlug)
  if (zones.length < 2) return null
  const groups = zones.map(zone => ({ zone, cities: [] as string[] }))
  const unmapped: string[] = []
  let split = false
  for (const city of CITIES) {
    if (city.county_slug !== countySlug) continue
    const own = (CITY_ZONES[city.slug] ?? []).filter(zone => zones.includes(zone))
    if (!own.length) {
      unmapped.push(city.name)
      continue
    }
    if (own.length > 1) split = true
    for (const group of groups) if (own.includes(group.zone)) group.cities.push(city.name)
  }
  return { groups, unmapped, split }
}

/**
 * What the county's zones change about a rater's visit. Null when the county
 * has no zone on file.
 *
 * The rule and its wording are the city pages' own (chargeCheck), asked about
 * the county's whole zone set, so the two cannot drift apart. Where the zones
 * split on the rule that text already names the county. Where they do not, it
 * is written for any place in those zones, so a sentence saying how the county
 * sits in them leads it. Whether they split is read from the same zone list
 * chargeCheck uses.
 */
export function countyZoneNote(name: string, zones: readonly string[]): string | null {
  const rule = chargeCheck({ name: `${name} County`, county: name, zones, zonesAreCountys: true })
  if (!rule) return null
  const checked = zones.filter(zone => AC_CHARGE_ZONES.has(zone)).length
  if (checked > 0 && checked < zones.length) return rule
  const lead =
    zones.length === 1
      ? `${name} County is in one climate zone, ${zones[0]}, so the same rule applies across the county.`
      : `${name} County spans climate zones ${listOf(zones)}, and the refrigerant charge rule is the same in ${zones.length === 2 ? 'both' : 'all of them'}.`
  return `${lead} ${rule}`
}
