/**
 * The certified-display rule.
 *
 * Nobody's credentials are checked here (/terms says so), so the one thing the
 * site can honestly put beside the word "certified" is a number a visitor can
 * look up with the provider. A listing that shows no certification number is
 * not described as certified: not by the site's own copy, and not by the
 * listing's description either.
 *
 * "Certification" as a service ("ENERGY STAR certification") is not a claim
 * about the business, so only the word "certified" counts.
 */
const CERTIFIED = /\bcertified\b/i

type Claims = {
  license_number?: string | null
  description?: string | null
  about?: string | null
}

/** True when a listing's own text says "certified" and it shows no number to back that up. */
export function certifiedWithoutNumber(listing: Claims): boolean {
  if (listing.license_number?.trim()) return false
  return CERTIFIED.test(listing.description ?? '') || CERTIFIED.test(listing.about ?? '')
}
