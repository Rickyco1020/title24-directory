/**
 * Free-text "cities served" -> stored city slugs. Shared by the public Get
 * Listed action and the admin edit action so both store the same shape.
 */
import { resolvePlace } from '@/lib/place-match'
import { CITIES, slugify } from '@/lib/california-data'

// The cities box is free text but the search matches cities_served against
// slugs ('irvine'). Without normalising here, a rater who types "Irvine" or
// "Irvine, CA" is invisible to city search while one who types "irvine" is
// found — so everything gets resolved to a slug on the way in.
//
// Unrecognised entries are kept, slugified, rather than dropped: plenty of
// small California cities are legitimate even when they are not in our list,
// and silently discarding a rater's service area would be worse than storing
// it in a consistent shape. County names are skipped — counties have their own
// checkboxes and would otherwise land in the wrong column.
//
// Except that 25 counties share their name with a city. The search reads "San
// Diego" as the county, but typed into the cities box it means the city, and
// skipping it left that rater off /directory/san-diego. "San Diego County" is
// still skipped.
const CITY_SLUGS = new Set(CITIES.map(c => c.slug))

// What is left over when someone writes 'Irvine, CA' and the list is split on
// commas. On its own it names no place; without this check the state name was
// stored as a city slug — a live test submission produced ["irvine","ca",...].
const STATE_TAILS = new Set(['ca', 'cal', 'calif', 'california', 'usa', 'us', 'united states'])

export function parseCitiesServed(raw?: string): string[] {
  if (!raw) return []
  const out: string[] = []
  // Commas, semicolons and newlines are all things people separate lists with.
  for (const part of raw.split(/[,;\n]/)) {
    const trimmed = part.trim()
    if (!trimmed || STATE_TAILS.has(trimmed.toLowerCase())) continue
    const typed = slugify(trimmed)
    const resolved = resolvePlace(trimmed)
    if (resolved?.kind === 'county' && !CITY_SLUGS.has(typed)) continue
    const slug = resolved?.kind === 'city' ? resolved.citySlug : typed
    if (slug && !out.includes(slug)) out.push(slug)
  }
  return out.slice(0, 60)
}
