import { NextResponse, type NextRequest } from 'next/server'
import { supabase } from '@/lib/supabase'
import { isUuid, raterPath } from '@/lib/rater-path'

/**
 * Old listing URLs were /directory/rater/<uuid>. Send each to its slug URL.
 *
 * This lives in a proxy rather than the page because permanentRedirect() emits
 * a 308; these have to be 301s. The slug is always read from the row, never
 * worked out from the name. Anything short of a definite answer (no such
 * listing, no slug yet, database unreachable) falls through to the page, which
 * still resolves a UUID itself.
 */
export async function proxy(request: NextRequest) {
  const id = request.nextUrl.pathname.split('/')[3] ?? ''
  if (!isUuid(id)) return NextResponse.next()

  try {
    const { data } = await supabase
      .from('raters')
      .select('id, slug')
      .eq('id', id)
      .in('status', ['approved', 'featured'])
      .abortSignal(AbortSignal.timeout(3000))
      .maybeSingle()
    if (!data?.slug) return NextResponse.next()

    // Same host, same query string, one hop.
    const url = request.nextUrl.clone()
    url.pathname = raterPath(data)
    const response = NextResponse.redirect(url, 301)
    // Browsers keep a bare 301 indefinitely. An hour's limit means a slug
    // edited by hand later is picked up instead of pinned to the old address.
    response.headers.set('Cache-Control', 'public, max-age=3600')
    return response
  } catch {
    return NextResponse.next()
  }
}

export const config = {
  matcher: '/directory/rater/:id([0-9a-fA-F-]{36})',
}
