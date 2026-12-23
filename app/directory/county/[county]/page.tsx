import { notFound } from 'next/navigation'
import { supabase, type Rater } from '@/lib/supabase'
import { CA_COUNTIES, CITIES } from '@/lib/california-data'
import { zonesForCounty, zoneCallout } from '@/lib/climate-zones'
import RaterCard from '@/components/RaterCard'
import Breadcrumb from '@/components/Breadcrumb'
import ZoneSheet from '@/components/ZoneSheet'
import ZoneLinks from '@/components/ZoneLinks'
import Link from 'next/link'
import type { Metadata } from 'next'
import { absoluteUrl } from '@/lib/site'
import { escapeForJsonLd } from '@/lib/security'
import { itemListJsonLd } from '@/lib/schema'
import { PLACE_CARD_LIMIT, countyHasListings, placeListingCounts } from '@/lib/rater-counts'
import { countyRoster } from '@/lib/county-roster'
import {
  countyDescription,
  countyIntro,
  countyIsEnrichable,
  countyTitle,
  countyZoneMap,
  countyZoneNote,
  namedCities,
  serviceRows,
  type CountyRaters,
} from '@/lib/county-copy'

export async function generateStaticParams() {
  return CA_COUNTIES.map(county => ({ county: county.slug }))
}

export const revalidate = 86400

const TEXT_LINK =
  'font-semibold text-ink underline decoration-rule underline-offset-4 transition-colors hover:text-accent hover:decoration-accent'

/**
 * The roster's breakdown by service type, or null when it cannot be trusted.
 *
 * It is a second read of the same rows the listing count came from, so the two
 * are only used together when they agree on how many raters there are. A
 * breakdown of 31 under a heading that says 32 would be a number nobody can
 * check. Null drops the page back to its plain sentence.
 */
async function trustedRoster(countySlug: string, count: number): Promise<CountyRaters | null> {
  if (count <= 0) return null
  const tallied = await countyRoster(countySlug)
  return tallied?.count === count ? tallied : null
}

export async function generateMetadata({ params }: { params: Promise<{ county: string }> }): Promise<Metadata> {
  const { county: countySlug } = await params
  const county = CA_COUNTIES.find(c => c.slug === countySlug)
  if (!county) return {}
  const counts = await placeListingCounts()
  const hasListings = countyHasListings(counts, county.slug)
  // Null when the county has no listings or the breakdown could not be read; the
  // title and description then claim no number.
  const roster = await trustedRoster(county.slug, counts?.counties.get(county.slug) ?? 0)
  return {
    title: countyTitle(county.name, roster),
    description: countyDescription({ name: county.name, raters: roster, zones: zonesForCounty(county.slug) }),
    alternates: { canonical: absoluteUrl(`/directory/county/${county.slug}`) },
    // 64 city and 24 county pages currently render zero listings, which makes
    // them ~95% identical to each other: the only per-page variables are the
    // place name and the county roll-up. Google's thin-content and doorway
    // classifiers are built for exactly that shape, and the risk is site-wide —
    // a large block of near-duplicate URLs can suppress the good ones. So a
    // place with nothing to list is kept (it is an honest landing page with a
    // real CTA, and it is one listing away from being useful) but asks not to
    // be indexed. `follow` is left on so the links out to the county and the
    // rest of the directory still carry equity. app/sitemap.ts drops the same
    // places using the same helper, so the sitemap and the page never disagree.
    ...(hasListings ? {} : { robots: { index: false, follow: true } }),
  }
}

