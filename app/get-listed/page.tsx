import { supabase } from '@/lib/supabase'
import { SLUG_RE } from '@/lib/rater-path'
import BadgePicker from '@/components/BadgePicker'
import GetListedForm from './GetListedForm'
import { ListingDetails, ListingIntro } from './ListingGuide'

// Approvals and admin edits refresh this page themselves. Hourly covers changes
// made straight in the database, like a listing removed on request.
export const revalidate = 3600

/**
 * Every live listing's name and slug. Before migration 007 the column is
 * missing and the query fails, which comes back as an empty list: no slug means
 * no badge, never a badge with a UUID address in it.
 */
async function liveListings(): Promise<{ name: string; slug: string }[]> {
  try {
    const { data } = await supabase
      .from('raters')
      .select('business_name, slug')
      .in('status', ['approved', 'featured'])
      .range(0, 49_999)
      // Without JavaScript, submitting the form renders this page again after the
      // listing is saved. A stalled query must not look like a failed submission.
      .abortSignal(AbortSignal.timeout(5000))
    return (data ?? [])
      .filter(r => SLUG_RE.test(r.slug ?? ''))
      .map(r => ({ name: r.business_name, slug: r.slug }))
  } catch {
    return []
  }
}

export default async function GetListedPage() {
  return (
    <GetListedForm
      intro={<ListingIntro />}
      details={
        <>
          <ListingDetails />
          <section id="badge" className="mt-12 border-t border-ink pt-6">
            <h2 className="text-lg font-bold">Listed here? Grab your badge</h2>
            <p className="mt-3 max-w-[60ch] leading-relaxed">
              Pick your business and paste either version into your website. Each is a plain HTML
              link to your page in this directory.
            </p>
            <div className="mt-5">
              <BadgePicker listings={await liveListings()} />
            </div>
          </section>
        </>
      }
    />
  )
}
