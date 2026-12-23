/**
 * Addresses listings used to have (supabase migration 010).
 *
 * When a listing's slug is changed, the database keeps the old one in
 * `slug_redirects`, pointing at the listing. This turns an old slug into the
 * listing's current one, so proxy.ts can 301 it and a badge pasted on someone
 * else's site keeps working.
 *
 * The proxy runs on every rater page request, in front of the page cache, and
 * the table is a handful of rows. So the whole table is read once and kept for
 * a minute rather than asked about one slug per request: a page view costs a
 * Map lookup, not a round trip to Supabase.
 *
 * Before migration 010 has run the table is missing, every read fails, and
 * every slug resolves to null: no redirects, nothing else changes.
 */
import type { SupabaseClient } from '@supabase/supabase-js'
import { SLUG_RE, isUuid } from '@/lib/rater-path'

/** Old slug plus the listing it belongs to. `!inner` drops rows whose listing the caller cannot see. */
const SELECT = 'old_slug, raters!inner(slug)'
const PUBLIC_STATUSES = ['approved', 'featured']
const TIMEOUT_MS = 3000

function isSlug(value: unknown): value is string {
  return typeof value === 'string' && SLUG_RE.test(value) && !isUuid(value)
}

/**
 * `{ old_slug, raters: { slug } }`, as the API returns a row, to
 * [old slug, current slug]. Null for anything that is not a usable redirect,
 * including one that points at itself.
 */
export function redirectPair(row: unknown): [string, string] | null {
  if (!row || typeof row !== 'object') return null
  const { old_slug, raters } = row as { old_slug?: unknown; raters?: unknown }
  // A to-one join arrives as an object. Typed clients describe it as an array.
  const rater: unknown = Array.isArray(raters) ? raters[0] : raters
  const slug = rater && typeof rater === 'object' ? (rater as { slug?: unknown }).slug : undefined
  if (!isSlug(old_slug) || !isSlug(slug) || old_slug === slug) return null
  return [old_slug, slug]
}

/** Rows `from`..`to` of the table in a fixed order, and how many rows there are in all. */
export type LoadPage = (from: number, to: number) => Promise<{ rows: unknown[]; total: number | null }>

/**
 * One slug, asked for directly: the current slug, null when it is not an old
 * address, undefined when there was no answer (database unreachable, table
 * missing).
 */
export type LookUp = (oldSlug: string) => Promise<string | null | undefined>

const PAGE_SIZE = 1000
/** 50,000 rows. A table that size means something else is wrong; stop reading. */
const MAX_PAGES = 50

async function loadAll(loadPage: LoadPage): Promise<Map<string, string>> {
  const all = new Map<string, string>()
  let from = 0
  for (let page = 0; page < MAX_PAGES; page++) {
    const { rows, total } = await loadPage(from, from + PAGE_SIZE - 1)
    for (const row of rows) {
      const pair = redirectPair(row)
      if (pair) all.set(pair[0], pair[1])
    }
    from += rows.length
    // Supabase caps a response at its own max-rows whatever range was asked
    // for, so a short page is not proof of the end. The total is.
    if (rows.length === 0 || total === null || from >= total) return all
  }
  throw new Error('slug_redirects: too many rows')
}

export type SlugRedirects = {
  /** The current slug for an old one, or null. Never throws. */
  resolve(slug: string): Promise<string | null>
}

export function createSlugRedirects({
  loadPage,
  lookUp,
  ttlMs = 60_000,
  retryMs = 30_000,
  now = Date.now,
}: {
  loadPage: LoadPage
  /** Checks a slug the copy says is old before anyone is redirected. */
  lookUp?: LookUp
  /** How long a copy of the table is used before it is read again. */
  ttlMs?: number
  /** How long to leave the database alone after a read fails. */
  retryMs?: number
  now?: () => number
}): SlugRedirects {
  let known = new Map<string, string>()
  let nextLoadAt = -Infinity
  let loading: Promise<void> | null = null

  // One read at a time: requests that arrive during it wait for the same one.
  function refresh(): Promise<void> {
    loading ??= loadAll(loadPage)
      .then(
        all => {
          known = all
          nextLoadAt = now() + ttlMs
        },
        // Keep the copy we have. An old address does not stop being one
        // because the database was slow to answer.
        () => {
          nextLoadAt = now() + retryMs
        },
      )
      .finally(() => {
        loading = null
      })
    return loading
  }

  return {
    async resolve(slug) {
      if (!isSlug(slug)) return null
      if (now() >= nextLoadAt) await refresh()

      const copied = known.get(slug)
      // Nearly every request ends here: a live slug is not in the table.
      if (!copied) return null
      if (!lookUp) return copied

      // The copy can be a minute old, and in that minute the listing may have
      // moved again or taken this address back. A redirect is rare and browsers
      // remember it, so it is worth one query to send it to the right place.
      // With no answer the copy stands: it was true a minute ago, and the page
      // it names is usually cached and still up when the database is not.
      const fresh = await lookUp(slug).catch(() => undefined)
      return fresh === undefined ? copied : fresh
    },
  }
}

/** Reads the table through the API. Throws on any error, so a failed read is never mistaken for an empty table. */
export function supabaseLoadPage(client: SupabaseClient): LoadPage {
  return async (from, to) => {
    const { data, error, count } = await client
      .from('slug_redirects')
      .select(SELECT, { count: 'exact' })
      .in('raters.status', PUBLIC_STATUSES)
      .order('old_slug')
      .range(from, to)
      .abortSignal(AbortSignal.timeout(TIMEOUT_MS))
    if (error) throw new Error(error.message)
    return { rows: data ?? [], total: count }
  }
}

export function supabaseLookUp(client: SupabaseClient): LookUp {
  return async oldSlug => {
    if (!isSlug(oldSlug)) return null
    const { data, error } = await client
      .from('slug_redirects')
      .select(SELECT)
      .eq('old_slug', oldSlug)
      .in('raters.status', PUBLIC_STATUSES)
      .abortSignal(AbortSignal.timeout(TIMEOUT_MS))
      .maybeSingle()
    if (error) return undefined
    return redirectPair(data)?.[1] ?? null
  }
}
