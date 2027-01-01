import { notFound, permanentRedirect } from 'next/navigation'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'
import { CATEGORY_LABELS, displayServices } from '@/lib/categories'
import type { Rater } from '@/lib/supabase'
import { CA_COUNTIES, CITIES, cityName, countyName } from '@/lib/california-data'
import { countiesForZone, zonesForCity } from '@/lib/climate-zones'
import { CZ_NUMBERS } from '@/lib/zone-map'
import { usualServices } from '@/lib/rater-services'
import { parseFaqs } from '@/lib/faqs'
import { escapeForJsonLd, safeExternalUrl } from '@/lib/security'
import { formatPhone, schemaPhone, telHref, truncateForMeta } from '@/lib/format'
import Breadcrumb from '@/components/Breadcrumb'
import BadgeSection from '@/components/BadgeSection'
import FaqSection from '@/components/FaqSection'
import { ReportFirstLine } from '@/components/ReportFirst'
import type { Metadata } from 'next'
import { absoluteUrl } from '@/lib/site'
import { isUuid, raterPath } from '@/lib/rater-path'
import { breadcrumbJsonLd } from '@/lib/schema'

// The slugs that have a page. Get Listed keeps city names it does not recognise,
// so a stored value is not proof that /directory/<value> exists.
const COUNTY_SLUGS = new Set(CA_COUNTIES.map(c => c.slug))
const CITY_SLUGS = new Set(CITIES.map(c => c.slug))

/** 'rancho-santa-fe' -> 'Rancho Santa Fe', for places missing from our lists. */
function titleFromSlug(slug: string): string {
  return slug.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')
}

function formatCountyName(slug: string): string {
  return COUNTY_SLUGS.has(slug) ? countyName(slug) : titleFromSlug(slug)
}

function formatCityName(slug: string): string {
  return CITY_SLUGS.has(slug) ? cityName(slug) : titleFromSlug(slug)
}

/**
 * Zones the listed area touches, in numeric order. Counties go through
 * countiesForZone, partial ones included, so these are the zones whose pages
 * count this rater. Cities add only their own zones: zonesForCity's county
 * fallback would claim a wider area than the listing does.
 */
function zonesForArea(counties: string[], cities: string[]): string[] {
  const cityZones = new Set(cities.filter(c => CITY_SLUGS.has(c)).flatMap(c => zonesForCity(c)))
  return CZ_NUMBERS.filter(zone => {
    const { full, partial } = countiesForZone(zone)
    return cityZones.has(zone) || counties.some(c => full.includes(c) || partial.includes(c))
  })
}

// Was `force-dynamic`: every hit, including every Googlebot crawl of the
// largest section of the sitemap, paid for an uncached render plus a Supabase
// round trip. A rater's own details change no faster than a city page's, and
// city, county and zone pages have all been on the same window for months.
// `dynamicParams` stays at its default of true, so a listing approved
// between builds still renders on demand and is cached from then on.
export const revalidate = 86400

/** By slug, or by id when the segment is an old UUID address. */
async function getRater(segment: string): Promise<Rater | null> {
  const { data } = await supabase
    .from('raters')
    .select('*')
    .eq(isUuid(segment) ? 'id' : 'slug', segment)
    .in('status', ['approved', 'featured'])
    .single()
  return data
}

/**
 * Prerender the live listings. Wrapped in try/catch and falling back to an
 * empty list on purpose: with no reachable database this must degrade to
 * "prerender nothing, render everything on demand" rather than fail the build.
 */
export async function generateStaticParams(): Promise<{ slug: string }[]> {
  try {
    const { data, error } = await supabase
      .from('raters')
      // '*' because naming `slug` fails the whole query before migration 007.
      .select('*')
      .in('status', ['approved', 'featured'])
      // Supabase silently truncates at db-max-rows; ask for a bound explicitly.
      .range(0, 49_999)
    if (error) throw error
    return (data ?? []).map((r: Rater) => ({ slug: r.slug || r.id }))
  } catch {
    return []
  }
}

/**
 * Many blurbs share one stock sentence that differs only past the point where
 * Google cuts it off, so 55 profiles went out with three descriptions between
 * them. Unless the blurb already names the business, lead with who they are and
 * where they work.
 */
