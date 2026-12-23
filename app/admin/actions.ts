'use server'
import { createServiceClient } from '@/lib/supabase'
import { CITIES } from '@/lib/california-data'
import { revalidatePath } from 'next/cache'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { createHash, timingSafeEqual } from 'crypto'
import { raterPath } from '@/lib/rater-path'

// No fallback password. The admin panel lists every submitter's name, email and
// phone number, so a well-known default is the same as no password at all — if
// ADMIN_PASSWORD is missing, login is disabled rather than left wide open.
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD ?? ''
const COOKIE_NAME = 'admin_auth'
// Cookie value is derived from the password — changing the password invalidates all existing sessions
const COOKIE_VALUE = 'auth_' + createHash('sha256').update(ADMIN_PASSWORD).digest('hex').slice(0, 24)

function matchesPassword(candidate: string): boolean {
  if (!ADMIN_PASSWORD) return false
  const a = Buffer.from(createHash('sha256').update(candidate).digest())
  const b = Buffer.from(createHash('sha256').update(ADMIN_PASSWORD).digest())
  return timingSafeEqual(a, b)
}

export async function adminLogin(prevState: { error: string }, formData: FormData): Promise<{ error: string }> {
  if (!ADMIN_PASSWORD) {
    console.error('ADMIN_PASSWORD is not set — admin login is disabled.')
    return { error: 'Admin login is not configured. Set ADMIN_PASSWORD and redeploy.' }
  }

  const password = (formData.get('password') as string) ?? ''
  if (matchesPassword(password)) {
    const cookieStore = await cookies()
    cookieStore.set(COOKIE_NAME, COOKIE_VALUE, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      maxAge: 60 * 60 * 8, // 8 hours
      path: '/',
    })
    redirect('/admin')
  }
  return { error: 'Incorrect password. Please try again.' }
}

export async function isAuthenticated(): Promise<boolean> {
  if (!ADMIN_PASSWORD) return false
  const cookieStore = await cookies()
  return cookieStore.get(COOKIE_NAME)?.value === COOKIE_VALUE
}

export async function adminLogout() {
  const cookieStore = await cookies()
  cookieStore.delete(COOKIE_NAME)
  redirect('/admin/login')
}

export async function updateRaterStatus(id: string, status: 'approved' | 'featured' | 'rejected') {
  // The page checks this too, but the action is exported from a 'use server'
  // module: one stray client import away from being callable by anyone.
  if (!(await isAuthenticated())) throw new Error('Not authorised')

  const supabase = createServiceClient()
  // Read before the write: a rejected row is gone afterwards. '*' because naming
  // `slug` fails the whole query before migration 007.
  const { data: before } = await supabase.from('raters').select('*').eq('id', id).maybeSingle()

  if (status === 'rejected') {
    await supabase.from('raters').delete().eq('id', id)
  } else {
    await supabase.from('raters').update({ status }).eq('id', id)
  }

  // Get Listed tells submitters their page address while they wait. Anyone who
  // opens it early gets a 404, and that 404 is cached for a day like any other
  // render, so without this an approved page could stay missing.
  if (before) revalidatePath(raterPath(before))
  // The badge picker there lists live listings only.
  revalidatePath('/get-listed')
  // A city page is indexable only while a published rater names the city, so
  // this can flip it. The pages refresh daily and the sitemap hourly; refreshing
  // both together keeps the sitemap from listing a page that still says noindex.
  // Rejecting a listing that was never public changes neither.
  if (!before || (status === 'rejected' && before.status === 'pending')) return
  const named = new Set<string>((before.cities_served as string[] | null) ?? [])
  for (const city of CITIES) if (named.has(city.slug)) revalidatePath(`/directory/${city.slug}`)
  revalidatePath('/sitemap.xml')
}
