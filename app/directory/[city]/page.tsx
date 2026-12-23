import { Fragment, type ReactNode } from 'react'
import { notFound } from 'next/navigation'
import { supabase, type Rater } from '@/lib/supabase'
import { CITIES } from '@/lib/california-data'
import { cityZonesAreExact, zonesForCity, zoneCallout } from '@/lib/climate-zones'
import { absoluteUrl } from '@/lib/site'
import { escapeForJsonLd } from '@/lib/security'
import {
  PLACE_CARD_LIMIT,
  cityIsIndexable,
  placeListingCounts,
  tallyCitySpecific,
} from '@/lib/rater-counts'
import { chargeCheck, cityDescription, cityIntro, cityTitle, sharedCities } from '@/lib/city-copy'
import { citiesNamed, citiesSharingRaters, orderCityRaters, orderCountyWide } from '@/lib/city-order'
import { itemListJsonLd } from '@/lib/schema'
import { cityFaqs, tallyForFaq } from '@/lib/city-faq'
import RaterCard from '@/components/RaterCard'
import Breadcrumb from '@/components/Breadcrumb'
import FaqSection from '@/components/FaqSection'
import ZoneSheet from '@/components/ZoneSheet'
import ZoneLinks from '@/components/ZoneLinks'
import Link from 'next/link'
import type { Metadata } from 'next'

const TEXT_LINK = 'text-accent underline decoration-accent-rule underline-offset-2 hover:decoration-accent'
// The hero's own link style, as ZoneLinks draws the zone numbers.
const HERO_LINK =
  'font-medium text-ink underline decoration-rule underline-offset-4 transition-colors hover:text-accent hover:decoration-accent'

export async function generateStaticParams() {
  return CITIES.map(city => ({ city: city.slug }))
}

// A day, not an hour. 472 city pages regenerating hourly on crawler
// traffic alone is what put the project over Vercel's ISR write quota,
// and a directory's listings do not change hourly. New data still goes
// live immediately via a deploy.
export const revalidate = 86400

export async function generateMetadata({ params }: { params: Promise<{ city: string }> }): Promise<Metadata> {
  const { city: citySlug } = await params
  const city = CITIES.find(c => c.slug === citySlug)
  if (!city) return {}
  const counts = await placeListingCounts()
  // A city missing from a tally that did load has no raters naming it. A tally
  // that failed to load says nothing, so the copy claims no number.
  const raters = counts && (counts.citySpecific.get(city.slug) ?? tallyCitySpecific([]))
  return {
    title: cityTitle(city.name, raters?.count ?? 0, raters?.services.get('hers') ?? 0),
    description: cityDescription({
      name: city.name,
      county: city.county,
      zones: zonesForCity(city.slug, city.county_slug),
      zonesAreCountys: !cityZonesAreExact(city.slug, city.county_slug),
      raters,
      countyWide: (counts?.cities.get(city.slug) ?? 0) > (raters?.count ?? 0),
    }),
    alternates: { canonical: absoluteUrl(`/directory/${city.slug}`) },
    // Indexable only when a rater names this city. Without one, all the page has
    // is the county's roster, the same as every other such city in the county,
    // and a large block of near-duplicate URLs can hold back the good ones. The
    // page stays live for visitors, and `follow` keeps its links carrying
    // equity. app/sitemap.ts drops the same cities using the same helper, so the
    // sitemap and the page never disagree.
    ...(cityIsIndexable(counts, city.slug) ? {} : { robots: { index: false, follow: true } }),
  }
}

