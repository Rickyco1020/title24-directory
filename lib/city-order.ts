// The order raters are drawn in on a city page, and what a city's raters have
// in common.
//
// Every city in a county used to draw the same raters in the same order: the
// database's, which is by listing id and means nothing. Two cities named by the
// same raters then differed by the city's name and little else.
//
// The order here comes from what each listing says about itself:
//
//   Raters naming the city   1. featured
//                            2. the listing's own name or description mentions
//                               the city
//                            3. fewest cities named: a rater naming two cities
//                               is more tied to each than one naming forty
//   County-wide raters       1. featured
//                            2. fewest counties covered
//
// Raters level on all of that are put in an order that is fixed for the city and
// differs between cities (tieBreak). It claims nothing about them. It is there so
// the same listing is not first among equals on every page in the county.
//
// Nothing here ranks quality. We hold no reviews, prices or response times.

import { CITIES } from './california-data'

export type OrderableRater = {
  id: string
  status?: string | null
  business_name: string
  description?: string | null
  cities_served?: string[] | null
  counties_served?: string[] | null
}

/**
 * A number fixed by the city and the listing together. Sorting tied raters by it
 * gives each city its own order among them, the same on every build.
 *
 * FNV-1a over the pair, then MurmurHash3's final mix. FNV alone barely stirs the
 * last characters, so listings whose ids differ only at the end came out in
 * nearly the same order in every city.
 */
export function tieBreak(citySlug: string, raterId: string): number {
  let hash = 0x811c9dc5
  const key = `${citySlug}:${raterId}`
  for (let i = 0; i < key.length; i++) {
    hash ^= key.charCodeAt(i)
    hash = Math.imul(hash, 0x01000193)
  }
  hash ^= hash >>> 16
  hash = Math.imul(hash, 0x85ebca6b)
  hash ^= hash >>> 13
  hash = Math.imul(hash, 0xc2b2ae35)
  hash ^= hash >>> 16
  return hash >>> 0
}

// ---- which cities a listing's own text mentions -------------------------

const tokens = (text: string): string[] => text.match(/[\p{L}\p{N}]+/gu) ?? []
const fold = (token: string): string => token.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

// City names by first word, longest first, so "Bell Gardens" is read as itself
// and not as Bell, and "South Pasadena" is never read as Pasadena.
const CITY_NAMES_BY_FIRST_WORD: Map<string, { slug: string; words: string[] }[]> = (() => {
  const byFirst = new Map<string, { slug: string; words: string[] }[]>()
  for (const city of CITIES) {
    const words = tokens(city.name).map(fold)
    if (!words.length) continue
    const list = byFirst.get(words[0])
    if (list) list.push({ slug: city.slug, words })
    else byFirst.set(words[0], [{ slug: city.slug, words }])
  }
  for (const list of byFirst.values()) list.sort((a, b) => b.words.length - a.words.length)
  return byFirst
})()

/**
 * City slugs a piece of text mentions by name.
 *
 * A name has to start with a capital, so "commerce" and "industry" in a
 * sentence are not the cities. A name followed by "County" is the county:
 * "Orange County" is not Orange.
 */
export function citiesMentioned(text: string): Set<string> {
  const raw = tokens(text)
  const folded = raw.map(fold)
  const found = new Set<string>()
  for (let i = 0; i < folded.length; ) {
    const hit = CITY_NAMES_BY_FIRST_WORD.get(folded[i])?.find(c => c.words.every((w, k) => folded[i + k] === w))
    if (!hit) {
      i++
      continue
    }
    const next = folded[i + hit.words.length]
    if (/^\p{Lu}/u.test(raw[i]) && next !== 'county' && next !== 'counties') found.add(hit.slug)
    i += hit.words.length
  }
  return found
}

/** Whether a listing's own name or description mentions the city. */
export function mentionsCity(rater: OrderableRater, citySlug: string): boolean {
  return citiesMentioned(`${rater.business_name}. ${rater.description ?? ''}`).has(citySlug)
}

/** How many cities a listing names. Each slug once. */
export function citiesNamed(rater: OrderableRater): number {
  return new Set(rater.cities_served ?? []).size
}

const featuredFirst = (rater: OrderableRater) => (rater.status === 'featured' ? 0 : 1)

function sortBy<T extends OrderableRater>(raters: readonly T[], key: (rater: T) => number[]): T[] {
  return raters
    .map(rater => ({ rater, key: key(rater) }))
    .sort((a, b) => {
      for (let i = 0; i < a.key.length; i++) if (a.key[i] !== b.key[i]) return a.key[i] - b.key[i]
      return a.rater.id < b.rater.id ? -1 : a.rater.id > b.rater.id ? 1 : 0
    })
    .map(entry => entry.rater)
}

/** The raters who name this city, in the order its page draws them. */
export function orderCityRaters<T extends OrderableRater>(raters: readonly T[], citySlug: string): T[] {
  return sortBy(raters, rater => [
    featuredFirst(rater),
    mentionsCity(rater, citySlug) ? 0 : 1,
    citiesNamed(rater),
    tieBreak(citySlug, rater.id),
  ])
}

/** The raters who cover the whole county, in the order this city's page draws them. */
export function orderCountyWide<T extends OrderableRater>(raters: readonly T[], citySlug: string): T[] {
  return sortBy(raters, rater => [
    featuredFirst(rater),
    new Set(rater.counties_served ?? []).size,
    tieBreak(citySlug, rater.id),
  ])
}

const CITY_BY_SLUG = new Map(CITIES.map(c => [c.slug, c]))

/**
 * The other cities in the same county that every one of these raters also
 * names, by name. Empty when there are no raters.
 */
export function citiesSharingRaters(
  raters: readonly OrderableRater[],
  citySlug: string,
): { slug: string; name: string }[] {
  const county = CITY_BY_SLUG.get(citySlug)?.county_slug
  if (!county || !raters.length) return []
  const [first, ...rest] = raters.map(r => new Set(r.cities_served ?? []))
  return [...first]
    .filter(slug => slug !== citySlug && rest.every(set => set.has(slug)))
    .map(slug => CITY_BY_SLUG.get(slug))
    .filter((c): c is NonNullable<typeof c> => !!c && c.county_slug === county)
    .map(c => ({ slug: c.slug, name: c.name }))
    .sort((a, b) => a.name.localeCompare(b.name))
}
