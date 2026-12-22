import type { Faq } from '@/lib/faqs'
import { faqPageJsonLd } from '@/lib/schema'
import { escapeForJsonLd } from '@/lib/security'

/**
 * Visible questions and answers plus their FAQPage schema, from one array.
 * The two are only ever emitted together, so the schema cannot describe an FAQ
 * the page does not show. Renders nothing for an empty list.
 */
export default function FaqSection({
  faqs,
  heading,
  className = '',
}: {
  faqs: readonly Faq[]
  heading: string
  className?: string
}) {
  if (!faqs.length) return null
  return (
    <section className={className}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: escapeForJsonLd(faqPageJsonLd(faqs)) }} />
      <h2 className="text-lg font-bold">{heading}</h2>
      <dl className="mt-5 max-w-[68ch] space-y-6">
        {faqs.map(({ q, a }) => (
          <div key={q}>
            <dt className="font-semibold text-ink">{q}</dt>
            <dd className="mt-1.5 whitespace-pre-line leading-relaxed">{a}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
