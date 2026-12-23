import Link from 'next/link'
import type { Metadata } from 'next'
import { ARTICLES } from '@/lib/resources'
import { absoluteUrl } from '@/lib/site'

export const metadata: Metadata = {
  title: 'Title 24 Guides & Resources',
  description: 'Free guides and articles about California Title 24: HERS and ECC field verification, the CF1R, CF2R and CF3R, and what the 2025 energy code requires.',
  alternates: { canonical: absoluteUrl('/resources') },
}

/** The reading order, and the line under each title. Titles and tags come from the guides. */
const LIST = [
  { slug: 'adu-title-24-requirements', excerpt: 'Detached, attached or garage conversion: how the energy code treats each kind of ADU, when solar is required, and which HERS tests to expect.' },
  { slug: 'hers-test-cost', excerpt: 'What drives the price of HERS and ECC verification for a changeout, an ADU or a new home, and how to avoid paying for a retest.' },
  { slug: '2025-energy-code-changes', excerpt: 'The 2025 code took effect January 1, 2026. HERS became ECC, heat pumps moved further toward the baseline, and insulation and window minimums got tighter.' },
  { slug: 'what-is-a-hers-rater', excerpt: 'Learn what a HERS Rater does, why the 2025 energy code calls it an ECC rater, and how to find one for your California project.' },
  { slug: 'cf2r-vs-cf3r', excerpt: 'Understanding the difference between CF2R installer certificates and CF3R verifier certificates for Title 24 compliance.' },
  { slug: 'title-24-compliance-guide', excerpt: 'Which projects have to comply, the three documents they need, and who signs each one.' },
  { slug: 'what-is-acceptance-testing', excerpt: 'Title 24 acceptance testing explained: what it covers, when it\'s required, and how to find a certified tester.' },
  { slug: 'hers-vs-ecc-rater', excerpt: 'HERS and ECC raters are the same certified field verifier under two names. Which term applies depends on your permit date, and the person who prepares your CF1R is a different role.' },
  { slug: 'title-24-solar-requirements', excerpt: 'California requires solar PV on most new construction and battery storage on some building types. What Title 24 mandates, how the size is set, and what\'s exempt.' },
  { slug: 'what-is-a-cf1r', excerpt: 'The CF1R is the certificate of compliance for a residential project. Learn what it contains, who prepares it, and how it connects to the CF2R and CF3R.' },
  { slug: 'duct-leakage-testing', excerpt: 'Duct leakage testing is one of the most common HERS requirements. Learn what it measures, when it\'s required, and how to prepare for a clean test.' },
  { slug: 'heat-pump-water-heater-title-24', excerpt: 'Under the 2025 code a heat pump water heater is the baseline for new single-family homes in every climate zone. Replacements follow a different rule.' },
  { slug: 'performance-path-title-24', excerpt: 'How the performance path lets a stronger feature offset a weaker one, and when it is worth it over the prescriptive checklist.' },
  { slug: 'hvac-replacement-hers-rater', excerpt: 'Replacing an HVAC system in California often triggers HERS verification. Learn when it applies and what tests are required.' },
  { slug: 'refrigerant-charge-verification', excerpt: "Under the 2025 code's prescriptive rules, refrigerant charge verification is required for heat pumps in every climate zone. Here is when RCV applies, how raters test it, and what the refrigerant transition means." },
  { slug: 'quality-insulation-installation-qii', excerpt: "QII is a multi-visit rater inspection of your insulation and air sealing before drywall. Learn when it is required, how the stages work, and the common fail points." },
  { slug: 'how-to-find-cf3r-registry', excerpt: "Your installation and verification certificates live in an ECC-Provider registry, not at the CEC. Here is how to get copies and fix missing paperwork at final inspection." },
  { slug: 'hvac-changeout-permit-california', excerpt: "Replacing an AC or furnace in California needs a permit, and the job usually needs duct testing and often refrigerant charge verification. Here is how it works and what skipping it costs." },
  { slug: 'hvac-airflow-fan-efficacy-testing', excerpt: "The airflow and fan watt draw test on ducted cooling systems: what the rater measures, the 2025 pass limits for new and altered systems, and why systems fail." },
  { slug: 'ventilation-range-hood-verification', excerpt: "What a rater checks on a home's ventilation system and kitchen range hood under the 2025 code, how the airflow is measured, and what installers often miss." },
  { slug: 'mechanical-acceptance-testing', excerpt: "The Section 120.5 mechanical acceptance tests one by one, with the NA7 procedure for each, who is allowed to run them and who signs." },
  { slug: 'lighting-controls-acceptance-testing', excerpt: "Daylighting, shut-off, demand response and outdoor lighting control tests: what the technician checks and when an alteration triggers them." },
  { slug: 'title-24-commissioning-requirements', excerpt: "Which nonresidential buildings need commissioning under Section 120.8, the eight required items, and who may do the design review." },
  { slug: 'air-balancing-title-24', excerpt: "What test and balance covers, where the 2025 Energy Code touches airflow, and how balancing differs from acceptance testing and commissioning." },
]

const articles = LIST.map(({ slug, excerpt }) => {
  const { title, tags } = ARTICLES[slug]
  return { slug, title, tags, excerpt }
})

export default function ResourcesPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 pb-20 pt-12 sm:px-6 lg:px-8">
      <h1 className="text-[clamp(1.7rem,3.4vw,2.4rem)] font-bold">Title 24, explained</h1>
      <p className="mt-3 max-w-[60ch] text-[0.98rem] leading-relaxed">
        Guides to California&rsquo;s energy code, written for the people who have to comply with it
        rather than the people who wrote it.
      </p>

      {/* A reading list, not a card grid. These are articles of the same
          kind; identical bordered cards made them look like products to choose
          between. */}
      <ul className="mt-10 border-t border-ink">
        {articles.map(article => (
          <li key={article.slug} className="border-b border-rule">
            <Link
              href={`/resources/${article.slug}`}
              className="group flex flex-wrap items-baseline gap-x-6 gap-y-2 py-5 transition-colors hover:bg-sunk sm:flex-nowrap"
            >
              <span className="flex w-[8.5rem] shrink-0 flex-wrap gap-1.5 pt-0.5">
                {article.tags.map(tag => (
                  <span key={tag} className="tag">{tag}</span>
                ))}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block max-w-[58ch] text-[1.05rem] font-bold leading-snug text-ink transition-colors group-hover:text-accent">
                  {article.title}
                </span>
                <span className="mt-1.5 block max-w-[68ch] text-sm leading-relaxed">
                  {article.excerpt}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>

      <aside className="mt-14 border-t border-ink pt-8">
        <h2 className="text-lg font-bold">Ready to find someone?</h2>
        <p className="mt-2 max-w-[56ch] text-[0.95rem]">
          Search the directory by city, county or ZIP.
        </p>
        <Link href="/directory" className="btn-accent mt-5 inline-block px-5 py-2.5 text-sm">
          Find a rater
        </Link>
      </aside>
    </div>
  )
}
