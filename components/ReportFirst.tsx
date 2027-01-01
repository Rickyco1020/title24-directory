/**
 * The "you may need the report before the rater" pointer to T24Studio.
 *
 * This directory covers field verification (the CF3R); T24Studio, which has the
 * same owner, prepares the report that has to exist first (the CF1R). A reader
 * can need both, in that order, so the link is worth having where that question
 * comes up and nowhere else: never in the nav, the footer or a sidebar, and
 * never twice on one page.
 *
 * The copy is approved wording and is kept verbatim, down to the lowercase
 * "get". The strings live in constants so the apostrophes and the em dash
 * survive the JSX escaping rules unchanged.
 *
 * The module renders an <aside data-module="report-first">, which is what the
 * checks count. `noopener` without `noreferrer`, so the referrer survives and
 * the traffic is attributable; that is also why the hrefs carry no tracking
 * parameters.
 *
 * 2026-12-31 (Rick): each guide's module also carries one "Related on
 * T24Studio" link to the T24Studio page on that guide's own subject, so the
 * links reach more than the homepage. The line that sat on every rater page was
 * taken out the same day: the module is on the four guides and nowhere else.
 */
const T24STUDIO_URL = 'https://t24studio.com'

const MODULE_HEADING = 'Need the report first?'
const MODULE_BODY =
  "A rater verifies what's actually installed — but that happens after the permit, and the permit needs a Title 24 report (CF1R) first. If you don't have yours yet, T24Studio prepares performance-path Title 24 reports for ADUs, homes, and small commercial projects across California."
const MODULE_ANCHOR = 'get a Title 24 report (CF1R) from T24Studio'

const RELATED_LABEL = 'Related on T24Studio:'

/** One page per guide, on that guide's subject. The text is the page's own title. */
export const REPORT_FIRST_RELATED: Record<string, { href: string; text: string }> = {
  'what-is-a-cf1r': { href: `${T24STUDIO_URL}/sample-cf1r/`, text: 'Sample CF1R reports' },
  'what-is-a-hers-rater': {
    href: `${T24STUDIO_URL}/hers-ecc-verification/`,
    text: 'HERS testing, ECC verification, and who does it',
  },
  'performance-path-title-24': {
    href: `${T24STUDIO_URL}/how-to-read-cf1r-compliance-margin/`,
    text: 'How to read the compliance margin on a CF1R',
  },
  'title-24-compliance-guide': {
    href: `${T24STUDIO_URL}/title-24-requirements/`,
    text: 'California Title 24 requirements, project by project',
  },
}

const linkClass =
  'text-accent underline decoration-accent-rule underline-offset-2 hover:decoration-accent'

/**
 * For resource articles. Deliberately quieter than the "Need a rater for this?"
 * block that closes every article: finding a rater is what this site is for.
 */
export function ReportFirstModule({ slug }: { slug: string }) {
  const related = REPORT_FIRST_RELATED[slug]
  return (
    <aside
      data-module="report-first"
      className="mt-8 max-w-[68ch] rounded bg-sunk px-4 py-3.5 text-sm leading-relaxed"
    >
      <h3 className="font-bold tracking-normal">{MODULE_HEADING}</h3>
      <p className="mt-1">{MODULE_BODY}</p>
      <p className="mt-2">
        <a href={T24STUDIO_URL} target="_blank" rel="noopener" className={linkClass}>
          {MODULE_ANCHOR}
        </a>
      </p>
      {related && (
        <p className="mt-1">
          {RELATED_LABEL}{' '}
          <a href={related.href} target="_blank" rel="noopener" className={linkClass}>
            {related.text}
          </a>
        </p>
      )}
    </aside>
  )
}