export default async function CountyPage({ params }: { params: Promise<{ county: string }> }) {
  const { county: countySlug } = await params
  const county = CA_COUNTIES.find(c => c.slug === countySlug)
  if (!county) notFound()

  // Bounded. This query used to select the whole matching set, and this is the
  // page where that ceiling is highest — a county roster is the largest result
  // any place page can produce, and it is the same roster that fans out across
  // every city page in the county. Past the cap the page says so and hands off
  // to the paginated directory rather than drawing a thousand cards.
  const { data: raters } = await supabase
    .from('raters')
    .select('*')
    .in('status', ['approved', 'featured'])
    .contains('counties_served', [countySlug])
    .order('status', { ascending: false })
    // A stable tiebreaker, so a capped list does not reshuffle between builds.
    .order('id', { ascending: true })
    .range(0, PLACE_CARD_LIMIT - 1)

  const citiesInCounty = CITIES.filter(c => c.county_slug === countySlug)

  // Every zone the county touches, from the CEC ZIP mapping. Empty for the
  // seven counties the ZIP→place source doesn't cover, in which case the hero
  // redlines the county alone and the page makes no zone claim.
  const zones = zonesForCounty(countySlug)
  const callout = zoneCallout(zones)

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: absoluteUrl('/') },
      { '@type': 'ListItem', position: 2, name: 'Directory', item: absoluteUrl('/directory') },
      { '@type': 'ListItem', position: 3, name: `${county.name} County`, item: absoluteUrl(`/directory/county/${county.slug}`) },
    ],
  }

  // The header number is the true roster size, not the number of cards drawn —
  // and it comes from the same tally the noindex rule and the sitemap use, so
  // the three cannot disagree about whether this county has anyone on it.
  //
  // It falls back to what was actually fetched, and reads zero when nothing was:
  // if the query failed, the page renders its empty state and must not
  // simultaneously claim a roster it is not showing.
  const shown = raters ?? []
  const placeCounts = await placeListingCounts()
  const count = shown.length > 0 ? (placeCounts?.counties.get(countySlug) ?? shown.length) : 0
  const capped = count > shown.length

  // Everything below is counted from the listings each time the page is
  // rendered. Nothing is typed in, so a county's numbers move when its listings
  // do.
  const roster = await trustedRoster(countySlug, count)
  // Cities in this county that a listing names, with the same count the city
  // page prints. Empty when the tally could not be read.
  const named = namedCities(countySlug, placeCounts?.citySpecific)
  const namedCount = new Map(named.map(c => [c.slug, c.count]))
  const intro = roster
    ? countyIntro({ name: county.name, raters: roster, named, citiesListed: citiesInCounty.length })
    : null

  // One listing cannot be broken down, and a zone section under it would be
  // the same text on every other one-listing county. Those pages keep their
  // sentence and their card.
  const enriched = countyIsEnrichable(roster)
  const zoneNote = enriched ? countyZoneNote(county.name, zones) : null
  const zoneMap = enriched ? countyZoneMap(countySlug) : null

  // Named cities lead the grid, most named first; the rest keep their order.
  const cityCells = [
    ...named.map(c => citiesInCounty.find(city => city.slug === c.slug)!),
    ...citiesInCounty.filter(city => !namedCount.has(city.slug)),
  ]

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: escapeForJsonLd(jsonLd) }} />
      {shown.length > 0 && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: escapeForJsonLd(itemListJsonLd(shown)) }} />
      )}

      <ZoneSheet activeZones={zones} activeCounty={countySlug} linkZones>
        <Breadcrumb items={[
          { label: 'Home', href: '/' },
          { label: 'Directory', href: '/directory' },
          { label: `${county.name} County` },
        ]} />

        <h1 className="max-w-[16ch] text-[clamp(1.7rem,3.8vw,2.6rem)] font-bold leading-[1.05]">
          Title 24 raters serving <span className="marked">{county.name} County</span>.
        </h1>
        <p className="mt-4 max-w-[50ch] text-[0.98rem] leading-relaxed">
          {intro
            ? `${intro.roster}${intro.cities ? ` ${intro.cities}` : ''}`
            : count > 0
              ? `HERS and ECC raters, commissioning agents and acceptance testers covering ${county.name} County, California.`
              : `No rater covers ${county.name} County, California in this directory yet.`}
          {zones.length > 0 && (
            <>
              {' '}
              The county {zones.length === 1 ? 'is in' : 'spans'} CEC <ZoneLinks zones={zones} />.
            </>
          )}
        </p>

        <dl className="title-block mt-7">
          <div>
            <dt className="t-label">Raters</dt>
            <dd className="mt-0.5 font-bold text-ink">{count}</dd>
          </div>
          {callout && (
            <div>
              <dt className="t-label">{zones.length > 1 ? 'Climate zones' : 'Climate zone'}</dt>
              <dd className="mt-0.5 font-bold text-ink">{callout}</dd>
            </div>
          )}
          <div>
            <dt className="t-label">Cities</dt>
            <dd className="mt-0.5 font-bold text-ink">{citiesInCounty.length}</dd>
          </div>
        </dl>
      </ZoneSheet>

      <div className="mx-auto max-w-7xl px-4 pb-20 pt-12 sm:px-6 lg:px-8">
        {count > 0 ? (
          <>
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              {shown.map((rater: Rater) => <RaterCard key={rater.id} rater={rater} />)}
            </div>
            {capped && (
              <p className="mt-8 border-t border-rule pt-5 text-sm">
                Showing {shown.length} of {count} raters covering {county.name} County.{' '}
                <Link
                  href={`/directory?county=${county.slug}`}
                  className="font-semibold text-accent underline decoration-accent-rule underline-offset-4 hover:decoration-accent"
                >
                  See all {count} →
                </Link>
              </p>
            )}
          </>
        ) : (
          <div className="border-t border-ink py-14 text-center">
            <p className="text-xl font-bold text-ink">No raters listed yet in {county.name} County</p>
            <p className="mx-auto mt-2 mb-7 max-w-[50ch] text-[0.95rem]">
              Be the first Title 24 rater listed here.
            </p>
            <Link href="/get-listed" className="btn-accent px-5 py-2.5 text-sm">
              Get listed free
            </Link>
          </div>
        )}

        {enriched && (
          <section className="mt-16 grid gap-x-14 gap-y-10 border-t border-ink pt-8 lg:grid-cols-[minmax(0,68ch)_minmax(15rem,1fr)]">
            {zones.length > 0 && (
              <div>
                <h2 className="text-lg font-bold">
                  {zones.length === 1
                    ? `Climate zone ${zones[0]} in ${county.name} County`
                    : `Climate zones in ${county.name} County`}
                </h2>
                {zoneNote && <p className="mt-4 leading-relaxed">{zoneNote}</p>}
                {zoneMap && (
                  <>
                    <p className="t-label mt-7">Cities by climate zone</p>
                    <dl className="mt-2.5 border-t border-rule text-sm">
                      {zoneMap.groups.map(group => (
                        <div
                          key={group.zone}
                          className="grid grid-cols-[4.5rem_minmax(0,1fr)] gap-x-4 border-b border-rule py-2.5"
                        >
                          <dt>
                            <Link href={`/directory/zone/${group.zone}`} className={TEXT_LINK}>
                              Zone {group.zone}
                            </Link>
                          </dt>
                          <dd className="leading-relaxed">
                            {group.cities.length > 0 ? (
                              group.cities.join(', ')
                            ) : (
                              <span className="text-muted">None of the cities listed here</span>
                            )}
                          </dd>
                        </div>
                      ))}
                      {zoneMap.unmapped.length > 0 && (
                        <div className="grid grid-cols-[4.5rem_minmax(0,1fr)] gap-x-4 border-b border-rule py-2.5">
                          <dt className="text-muted">No zone</dt>
                          <dd className="leading-relaxed">
                            {zoneMap.unmapped.join(', ')}.{' '}
                            <span className="text-muted">
                              {zoneMap.unmapped.length === 1 ? 'Its ZIP code is' : 'Their ZIP codes are'} not in
                              the CEC list, so no zone is claimed.
                            </span>
                          </dd>
                        </div>
                      )}
                    </dl>
                    {zoneMap.split && (
                      <p className="mt-2 text-xs text-muted">
                        A city under more than one zone has ZIP codes in each.
                      </p>
                    )}
                  </>
                )}
              </div>
            )}
            <div>
              <h2 className="text-lg font-bold">Raters by service type</h2>
              <ul className="mt-4 border-t border-rule">
                {serviceRows(roster).map(row => (
                  <li
                    key={row.value}
                    className="flex items-baseline justify-between gap-3 border-b border-rule py-2 text-sm"
                  >
                    <span className="font-medium text-ink">
                      {row.label} <span className="t-label ml-1">{row.code}</span>
                    </span>
                    {row.n > 0 ? (
                      <span className="font-bold text-ink">{row.n}</span>
                    ) : (
                      <span className="text-muted">
                        <span aria-hidden="true">—</span>
                        <span className="sr-only">none listed</span>
                      </span>
                    )}
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-xs text-muted">
                Counted from the {roster.count} listings covering {county.name} County.
                {roster.multi > 0 &&
                  ` ${roster.multi} ${roster.multi === 1 ? 'is' : 'are'} listed under more than one type, so the rows add up to more than ${roster.count}.`}
              </p>
            </div>
          </section>
        )}

        {citiesInCounty.length > 0 && (
          <section className="mt-14">
            <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
              <h2 className="text-lg font-bold">Cities in {county.name} County</h2>
              {named.length > 0 && <p className="t-label">Number = raters naming the city</p>}
            </div>
            {named.length > 0 && citiesInCounty.length > 1 && (
              <p className="mt-2 max-w-[68ch] text-sm">
                {named.length === citiesInCounty.length
                  ? `${named.length === 2 ? 'Both' : `All ${named.length}`} cities listed here are`
                  : `${named.length} of the ${citiesInCounty.length} cities listed here ${named.length === 1 ? 'is' : 'are'}`}{' '}
                named in at least one rater&rsquo;s service area.
              </p>
            )}
            <ul className="cell-grid mt-5 sm:grid-cols-2 lg:grid-cols-4">
              {cityCells.map(city => {
                const n = namedCount.get(city.slug)
                return (
                  <li key={city.slug}>
                    <Link
                      href={`/directory/${city.slug}`}
                      className="group flex items-baseline justify-between gap-3 bg-surface px-4 py-2.5 text-sm text-ink transition-colors hover:bg-accent-wash hover:text-accent"
                    >
                      <span>{city.name}</span>
                      {n !== undefined && (
                        <span className="t-label shrink-0 transition-colors group-hover:text-accent">
                          {n}
                          <span className="sr-only"> {n === 1 ? 'rater names' : 'raters name'} this city</span>
                        </span>
                      )}
                    </Link>
                  </li>
                )
              })}
            </ul>
          </section>
        )}

        <p className="mt-14 border-t border-rule pt-5 text-sm">
          <Link
            href="/get-listed"
            className="font-semibold text-accent underline decoration-accent-rule underline-offset-4 hover:decoration-accent"
          >
            Are you a rater serving {county.name} County? Get listed free →
          </Link>
        </p>
      </div>
    </>
  )
}