function metaDescription(rater: Rater): string | undefined {
  const blurb = rater.description?.trim()
  const shortName = rater.business_name.split(/,|\s+(?:inc|llc)\b/i)[0].trim()
  if (blurb && blurb.slice(0, 100).toLowerCase().includes(shortName.toLowerCase())) return truncateForMeta(blurb)

  const counties = [...new Set(rater.counties_served ?? [])]
  const area =
    counties.length === 0 ? 'California'
    : counties.length === 1 ? `${formatCountyName(counties[0])} County`
    : counties.length === 2 ? `${counties.map(formatCountyName).join(' and ')} counties`
    : `${counties.length} California counties`
  return truncateForMeta(
    `${rater.business_name} serves ${area}. ${blurb || 'View services, coverage area, and contact details.'}`,
  )
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const rater = await getRater(slug)
  if (!rater) return {}
  const url = absoluteUrl(raterPath(rater))
  return {
    // `absolute` opts out of the layout's '%s | Title 24 Directory' template:
    // with it, a long business name pushed these past 90 characters and Google
    // truncated the part that identifies the company.
    title: { absolute: `${rater.business_name} | Title 24 Rater` },
    description: metaDescription(rater),
    alternates: { canonical: url },
    // Title, description and the generated image are filled in by Next.
    openGraph: { url },
  }
}

// Two columns, with an odd last cell stretched across both so the grid never
// ends in an empty box.
const CELLS = 'cell-grid mt-5 sm:grid-cols-2 sm:[&>:last-child:nth-child(odd)]:col-span-2'

const TEXT_LINK = 'text-accent underline decoration-accent-rule underline-offset-2 hover:decoration-accent'

function ContactCell({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="px-4 py-3.5">
      <dt className="t-label">{label}</dt>
      <dd className="mt-1 break-words text-sm text-ink">{children}</dd>
    </div>
  )
}

