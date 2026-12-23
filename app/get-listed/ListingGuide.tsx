import Link from 'next/link'

/**
 * The copy around the Get Listed form: who it is for above it, everything else
 * below, so the form stays near the top of the page.
 *
 * Each claim here describes what the code or /terms does today. If one of these
 * changes, change the sentence with it: updateRaterStatus sends no email and
 * refreshes the listing's own page and the cities it names (county, zone and
 * other city pages wait for their daily window), and nobody checks
 * certifications.
 */

function A({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="text-accent underline decoration-accent-rule underline-offset-2 hover:decoration-accent"
    >
      {children}
    </Link>
  )
}

function Section({ heading, children }: { heading: string; children: React.ReactNode }) {
  return (
    <section className="border-t border-ink pt-6">
      <h2 className="text-lg font-bold">{heading}</h2>
      <div className="mt-3 max-w-[62ch] space-y-4 leading-relaxed">{children}</div>
    </section>
  )
}

const WHO = [
  { role: 'HERS / ECC raters', work: 'You do field verification and sign CF3Rs.' },
  {
    role: 'Commissioning agents',
    work: 'You commission HVAC and mechanical systems in non-residential buildings (NRCX).',
  },
  {
    role: 'Acceptance testers',
    work: 'You test non-residential mechanical, lighting or envelope systems (NRCA).',
  },
  {
    role: 'Air balancing firms',
    work: 'You test, adjust and balance HVAC airflow. If that is all you do, tick only that box.',
  },
]

/** Sits between the page's lead paragraph and the form. */
export function ListingIntro() {
  return (
    <div className="mt-10">
      <Section heading="Who should list">
        <p>This directory covers field services only. List if you do at least one of these:</p>
        <dl className="divide-y divide-rule border-y border-rule">
          {WHO.map(({ role, work }) => (
            <div key={role} className="py-2.5 sm:grid sm:grid-cols-[11rem_1fr] sm:gap-x-4">
              <dt className="font-medium text-ink">{role}</dt>
              <dd>{work}</dd>
            </div>
          ))}
        </dl>
        <p>
          We don&rsquo;t list people who only write CF1R reports or do energy modeling.
        </p>
        <p>
          Everything you enter below is public once the listing is approved, including your name,
          email and phone number.
        </p>
      </Section>
    </div>
  )
}

/** Sits after the form. */
export function ListingDetails() {
  return (
    <div className="mt-16 space-y-12">
      <Section heading="What a listing includes">
        <p>
          Your business gets its own page. It shows your services, contact name, phone, email,
          website, certification number, service area and description. Phone, email and website are
          live links. Optional fields you leave blank don&rsquo;t appear.
        </p>
        <p>A shorter card linking to that page appears in:</p>
        <ul className="list-disc space-y-2 pl-5 marker:text-muted">
          <li>
            <A href="/directory">The directory</A>, which people search by city, county, ZIP code or
            business name and filter by service.
          </li>
          <li>The page for each county you tick.</li>
          <li>
            The page for every city in those counties. Name the cities you work in: a city page
            opens with the raters who name it, then lists the ones covering the whole county in a
            shorter form.
          </li>
          <li>
            The page for each climate zone your counties touch. A zone page shows up to 50 cards.
          </li>
        </ul>
      </Section>

      <Section heading="What happens after you submit">
        <ol className="list-decimal space-y-2 pl-5 marker:text-muted">
          <li>We send a confirmation to the email address you entered.</li>
          <li>
            A person reviews the submission, usually within one to two business days. We may edit it
            for consistency, and we can decline it. We do not check certifications, and a listing is
            not an endorsement. <A href="/terms">The terms</A> cover this in full.
          </li>
          <li>
            If it is approved, your page goes live. No email goes out at that point. To check,
            search the directory for one word of your business name. The cities you name update at
            the same time. County and climate zone pages can take about a day longer.
          </li>
        </ol>
        <p>
          If you can&rsquo;t find it after two business days, <A href="/contact">contact us</A>. To
          correct or remove a listing later, use <A href="/claim">the claim form</A> and include
          your business name. You don&rsquo;t have to give a reason.
        </p>
      </Section>

      <Section heading="Listing is free and stays free">
        <p>
          It costs nothing to submit a listing and nothing to keep it up. There is nothing to buy
          on this site, so nobody can pay to be placed above you. Listings don&rsquo;t expire.
        </p>
      </Section>
    </div>
  )
}