export default async function CityPage({ params }: { params: Promise<{ city: string }> }) {
  const { city: citySlug } = await params
  const city = CITIES.find(c => c.slug === citySlug)
  if (!city) notFound()

  // This page used to filter on counties_served alone, which meant every city
  // in a county returned that county's entire roster — Irvine, Anaheim and
  // Tustin were byte-identical pages, each claiming to list raters "serving"
  // that one city, and each contradicting what /directory?q=Irvine returned.
  //
  // Now: raters who name this city explicitly lead the page, with full cards.
  // Raters who cover the whole county do serve the city, they just haven't
  // singled it out, so they follow in a collapsed list of short cards. Only the
  // first group is counted as this city's, here, in the metadata and in the
  // ItemList.
  //
  // Two queries rather than one OR'd query, and both bounded. The union used to
  // come back whole and get split in JavaScript, which meant the page fetched
  // and rendered the entire county roster; it also meant a cap could only fall
  // on whichever rows the database happened to return first, so the raters who
  // actually name this city could be crowded out by the county-wide ones. Split
  // at the source and each group gets its own ceiling — and the fragile
  // interpolated `.or()` filter string, along with the fallback that existed
  // only to catch it, goes away.
  const base = (opts?: { count: 'exact' }) =>
    supabase
      .from('raters')
      .select('*', opts)
      .in('status', ['approved', 'featured'])
      .order('status', { ascending: false })
      // Without a unique tiebreaker Postgres may order ties differently between
      // calls, so a capped list could shuffle between rebuilds.
      .order('id', { ascending: true })
      .range(0, PLACE_CARD_LIMIT - 1)

  // Cached per request (React `cache`), and generateMetadata already asked for
  // it, so this costs nothing.
  const placeCounts = await placeListingCounts()

  const [cityRes, countyRes] = await Promise.all([
    // The exact count rides along on the same request, in the Content-Range
    // header. It is the only honest way to say "showing the first 50 of N" for
    // this group, since the rows themselves stop at 50.
    base({ count: 'exact' }).contains('cities_served', [city.slug]),
    base().contains('counties_served', [city.county_slug]),
  ])

  // The database returns both groups by listing id, which is the same order on
  // every city page in the county and says nothing about the city. Each group is
  // re-ordered for this city from what the listings say about themselves; the
  // rules are in lib/city-order.ts. Only the rows fetched are re-ordered, so a
  // group past the cap is still cut by id, as it was.
  const listsCity = orderCityRaters((cityRes.data ?? []) as Rater[], city.slug)
  const cityIds = new Set(listsCity.map(r => r.id))
  const countyOnly = orderCountyWide(
    ((countyRes.data ?? []) as Rater[]).filter(r => !cityIds.has(r.id)),
    city.slug,
  )

  // Totals for the second tier and the "there are more" lines.
  //
  // The union total is never shown. It says whether anyone covers the city at
  // all, and how many are left for the county-wide group. It comes from
  // placeListingCounts() rather than from these two queries: `cities` there is
  // already the count of raters who name this city OR cover its county,
  // deduplicated. Adding the two query counts instead would double-count anyone
  // who is in both groups.
  //
  // Everything falls back to what was actually fetched. A page that rendered
  // nothing must not claim a roster it is not showing, so a failed query reads
  // as zero and lands on the empty state exactly as it did before.
  const fetchedTotal = listsCity.length + countyOnly.length
  const unionTotal = fetchedTotal > 0 ? (placeCounts?.cities.get(city.slug) ?? fetchedTotal) : 0

  // Raters naming this city are never truncated to make room for county-wide
  // ones — they are the reason this page is not its neighbour.
  const listsCityTotal = Math.max(cityRes.count ?? listsCity.length, listsCity.length)
  // |county-only| = |union| − |names the city|, exactly: county-only is defined
  // as the union minus that group. So this needs no third query.
  const countyOnlyTotal = Math.max(unionTotal - listsCityTotal, countyOnly.length)

  const shownCountyOnly = countyOnly.slice(0, Math.max(PLACE_CARD_LIMIT - listsCity.length, 0))
  const listsCityCapped = listsCityTotal > listsCity.length
  const countyOnlyCapped = countyOnlyTotal > shownCountyOnly.length

  // The city's own CEC zone where the ZIP→place source has it, the county's
  // set otherwise. Empty for the seven counties that source doesn't cover, in
  // which case the hero redlines the county alone and claims nothing.
  const zones = zonesForCity(city.slug, city.county_slug)
  const callout = zoneCallout(zones)
  // The county's set is a wider claim than the city's, so the copy names whose
  // zones they are.
  const zonesAreExact = cityZonesAreExact(city.slug, city.county_slug)

  // The tally covers every rater naming the city; the rows stop at the cap. So
  // the tally describes the group whenever the two agree on its size.
  const tallied = placeCounts?.citySpecific.get(city.slug)
  const cityRaters =
    tallied?.count === listsCityTotal
      ? tallied
      : { ...tallyCitySpecific(listsCity), count: listsCityTotal }
  // The sentences that name the raters need all of them. Past the cap the page
  // holds only the first fifty, so it says nothing about who they are.
  const intro = cityIntro({
    name: city.name,
    county: city.county,
    raters: cityRaters,
    countyWide: countyOnlyTotal > 0,
    named: listsCityCapped
      ? undefined
      : listsCity.map(r => ({ name: r.business_name, cities: citiesNamed(r) })),
  })
  const shared = sharedCities({
    county: city.county,
    count: listsCityTotal,
    shared: listsCityCapped ? [] : citiesSharingRaters(listsCity, city.slug),
  })
  const sharedParts: ReactNode[] = shared
    ? [
        ...shared.cities.map(c => (
          <Link key={c.slug} href={`/directory/${c.slug}`} className={HERO_LINK}>
            {c.name}
          </Link>
        )),
        ...(shared.more > 0 ? [`${shared.more} more`] : []),
      ]
    : []

  const charge = chargeCheck({
    name: city.name,
    county: city.county,
    zones,
    zonesAreCountys: !zonesAreExact,
  })

  const locationLine = (
    <>
      {intro.location}
      {zones.length > 0 && (
        <>
          {zonesAreExact ? ', in' : ', which spans'} CEC <ZoneLinks zones={zones} />
        </>
      )}
      .{intro.pointer && ` ${intro.pointer}`}
    </>
  )

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: absoluteUrl('/') },
      { '@type': 'ListItem', position: 2, name: 'Directory', item: absoluteUrl('/directory') },
      { '@type': 'ListItem', position: 3, name: city.county, item: absoluteUrl(`/directory/county/${city.county_slug}`) },
      { '@type': 'ListItem', position: 4, name: city.name, item: absoluteUrl(`/directory/${city.slug}`) },
    ],
  }

  // Questions answered from this city's own listings and zones. Only when every
  // rater naming the city is in hand: the answers count certification numbers,
  // which the tally above does not carry, and a count of the first fifty rows
  // is not a count of the group. Empty for a city with too little to say.
  const faqs = listsCityCapped
    ? []
    : cityFaqs({
        name: city.name,
        county: city.county,
        raters: tallyForFaq(listsCity),
        countyWide: countyOnlyTotal > 0,
        zones,
        zonesAreCountys: !zonesAreExact,
      })

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: escapeForJsonLd(jsonLd) }} />
      {/* The first tier only. A list of county-wide raters would be the county
          page's list, repeated on every city in the county. */}
      {listsCity.length > 0 && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: escapeForJsonLd(itemListJsonLd(listsCity)) }} />
      )}

      <ZoneSheet activeZones={zones} activeCounty={city.county_slug} linkZones>
        <Breadcrumb items={[
          { label: 'Home', href: '/' },
          { label: 'Directory', href: '/directory' },
          { label: city.county, href: `/directory/county/${city.county_slug}` },
          { label: city.name },
        ]} />

        <h1 className="max-w-[16ch] text-[clamp(1.7rem,3.8vw,2.6rem)] font-bold leading-[1.05]">
          Title 24 raters in <span className="marked">{city.name}</span>.
        </h1>
        <p className="mt-4 max-w-[50ch] text-[0.98rem] leading-relaxed">
          {intro.count}
          {intro.services && ` ${intro.services}`}
          {intro.focus && ` ${intro.focus}`}
          {/* With no rater of its own the page has one thing to say, so it stays one paragraph. */}
          {listsCityTotal === 0 && <> {locationLine}</>}
        </p>
        {listsCityTotal > 0 && (
          <p className="mt-3 max-w-[50ch] text-[0.98rem] leading-relaxed">
            {shared && (
              <>
                {shared.lead}{' '}
                {sharedParts.map((part, i) => (
                  <Fragment key={i}>
                    {i > 0 && (i === sharedParts.length - 1 ? ' and ' : ', ')}
                    {part}
                  </Fragment>
                ))}
                {shared.tail}{' '}
              </>
            )}
            {locationLine}
          </p>
        )}

        <dl className="title-block mt-7">
          <div>
            <dt className="t-label">City-specific raters</dt>
            <dd className="mt-0.5 font-bold text-ink">{listsCityTotal}</dd>
          </div>
          <div>
            <dt className="t-label">County</dt>
            <dd className="mt-0.5 font-bold text-ink">{city.county}</dd>
          </div>
          {callout && (
            <div>
              <dt className="t-label">
                {zonesAreExact ? 'Climate' : 'County climate'} {zones.length > 1 ? 'zones' : 'zone'}
              </dt>
              <dd className="mt-0.5 font-bold text-ink">{callout}</dd>
            </div>
          )}
        </dl>
      </ZoneSheet>

      <div className="mx-auto max-w-7xl px-4 pb-20 pt-12 sm:px-6 lg:px-8">
        {unionTotal > 0 ? (
          <>
            <section className="mb-12">
              <h2 className="text-lg font-bold">Serving {city.name}</h2>
              {listsCity.length > 0 ? (
                <>
                  {listsCityCapped && (
                    <p className="mt-1.5 text-sm">
                      Showing the first {listsCity.length} of {listsCityTotal}.
                    </p>
                  )}
                  {/* The order is the city's own (lib/city-order.ts), so the page says what it is. */}
                  {listsCity.length > 1 && (
                    <p className="mt-1.5 max-w-[70ch] text-sm text-muted">
                      {listsCity.some(r => r.status === 'featured')
                        ? `Featured listings come first, then listings that mention ${city.name} in their own name or description, then those naming the fewest cities.`
                        : `Listings that mention ${city.name} in their own name or description come first, then those naming the fewest cities.`}
                    </p>
                  )}
                  <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-2">
                    {listsCity.map(r => (
                      <RaterCard key={r.id} rater={r} place={{ city: city.slug, county: city.county_slug }} />
                    ))}
                  </div>
                </>
              ) : (
                <p className="mt-1.5 text-sm">No city-specific listings yet.</p>
              )}
              {listsCityCapped && (
                <p className="mt-6 text-sm">
                  <Link
                    href={`/directory?q=${encodeURIComponent(city.name)}`}
                    className="font-semibold text-accent underline decoration-accent-rule underline-offset-4 hover:decoration-accent"
                  >
                    See all {listsCityTotal} raters serving {city.name} →
                  </Link>
                </p>
              )}
            </section>

            {/* Closed when the city has raters of its own, open when this list
                is all there is to show. Either way it is in the HTML, so its
                links work without JavaScript. */}
            {countyOnlyTotal > 0 && (
              <details className="group border-t border-rule pt-5" open={listsCity.length === 0}>
                <summary className="flex cursor-pointer list-none flex-wrap items-baseline gap-x-3 gap-y-1 [&::-webkit-details-marker]:hidden">
                  <span
                    aria-hidden="true"
                    className="text-sm text-muted transition-transform duration-150 group-open:rotate-90"
                  >
                    ›
                  </span>
                  <h2 className="text-[0.95rem] font-semibold">
                    Also serving {city.county} County
                  </h2>
                  <span className="text-sm text-muted">
                    {countyOnlyTotal} county-wide rater{countyOnlyTotal !== 1 ? 's' : ''}
                    {countyOnlyCapped && `, showing ${shownCountyOnly.length}`}
                    {shownCountyOnly.length > 1 && ', fewest counties first'}
                  </span>
                </summary>
                {shownCountyOnly.length > 0 && (
                  <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
                    {shownCountyOnly.map(r => <RaterCard key={r.id} rater={r} compact />)}
                  </div>
                )}
                <p className="mt-5 text-sm">
                  <Link
                    href={
                      countyOnlyCapped
                        ? `/directory?county=${city.county_slug}`
                        : `/directory/county/${city.county_slug}`
                    }
                    className="font-semibold text-accent underline decoration-accent-rule underline-offset-4 hover:decoration-accent"
                  >
                    {countyOnlyCapped
                      ? `See all raters covering ${city.county} County →`
                      : `Full listings for ${city.county} County →`}
                  </Link>
                </p>
              </details>
            )}
          </>
        ) : (
          <div className="border-t border-ink py-14 text-center">
            <p className="text-xl font-bold text-ink">No raters listed yet in {city.name}</p>
            <p className="mx-auto mt-2 mb-7 max-w-[50ch] text-[0.95rem]">
              Be the first Title 24 rater listed in {city.name}.
            </p>
            <Link href="/get-listed" className="btn-accent px-5 py-2.5 text-sm">
              Get listed free
            </Link>
          </div>
        )}

        <section className="mt-16 border-t border-ink pt-8">
          <h2 className="text-lg font-bold">What a rater checks in {city.name}</h2>
          <div className="mt-4 max-w-[70ch] space-y-4 leading-relaxed">
            {charge && <p>{charge}</p>}
            <p>
              The{' '}
              <Link href="/resources/duct-leakage-testing" className={TEXT_LINK}>
                duct leakage
              </Link>{' '}
              limits are the same in every zone: 5 percent for a new system, and 10 percent total or
              7 percent to outside for an altered one. The CF1R for your permit lists the checks your
              job needs, and the rater records each one on a{' '}
              <Link href="/resources/cf2r-vs-cf3r" className={TEXT_LINK}>
                CF3R
              </Link>
              . Non-residential buildings have separate{' '}
              <Link href="/resources/what-is-acceptance-testing" className={TEXT_LINK}>
                acceptance tests
              </Link>
              .
            </p>
          </div>
        </section>

        <FaqSection
          faqs={faqs}
          heading={`Common questions about raters in ${city.name}`}
          className="mt-16 border-t border-ink pt-8"
        />

        <p className="mt-12 border-t border-rule pt-5 text-sm">
          <Link
            href="/get-listed"
            className="font-semibold text-accent underline decoration-accent-rule underline-offset-4 hover:decoration-accent"
          >
            Are you a Title 24 rater serving {city.name}? Get listed free →
          </Link>
        </p>
      </div>
    </>
  )
}
