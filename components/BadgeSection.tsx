import BadgeSnippet from '@/components/BadgeSnippet'
import { badgeSnippets } from '@/lib/badge'

/**
 * The badge offer on a listing's own page. It speaks to the business owner, but
 * most people reading that page are looking for a rater, so it stays quiet.
 */
export default function BadgeSection({ slug }: { slug?: string | null }) {
  // Checked here as well, or a listing without a slug gets a heading over nothing.
  if (!slug || !badgeSnippets(slug)) return null

  return (
    <section id="badge" className="mt-14 max-w-2xl scroll-mt-20 border-t border-rule pt-6">
      <h2 className="text-lg font-bold">Listed here? Grab your badge</h2>
      <p className="mb-5 mt-2 text-sm leading-relaxed">
        If this is your business, paste either version into your own website. It links to this page.
      </p>
      <BadgeSnippet slug={slug} />
    </section>
  )
}
