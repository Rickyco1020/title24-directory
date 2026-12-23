import { cache } from 'react'
import { supabase } from '@/lib/supabase'
import { tallyCounty, type CountyRaters } from '@/lib/county-copy'

/**
 * Everyone covering one county, tallied by service type.
 *
 * The filter is the county page's own card query without its cap, so the tally
 * describes the whole roster while the cards stop at PLACE_CARD_LIMIT. It reads
 * one column. Wrapped in React `cache` so `generateMetadata` and the page body
 * share a single request.
 *
 * Null on failure, so the page can say less instead of printing a breakdown of
 * nothing. PostgREST stops at 1,000 rows; a county past that would come back
 * short, which is why the page only trusts this when its size matches the
 * county's listing count.
 */
export const countyRoster = cache(async (countySlug: string): Promise<CountyRaters | null> => {
  const { data, error } = await supabase
    .from('raters')
    .select('services')
    .in('status', ['approved', 'featured'])
    .contains('counties_served', [countySlug])
  if (error || !data) return null
  return tallyCounty(data as { services: string[] | null }[])
})
