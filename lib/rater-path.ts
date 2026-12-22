/**
 * Where a listing's public page lives, in one place.
 *
 * The slug is stored on the row (supabase migration 007), never derived here:
 * it must not move when a business is renamed. Until that migration has run the
 * column is absent, and the id keeps every link working.
 */
export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** Lowercase words joined by single hyphens. */
export const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

export function isUuid(value: string): boolean {
  return UUID_RE.test(value)
}

export function raterPath(rater: { id: string; slug?: string | null }): string {
  return `/directory/rater/${rater.slug || rater.id}`
}
