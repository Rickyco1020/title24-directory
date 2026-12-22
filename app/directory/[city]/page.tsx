import { notFound } from 'next/navigation'
import { supabase } from '@/lib/supabase'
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
import { cityDescription, cityIntro, cityTitle } from '@/lib/city-copy'
import RaterCard from '@/components/RaterCard'
import Breadcrumb from '@/components/Breadcrumb'
import ZoneSheet from '@/components/ZoneSheet'
import ZoneLinks from '@/components/ZoneLinks'
import Link from 'next/link'
import type { Metadata } from 'next'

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

  const listsCity = cityRes.data ?? []
  const cityIds = new Set(listsCity.map(r => r.id))
  const countyOnly = (countyRes.data ?? []).filter(r => !cityIds.has(r.id))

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
  const intro = cityIntro({
    name: city.name,
    county: city.county,
    raters: cityRaters,
    countyWide: countyOnlyTotal > 0,
  })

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

  // The first tier only, in the order it is drawn. No list at all when it is
  // empty: a list of county-wide raters would be the county page's list.
  const itemList = listsCity.length > 0 && {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: `Title 24 raters serving ${city.name}, California`,
    numberOfItems: listsCityTotal,
    itemListElement: listsCity.map((r, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: r.business_name,
      url: absoluteUrl(`/directory/rater/${r.id}`),
    })),
  }

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: escapeForJsonLd(jsonLd) }} />
      {itemList && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: escapeForJsonLd(itemList) }} />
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
          {intro.count} {intro.services && `${intro.services} `}
          {intro.location}
          {zones.length > 0 && (
            <>
              {zonesAreExact ? ', in' : ', which spans'} CEC <ZoneLinks zones={zones} />
            </>
          )}
          .{intro.pointer && ` ${intro.pointer}`}
        </p>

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
                  <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-2">
                    {listsCity.map(r => <RaterCard key={r.id} rater={r} />)}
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
              Be the first Title 24 rater listed in {city.name} and start picking up local leads.
            </p>
            <Link href="/get-listed" className="btn-accent px-5 py-2.5 text-sm">
              Get listed free
            </Link>
          </div>
        )}

        {/* ── Local SEO body. Set as prose at a readable measure rather than
               a grey rounded panel bolted to the bottom of the page. ── */}
        <section className="mt-16 border-t border-ink pt-8">
          <h2 className="text-lg font-bold">Title 24 compliance in {city.name}, California</h2>
          <div className="mt-4 max-w-[70ch] space-y-4 leading-relaxed">
            <p>
              All new residential and commercial construction in {city.name} must comply with Title
              24, the California Building Energy Efficiency Standards. That covers HERS verification
              for new homes and major renovations, ECC verification for applicable projects, and
              acceptance testing for mechanical systems.
            </p>
            <p>
              Title 24 raters in {city.name} are certified professionals who perform field
              inspections to verify that a building&rsquo;s energy systems, including HVAC,
              insulation, windows and lighting, meet California&rsquo;s requirements. Without a
              certified rater&rsquo;s sign-off, a building permit cannot be finalised.
            </p>
            <p>
              Whether you&rsquo;re a contractor, builder or homeowner, lining up a qualified local
              rater early saves time and avoids the kind of delay that only shows up the week your
              inspection is scheduled.
            </p>
          </div>
        </section>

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
