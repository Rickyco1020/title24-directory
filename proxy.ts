import { NextResponse, type NextRequest } from 'next/server'
import { supabase } from '@/lib/supabase'
import { isUuid, raterPath } from '@/lib/rater-path'
import { createSlugRedirects, supabaseLoadPage, supabaseLookUp } from '@/lib/slug-redirects'

// Slugs listings used to have (migration 010). Held in memory and re-read once
// a minute: this proxy now runs on every rater page, and almost none of those
// requests is for an old address.
const formerSlugs = createSlugRedirects({
  loadPage: supabaseLoadPage(supabase),
  lookUp: supabaseLookUp(supabase),
})

/** The slug of the live listing with this id, or null. */
async function slugForId(id: string): Promise<string | null> {
  const { data } = await supabase
    .from('raters')
    .select('id, slug')
    .eq('id', id)
    .in('status', ['approved', 'featured'])
    .abortSignal(AbortSignal.timeout(3000))
    .maybeSingle()
  return data?.slug || null
}

/**
 * Sends a listing's old addresses to its current one:
 *
 *   /directory/rater/<uuid>      how every listing was addressed before slugs
 *   /directory/rater/<old slug>  a slug the listing has since been moved off
 *
 * This lives in a proxy rather than the page because permanentRedirect() emits
 * a 308; these have to be 301s. The slug is always read from the database,
 * never worked out from the name. Anything short of a definite answer (no such
 * listing, no slug yet, database unreachable) falls through to the page, which
 * still resolves a UUID itself.
 */
export async function proxy(request: NextRequest) {
  // Exactly /directory/rater/<segment>. The matcher already says so; this is
  // here because a redirect built from a longer path would drop the rest of it.
  const [, section, kind, segment = '', ...rest] = request.nextUrl.pathname.split('/')
  if (section !== 'directory' || kind !== 'rater' || !segment || rest.some(Boolean)) return NextResponse.next()

  try {
    const slug = isUuid(segment) ? await slugForId(segment) : await formerSlugs.resolve(segment)
    if (!slug || slug === segment) return NextResponse.next()

    // Same host, same query string, one hop.
    const url = request.nextUrl.clone()
    url.pathname = raterPath({ id: slug, slug })
    const response = NextResponse.redirect(url, 301)
    // Browsers keep a bare 301 indefinitely. An hour's limit means a slug
    // edited again later is picked up instead of pinned to the old address.
    response.headers.set('Cache-Control', 'public, max-age=3600')
    return response
  } catch {
    return NextResponse.next()
  }
}

export const config = {
  // One segment after /rater/: the listing page itself, not its social image.
  matcher: '/directory/rater/:segment',
}
