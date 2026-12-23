import Link from 'next/link'
import { CATEGORY_LABELS, displayServices } from '@/lib/categories'
import { safeExternalUrl } from '@/lib/security'
import { formatPhone, telHref } from '@/lib/format'
import type { Rater } from '@/lib/supabase'
import { raterPath } from '@/lib/rater-path'
import { countyName, cityName } from '@/lib/california-data'

/**
 * A listing, drawn like a sheet: name and services in the head, everything
 * factual in labelled title-block cells underneath.
 *
 * The phone number is the loudest element on purpose. It is the thing a GC
 * came here for, and the old card buried it in a row of four identical
 * blue links.
 *
 * `compact` keeps the name, services and phone and drops the rest. City pages
 * use it for county-wide raters, whose full cards repeated on every city page
 * in the county. The profile page still carries everything it leaves out,
 * including the claim link.
 *
 * `place` is the city page the card is on, as slugs. The Serves cell prints only
 * the first four places a rater covers, so on a city page that city and its
 * county go first when the rater lists them: the reader sees their own city in
 * the list and not the four counties that happen to sort ahead of it.
 */
export default function RaterCard({
  rater,
  compact = false,
  place,
}: {
  rater: Rater
  compact?: boolean
  place?: { city: string; county: string }
}) {
  const services = displayServices(rater.services)
  const website = safeExternalUrl(rater.website)
  const featured = rater.status === 'featured'

  const counties = rater.counties_served ?? []
  const cities = rater.cities_served ?? []
  const here = place
    ? [
        ...(cities.includes(place.city) ? [cityName(place.city)] : []),
        ...(counties.includes(place.county) ? [`${countyName(place.county)} County`] : []),
      ]
    : []
  const coverage = [
    ...here,
    ...counties.filter(c => c !== place?.county).map(c => `${countyName(c)} County`),
    ...cities.filter(c => c !== place?.city).map(cityName),
  ]
  const shownCoverage = coverage.slice(0, 4).join(', ')
  const extraCoverage = coverage.length > 4 ? ` +${coverage.length - 4} more` : ''

  return (
    <article
      className={`flex flex-col overflow-hidden rounded bg-surface transition-colors duration-150 ${
        featured ? 'border border-ink' : 'border border-rule hover:border-ink'
      }`}
    >
      <div
        className={`flex flex-wrap items-start justify-between ${
          compact ? 'gap-x-3 gap-y-2 px-3.5 py-3' : 'gap-x-4 gap-y-3 px-4 pb-3 pt-4'
        }`}
      >
        <div className="min-w-0 flex-1">
          {featured && <p className="t-label mb-1.5 text-ink">Featured listing</p>}
          <h3 className={compact ? 'text-[0.95rem] font-semibold leading-tight' : 'text-lg font-bold leading-tight'}>
            <Link
              href={raterPath(rater)}
              className="text-ink transition-colors hover:text-accent"
            >
              {rater.business_name}
            </Link>
          </h3>
          {services.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {services.map(s => (
                <span key={s} className="tag">
                  {CATEGORY_LABELS[s] ?? s}
                </span>
              ))}
            </div>
          )}
        </div>

        {rater.phone && (
          <a
            href={telHref(rater.phone)}
            className={
              compact
                ? 'shrink-0 text-sm font-medium text-ink underline decoration-rule underline-offset-4 hover:text-accent'
                : 'btn-ink shrink-0 px-3.5 py-2 text-sm'
            }
          >
            {formatPhone(rater.phone)}
          </a>
        )}
      </div>

      {!compact && rater.description && (
        <p className="desc-fade line-clamp-2 px-4 pb-3 text-sm leading-relaxed">
          {rater.description}
        </p>
      )}

      {!compact && (
        <dl className="mt-auto flex flex-wrap border-t border-rule">
          {coverage.length > 0 && (
            <div className="min-w-[11rem] flex-1 border-r border-rule px-4 py-2.5 last:border-r-0">
              <dt className="t-label">Serves</dt>
              <dd className="mt-0.5 text-sm">
                {shownCoverage}
                {extraCoverage}
              </dd>
            </div>
          )}
          {rater.license_number && (
            <div className="min-w-[11rem] flex-1 border-r border-rule px-4 py-2.5 last:border-r-0">
              <dt className="t-label">Certification</dt>
              <dd className="mt-0.5 font-mono text-sm">{rater.license_number}</dd>
            </div>
          )}
          {(website || rater.email) && (
            <div className="min-w-[11rem] flex-1 border-r border-rule px-4 py-2.5 last:border-r-0">
              <dt className="t-label">Also</dt>
              <dd className="mt-0.5 flex flex-wrap gap-x-3 text-sm">
                {website && (
                  <a
                    href={website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-accent underline decoration-accent-rule underline-offset-2 hover:decoration-accent"
                  >
                    Website
                  </a>
                )}
                {rater.email && (
                  <a
                    href={`mailto:${rater.email}`}
                    className="text-accent underline decoration-accent-rule underline-offset-2 hover:decoration-accent"
                  >
                    Email
                  </a>
                )}
              </dd>
            </div>
          )}
        </dl>
      )}

      {!compact && rater.source === 'seeded' && (
        <p className="border-t border-rule-soft bg-sunk px-4 py-2 text-xs text-muted">
          Compiled from public business information.{' '}
          {/* nofollow: /claim is noindex, and one of these per card had made
              it 17% of all internal links on the site. */}
          <Link href={`/claim?listing=${rater.id}`} rel="nofollow" className="underline underline-offset-2 hover:text-ink">
            Claim or remove this listing
          </Link>
        </p>
      )}
    </article>
  )
}
