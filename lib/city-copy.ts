// The sentences on a city page that differ from city to city.
//
// Everything here is built from things we hold: the climate zones, the county,
// which raters name the city in their service area, what those raters offer, and
// which other cities they name. The one code rule, in chargeCheck, follows from
// the zones. Nothing about permit offices, fees or typical costs, because we have
// no source for any of it.
//
// The only count that may describe a city is the city-specific one. County-wide
// coverage is real, but it is the same number for every city in the county.

/** What a city page knows about the raters naming it. */
export type CityRaters = {
  count: number
  /** Category value -> how many of those raters offer it. */
  services: ReadonlyMap<string, number>
}

// Display order, and the order ties are broken in. A value missing from this
// list is not described rather than printed as a raw database slug.
const SERVICE_WORDS: readonly { value: string; full: string; short: string }[] = [
  { value: 'hers', full: 'HERS / ECC field verification', short: 'HERS/ECC verification' },
  { value: 'acceptance_testing', full: 'acceptance testing', short: 'acceptance testing' },
  { value: 'commissioning', full: 'commissioning', short: 'commissioning' },
]

/** 'a', 'a and b', 'a, b and c' */
function listOf(items: readonly string[]): string {
  if (items.length < 2) return items[0] ?? ''
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`
}

/** Services offered by at least one of these raters, most common first. */
function rankedServices(services: ReadonlyMap<string, number>) {
  return SERVICE_WORDS.map(s => ({ ...s, n: services.get(s.value) ?? 0 }))
    .filter(s => s.n > 0)
    .sort((a, b) => b.n - a.n)
}

// Google truncates a <title> around 60 characters, and the layout appends
// " | Title 24 Directory" — 21 of them. Whatever is left is the city's.
export const TITLE_BUDGET = 60 - ' | Title 24 Directory'.length

/**
 * The page title, led by the city-specific count.
 *
 * Not every rater naming a city does HERS work: Fresno's are all acceptance
 * testers. So "N HERS Raters" is only written when all N are. When the full
 * form runs past the budget the ", CA" goes first, then the count; the city
 * name and the brand are never what gets cut.
 */
export function cityTitle(name: string, count: number, hersCount: number): string {
  const noun = count === 1 ? 'Rater' : 'Raters'
  const kinds =
    count === 0
      ? []
      : hersCount === count
        ? ['HERS']
        : hersCount > 0
          ? ['HERS/Title 24', 'Title 24']
          : ['Title 24']
  const candidates = kinds.flatMap(kind => [
    `${count} ${kind} ${noun} in ${name}, CA`,
    `${count} ${kind} ${noun} in ${name}`,
  ])
  candidates.push(`HERS Raters in ${name}, CA`)
  return candidates.find(t => t.length <= TITLE_BUDGET) ?? `HERS Raters in ${name}`
}

const DESCRIPTION_BUDGET = 155

/**
 * The meta description. `raters` is null when the counts could not be read, in
 * which case it claims no number at all.
 */
export function cityDescription({
  name,
  county,
  zones,
  zonesAreCountys,
  raters,
  countyWide,
}: {
  name: string
  county: string
  zones: readonly string[]
  /** True when `zones` is the whole set of a county with several, not the city's own. */
  zonesAreCountys: boolean
  raters: CityRaters | null
  /** Whether anyone covers the whole county. A yes or no: the number is the county's, not this city's. */
  countyWide: boolean
}): string {
  if (!raters) {
    return `Find HERS and ECC raters, commissioning agents and Title 24 acceptance testers in ${name}, California.`
  }
  if (raters.count === 0) {
    return countyWide
      ? `No rater names ${name}, California in its service area yet. See the raters who cover all of ${county} County.`
      : `No rater is listed for ${name}, California yet. Raters who work in ${county} County can get listed free.`
  }

  const one = raters.count === 1
  const lead = `${raters.count} Title 24 ${one ? 'rater names' : 'raters name'} ${name}, CA in ${one ? 'its' : 'their'} service area`
  const offered = listOf(rankedServices(raters.services).map(s => s.short))
  const withServices = offered ? `${lead}. Services: ${offered}.` : `${lead}.`
  const place = `${county} County`
  const zoneText = `climate ${zones.length === 1 ? 'zone' : 'zones'} ${listOf(zones)}`
  // Zones go first when it runs long, then the county, then the services.
  const candidates = [
    ...(zones.length ? [`${withServices} ${place}${zonesAreCountys ? ' spans' : ','} ${zoneText}.`] : []),
    `${withServices} ${place}.`,
    withServices,
  ]
  return candidates.find(d => d.length <= DESCRIPTION_BUDGET) ?? `${lead}.`
}

function servicesSentence({ count, services }: CityRaters): string | null {
  const ranked = rankedServices(services)
  if (!ranked.length) return null
  if (ranked.every(s => s.n === count)) {
    const who = count === 1 ? 'It offers' : count === 2 ? 'Both offer' : `All ${count} offer`
    return `${who} ${listOf(ranked.map(s => s.full))}.`
  }
  // Most common first. The counts carry the ranking, so a service one rater in
  // two offers is not called "common".
  return `They offer ${listOf(ranked.map(s => `${s.full} (${s.n} of ${count})`))}.`
}

/** One rater naming the city, as the intro needs it. */
export type NamedRater = {
  name: string
  /** How many cities the listing names in all, this one included. */
  cities: number
}

// Past this many the names are the cards underneath, not a sentence.
const NAMED_LIMIT = 4

/** Ends a sentence without doubling the full stop after "Inc." */
const stop = (sentence: string) => (sentence.endsWith('.') ? sentence : `${sentence}.`)

/**
 * How tied to this city its raters are, from how many cities each one names.
 * It is the same number that puts them in order on the page (lib/city-order.ts).
 */
function focusSentence(name: string, named: readonly NamedRater[]): string | null {
  if (!named.length) return null
  if (named.length === 1) {
    const { cities } = named[0]
    return cities <= 1 ? `${name} is the only city it names.` : `${name} is one of ${cities} cities it names.`
  }
  const alone = named.filter(r => r.cities <= 1).length
  if (named.length > NAMED_LIMIT) {
    if (alone === 0) return null
    if (alone === named.length) return 'None of them names another city.'
    return `${alone} of them ${alone === 1 ? 'names' : 'name'} no other city.`
  }
  if (alone === named.length) return `${named.length === 2 ? 'Neither' : 'None of them'} names another city.`
  if (named.every(r => r.cities === named[0].cities)) return `Each names ${named[0].cities} cities in all.`
  return stop(
    listOf(named.map(r => `${r.name} names ${r.cities <= 1 ? `only ${name}` : `${r.cities} cities`}`)),
  )
}

export type CityIntro = {
  /** How many raters name this city and, for a handful, who they are. */
  count: string
  /** What they offer. Null when there are none, or nothing is recorded. */
  services: string | null
  /** How many cities each of them names. Null when the raters were not passed in. */
  focus: string | null
  /** 'X is in Y County', unpunctuated: the page appends the linked zones. */
  location: string
  /** Where to look instead. Only when nobody names the city but the county is covered. */
  pointer: string | null
}

/** The sentences under the heading. */
export function cityIntro({
  name,
  county,
  raters,
  countyWide,
  named,
}: {
  name: string
  county: string
  raters: CityRaters
  countyWide: boolean
  /**
   * The raters naming the city, in the order the page draws them. Leave it out
   * unless it is all of them: a sentence about some would read as about all.
   */
  named?: readonly NamedRater[]
}): CityIntro {
  const { count } = raters
  const everyone = named && named.length === count && count > 0 ? named : null
  const who = everyone && count <= NAMED_LIMIT ? `: ${listOf(everyone.map(r => r.name))}` : ''
  return {
    count:
      count === 0
        ? `No rater in this directory names ${name} in its service area yet.`
        : count === 1
          ? stop(`1 rater in this directory names ${name} in its service area${who}`)
          : stop(`${count} raters in this directory name ${name} in their service area${who}`),
    services: count === 0 ? null : servicesSentence(raters),
    focus: everyone ? focusSentence(name, everyone) : null,
    // 'Los Angeles is in Los Angeles County' says nothing twice.
    location: `${name === county ? 'The city' : name} is in ${county} County`,
    pointer: count === 0 && countyWide ? 'Raters who cover the whole county are listed below.' : null,
  }
}

// A rater naming forty cities shares most of them with every city it names.
const SHARED_LIMIT = 6

export type SharedCities = {
  /** 'It also names', 'Both also name', 'All 3 also name' */
  lead: string
  /** The cities to print, and link. */
  cities: readonly { slug: string; name: string }[]
  /** How many more there are than are printed. */
  more: number
  /** ' in X County.' */
  tail: string
}

/**
 * The other cities in the county that all of this city's raters also name.
 * Null when there are none. The page draws it as one sentence, with the cities
 * linked.
 */
export function sharedCities({
  county,
  count,
  shared,
}: {
  county: string
  /** How many raters name this city. */
  count: number
  /** Every city they all also name, in the same county. See citiesSharingRaters. */
  shared: readonly { slug: string; name: string }[]
}): SharedCities | null {
  if (count === 0 || !shared.length) return null
  return {
    lead: count === 1 ? 'It also names' : count === 2 ? 'Both also name' : `All ${count} also name`,
    cities: shared.slice(0, SHARED_LIMIT),
    more: Math.max(shared.length - SHARED_LIMIT, 0),
    tail: ` in ${county} County.`,
  }
}

// Where the 2025 prescriptive rules for homes have a rater verify refrigerant
// charge on air conditioners. Heat pumps need it in every zone. Section 150.1(c)7A
// and 150.2(b)1; the 2025 Single-Family Compliance Manual states both lists.
export const AC_CHARGE_ZONES: ReadonlySet<string> = new Set(['2', '8', '9', '10', '11', '12', '13', '14', '15'])

/**
 * Whether replacing an air conditioner here brings a rater out. It is the one
 * common job whose answer changes with the climate zone, so it is the one worth
 * a paragraph on a city page. Null when the zone is unknown.
 */
export function chargeCheck({
  name,
  county,
  zones,
  zonesAreCountys,
}: {
  name: string
  county: string
  zones: readonly string[]
  /** True when `zones` is the whole set of a county with several, not the city's own. */
  zonesAreCountys: boolean
}): string | null {
  if (!zones.length) return null
  const zoneText = (list: readonly string[]) => `${list.length === 1 ? 'zone' : 'zones'} ${listOf(list)}`
  const covered = zones.filter(z => AC_CHARGE_ZONES.has(z))
  const exempt = zones.filter(z => !AC_CHARGE_ZONES.has(z))
  const rules = "the 2025 code's prescriptive rules for homes"

  if (covered.length && exempt.length) {
    const place = zonesAreCountys ? `${county} County` : name
    return (
      `${place} is split between climate ${zoneText(zones)}, and the line matters if you are replacing an air conditioner. ` +
      `Under ${rules}, a rater has to verify the refrigerant charge in ${zoneText(covered)} but not in ${zoneText(exempt)}. ` +
      `Heat pumps need that check in every zone, unless they are packaged units charged at the factory. Look up the project address before you book.`
    )
  }
  const where = `climate ${zoneText(zones)}`
  return covered.length
    ? `Under ${rules}, a new or altered air conditioner in ${where} needs its refrigerant charge verified by a rater, and so does a heat pump. Packaged units charged at the factory are exempt. On much of the coast the check covers heat pumps only.`
    : `Under ${rules}, a new or altered heat pump in ${where} needs its refrigerant charge verified by a rater. An air conditioner does not, though it would in most inland zones. Packaged units charged at the factory are exempt.`
}
