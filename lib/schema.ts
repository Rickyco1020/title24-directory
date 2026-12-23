/** JSON-LD builders shared by more than one page. */
import type { Faq } from '@/lib/faqs'
import type { Rater } from '@/lib/supabase'
import { raterPath } from '@/lib/rater-path'
import { absoluteUrl } from '@/lib/site'

export function faqPageJsonLd(faqs: readonly Faq[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map(({ q, a }) => ({
      '@type': 'Question',
      name: q,
      acceptedAnswer: { '@type': 'Answer', text: a },
    })),
  }
}

/** The visible breadcrumb trail. Google fills in the URL of a last item left without one. */
export function breadcrumbJsonLd(items: readonly { label: string; href?: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map(({ label, href }, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: label,
      item: href ? absoluteUrl(href) : undefined,
    })),
  }
}

/**
 * The rater cards on a page, in the order they are drawn. Pass the array the
 * grid maps over, not the query behind it: a capped or paginated page describes
 * its own cards and nothing else. Callers skip it when no card is rendered.
 */
export function itemListJsonLd(raters: readonly Pick<Rater, 'id' | 'slug' | 'business_name'>[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    numberOfItems: raters.length,
    itemListElement: raters.map((rater, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: rater.business_name,
      url: absoluteUrl(raterPath(rater)),
    })),
  }
}