/** One row of the service area. A place with no `href` has no page, so it is not a link. */
function PlaceList({ label, places }: { label: string; places: { name: string; href?: string }[] }) {
  if (!places.length) return null
  return (
    <div className="mt-5">
      <p className="t-label mb-2.5">{label}</p>
      <ul className="flex flex-wrap gap-2">
        {places.map(({ name, href }) => (
          <li key={href ?? name}>
            {href ? (
              <Link
                href={href}
                className="block rounded border border-rule bg-surface px-3 py-1.5 text-sm text-ink transition-colors hover:border-ink"
              >
                {name}
              </Link>
            ) : (
              <span className="block rounded border border-transparent py-1.5 pr-3 text-sm">{name}</span>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}

export default async function RaterProfilePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const rater = await getRater(slug)
  if (!rater) notFound()
  // proxy.ts already 301s old UUID addresses; this only catches one it let
  // through because its own lookup failed.
  if (isUuid(slug) && rater.slug) permanentRedirect(raterPath(rater))

  const counties = [...new Set(rater.counties_served ?? [])]
  const cities = [...new Set(rater.cities_served ?? [])]
  const zones = zonesForArea(counties, cities)
  const services = displayServices(rater.services)
  const serviceDetails = usualServices(rater.services)
  // Seeded rows store '' for a missing blurb.
  const description = rater.description?.trim() || undefined
  const about = rater.about?.trim()
  // Only ever emit http(s) links — a stored `javascript:` value must not become an href.
  const website = safeExternalUrl(rater.website)

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'LocalBusiness',
    name: rater.business_name,
    description,
    telephone: rater.phone ? schemaPhone(rater.phone) : undefined,
    // The business's own site or nothing: our listing is not the business's URL.
    url: website ?? undefined,
    sameAs: website ? [website] : undefined,
    areaServed: counties.map(c => ({ '@type': 'AdministrativeArea', name: formatCountyName(c) })),
  }

  const breadcrumb = [
    { label: 'Home', href: '/' },
    { label: 'Directory', href: '/directory' },
    { label: rater.business_name },
  ]

  return (
    <div className="mx-auto max-w-5xl px-4 pb-20 pt-10 sm:px-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: escapeForJsonLd(jsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: escapeForJsonLd(breadcrumbJsonLd(breadcrumb)) }} />

      <Breadcrumb items={breadcrumb} />

      {/* ── Sheet head ── */}
      <header className="border-t border-ink pt-6">
        {rater.status === 'featured' && <p className="t-label mb-2 text-ink">Featured listing</p>}

        <div className="flex flex-col gap-y-5 sm:flex-row sm:flex-wrap sm:items-start sm:justify-between sm:gap-x-8">
          <div className="min-w-0 flex-1">
            <h1 className="text-[clamp(1.7rem,3.4vw,2.4rem)] font-bold leading-[1.06]">
              {rater.business_name}
            </h1>
            {services.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {services.map(s => (
                  <span key={s} className="tag">{CATEGORY_LABELS[s] ?? s}</span>
                ))}
              </div>
            )}
          </div>

          <div className="flex shrink-0 flex-wrap gap-2.5">
            {rater.phone && (
              <a href={telHref(rater.phone)} className="btn-accent px-5 py-3 text-[0.95rem]">
                {formatPhone(rater.phone)}
              </a>
            )}
            {website && (
              <a
                href={website}
                target="_blank"
                rel="noopener"
                className="btn-quiet px-5 py-3 text-[0.95rem]"
              >
                Visit website
              </a>
            )}
          </div>
        </div>

        {description && (
          <p className="mt-6 max-w-[68ch] border-t border-rule pt-6 leading-relaxed">
            {description}
          </p>
        )}
      </header>

      {serviceDetails.length > 0 && (
        <section className="mt-12">
          <h2 className="text-lg font-bold">Services</h2>
          {/* The listing stores a role, not a list of tests. Don't drop this line. */}
          <p className="mt-2 max-w-[68ch] text-sm">
            This is the usual work for the {services.length === 1 ? 'role' : 'roles'} listed above, so
            confirm with the business which tests it offers.
          </p>
          <dl className={CELLS}>
            {serviceDetails.map(({ name, description }) => (
              <div key={name} className="px-4 py-3.5">
                <dt className="font-semibold text-ink">{name}</dt>
                <dd className="mt-1 max-w-[68ch] text-sm leading-relaxed">{description}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {about && (
        <section className="mt-12">
          <h2 className="text-lg font-bold">About {rater.business_name}</h2>
          <p className="mt-4 max-w-[68ch] whitespace-pre-line leading-relaxed">{about}</p>
        </section>
      )}

      {(counties.length > 0 || cities.length > 0) && (
        <section className="mt-12">
          <h2 className="text-lg font-bold">Service area</h2>
          <PlaceList
            label="Counties"
            places={counties.map(c => ({
              name: formatCountyName(c),
              href: COUNTY_SLUGS.has(c) ? `/directory/county/${c}` : undefined,
            }))}
          />
          <PlaceList
            label="Cities"
            places={cities.map(c => ({
              name: formatCityName(c),
              href: CITY_SLUGS.has(c) ? `/directory/${c}` : undefined,
            }))}
          />
          <PlaceList
            label={`CEC climate ${zones.length === 1 ? 'zone' : 'zones'} this area touches`}
            places={zones.map(z => ({ name: `Climate zone ${z}`, href: `/directory/zone/${z}` }))}
          />
        </section>
      )}

      <FaqSection faqs={parseFaqs(rater.faqs)} heading="Frequently asked questions" className="mt-12" />

      <section className="mt-12">
        <h2 className="text-lg font-bold">Contact</h2>
        {(rater.contact_name || rater.license_number || rater.phone || rater.email || website) && (
          <dl className={CELLS}>
            {rater.contact_name && <ContactCell label="Contact name">{rater.contact_name}</ContactCell>}
            {rater.license_number && (
              <ContactCell label="Certification">
                <span className="font-mono">{rater.license_number}</span>
              </ContactCell>
            )}
            {rater.phone && (
              <ContactCell label="Phone">
                <a href={telHref(rater.phone)} className={TEXT_LINK}>
                  {formatPhone(rater.phone)}
                </a>
              </ContactCell>
            )}
            {/* Typed as required, but seeded listings can lack one. Unguarded,
                those rendered an empty link to mailto:null. */}
            {rater.email && (
              <ContactCell label="Email">
                <a href={`mailto:${rater.email}`} className={`break-all ${TEXT_LINK}`}>
                  {rater.email}
                </a>
              </ContactCell>
            )}
            {website && (
              <ContactCell label="Website">
                <a href={website} target="_blank" rel="noopener" className={`break-all ${TEXT_LINK}`}>
                  {website.replace(/^https?:\/\//, '')}
                </a>
              </ContactCell>
            )}
          </dl>
        )}
        <p className="mt-4 text-sm">
          <Link href="/contact" className={TEXT_LINK}>
            Report incorrect info
          </Link>
        </p>
      </section>

      <ReportFirstLine />

      {/* Same escape hatch the directory cards carry — a seeded business landing
          on its own profile needs a path to claim or remove it. */}
      {rater.source === 'seeded' && (
        <p className="mt-4 text-xs text-muted">
          Compiled from public business information.{' '}
          <Link href={`/claim?listing=${rater.id}`} rel="nofollow" className="underline underline-offset-2 hover:text-ink">
            Claim or remove this listing
          </Link>
        </p>
      )}

      {/* The stored slug only, never raterPath(): that falls back to the UUID. */}
      <BadgeSection slug={rater.slug} />

      <div className="mt-14 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-rule pt-5">
        <Link
          href="/directory"
          className="text-sm font-semibold text-accent underline decoration-accent-rule underline-offset-4 hover:decoration-accent"
        >
          ← Back to directory
        </Link>
        <p className="text-xs text-muted">
          <Link href="/get-listed" className="underline underline-offset-2 hover:text-ink">
            Get your business listed free
          </Link>
        </p>
      </div>
    </div>
  )
}
