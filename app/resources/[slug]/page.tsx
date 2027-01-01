import { notFound } from 'next/navigation'
import Link from 'next/link'
import ArticleBody from '@/components/ArticleBody'
import Breadcrumb from '@/components/Breadcrumb'
import FaqSection from '@/components/FaqSection'
import { ReportFirstModule } from '@/components/ReportFirst'
import type { Metadata } from 'next'
import { CONTENTS_LABEL_ID, CONTENTS_MIN_WORDS, FAQ_ID, parseArticle, wordCount } from '@/lib/article-text'
import { cityName, countyName } from '@/lib/california-data'
import { truncateForMeta } from '@/lib/format'
import { formatLegalDate as formatDate } from '@/lib/legal-dates'
import { RESOURCE_DATES } from '@/lib/resource-dates'
import { ARTICLES } from '@/lib/resources'
import type { ArticlePlace } from '@/lib/resources/types'
import { breadcrumbJsonLd } from '@/lib/schema'
import { escapeForJsonLd } from '@/lib/security'
import { absoluteUrl } from '@/lib/site'

const FAQ_HEADING = 'Frequently asked questions'

/** Author and publisher both: the guides are the directory's, not a person's. */
const DIRECTORY = { '@type': 'Organization', name: 'Title 24 Directory', url: absoluteUrl('/') }

// Every guide is known at build time, so any other slug is a 404.
export const dynamicParams = false

export async function generateStaticParams() {
  return Object.keys(ARTICLES).map(slug => ({ slug }))
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const article = ARTICLES[slug]
  if (!article) return {}
  return {
    title: article.seoTitle,
    // Three of the hand-written descriptions ran past Google's snippet length.
    // Truncating here rather than editing the strings keeps the full sentence
    // for the JSON-LD below and holds new articles to the same limit.
    description: truncateForMeta(article.description),
    alternates: { canonical: absoluteUrl(`/resources/${slug}`) },
  }
}

function placeLink(place: ArticlePlace): { href: string; label: string } {
  return place.kind === 'county'
    ? { href: `/directory/county/${place.slug}`, label: `Raters in ${countyName(place.slug)} County` }
    : { href: `/directory/${place.slug}`, label: `Raters in ${cityName(place.slug)}` }
}

export default async function ResourceArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const article = ARTICLES[slug]
  if (!article) notFound()

  const { published, updated } = RESOURCE_DATES[slug]
  const { faqs = [], related = [], sources = [], reportFirst, place } = article
  const text = parseArticle(article.content)
  const contents =
    wordCount(article) > CONTENTS_MIN_WORDS
      ? [...text.sections, ...(faqs.length ? [{ id: FAQ_ID, heading: FAQ_HEADING }] : [])]
      : []
  const local = place && placeLink(place)

  const url = absoluteUrl(`/resources/${slug}`)
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: article.title,
    description: article.description,
    url,
    mainEntityOfPage: { '@type': 'WebPage', '@id': url },
    datePublished: published,
    dateModified: updated,
    author: DIRECTORY,
    publisher: DIRECTORY,
  }

  const breadcrumb = [
    { label: 'Home', href: '/' },
    { label: 'Resources', href: '/resources' },
    { label: article.title },
  ]

  return (
    <div className="mx-auto max-w-3xl px-4 pb-20 pt-12 sm:px-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: escapeForJsonLd(jsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: escapeForJsonLd(breadcrumbJsonLd(breadcrumb)) }} />

      <Breadcrumb items={breadcrumb} />

      <article>
        <header className="border-t border-ink pt-6">
          <div className="flex flex-wrap gap-1.5">
            {article.tags.map(tag => (
              <span key={tag} className="tag">{tag}</span>
            ))}
          </div>
          <h1 className="mt-3 text-[clamp(1.75rem,3.6vw,2.5rem)] font-bold leading-[1.08]">
            {article.title}
          </h1>
          <p className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
            <span>By <span className="font-medium text-ink">Title 24 Directory</span></span>
            <span>Published <time dateTime={published}>{formatDate(published)}</time></span>
            <span>Updated <time dateTime={updated}>{formatDate(updated)}</time></span>
          </p>
          <p className="mt-4 max-w-[62ch] text-[1.02rem] leading-relaxed">{article.description}</p>
        </header>

        {contents.length > 0 && (
          <nav aria-labelledby={CONTENTS_LABEL_ID} className="mt-8 border-y border-rule py-5">
            <p id={CONTENTS_LABEL_ID} className="t-label">On this page</p>
            <ol className="mt-2 text-[0.95rem] leading-snug">
              {contents.map(({ id, heading }) => (
                <li key={id}>
                  <a href={`#${id}`} className="inline-block py-1.5 text-accent underline decoration-accent-rule underline-offset-2 hover:decoration-accent">
                    {heading}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        )}

        <div className="mt-10">
          <ArticleBody
            text={text}
            insert={typeof reportFirst === 'object' ? { ...reportFirst, node: <ReportFirstModule slug={slug} /> } : undefined}
          />
        </div>

        {faqs.length > 0 && (
          <div id={FAQ_ID} className="mt-10 scroll-mt-20">
            {/* The heading is sized to match the article's own H2s. */}
            <FaqSection faqs={faqs} heading={FAQ_HEADING} className="[&>h2]:text-[1.3rem] [&>h2]:leading-snug" />
          </div>
        )}

        {reportFirst === 'end' && <ReportFirstModule slug={slug} />}

        {/* Typed data rather than links in the copy, which stays internal-only
            (see components/ArticleBody.tsx). `data-module` keeps these clicks
            out of the rater counts in ConversionTracking. */}
        {sources.length > 0 && (
          <section data-module="sources" className="mt-12 border-t border-rule pt-6">
            <h2 className="text-base font-bold">Sources</h2>
            <ul className="mt-3 max-w-[68ch] space-y-3 text-sm leading-relaxed">
              {sources.map(source => (
                <li key={source.url}>
                  <a href={source.url} target="_blank" rel="noopener" className="text-accent underline decoration-accent-rule underline-offset-2 hover:decoration-accent">
                    {source.title}
                  </a>
                  {source.note && <span className="block">{source.note}</span>}
                </li>
              ))}
            </ul>
          </section>
        )}
      </article>

      {related.length > 0 && (
        <section className="mt-16">
          <h2 className="text-lg font-bold">Related reading</h2>
          <ul className="mt-4 border-t border-ink">
            {related.map(relatedSlug => (
              <li key={relatedSlug} className="border-b border-rule">
                <Link href={`/resources/${relatedSlug}`} className="group block py-4 transition-colors hover:bg-sunk">
                  <span className="block font-bold leading-snug text-ink transition-colors group-hover:text-accent">
                    {ARTICLES[relatedSlug].title}
                  </span>
                  <span className="mt-1 block max-w-[68ch] text-sm leading-relaxed">
                    {ARTICLES[relatedSlug].description}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <aside className="mt-16 border-t border-ink pt-8">
        <h2 className="text-lg font-bold">Find a rater in your area</h2>
        <p className="mt-2 max-w-[56ch] text-[0.95rem]">
          Search HERS and ECC raters, commissioning agents, and acceptance testers across
          California by city, county, or ZIP.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link href={local?.href ?? '/directory'} className="btn-accent px-5 py-2.5 text-sm">
            {local?.label ?? 'Find a rater'}
          </Link>
          {local && (
            <Link href="/directory" className="btn-quiet px-5 py-2.5 text-sm">
              Search all of California
            </Link>
          )}
        </div>
      </aside>
    </div>
  )
}
