/**
 * The two "you may need the report before the rater" pointers to T24Studio.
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
 * Both render an <aside data-module="report-first">, which is what the checks
 * count. `noopener` without `noreferrer`, as on /resources, so the referrer
 * survives and the traffic is attributable; that is also why the href carries
 * no tracking parameters.
 */
const T24STUDIO_URL = 'https://t24studio.com'

const MODULE_HEADING = 'Need the report first?'
const MODULE_BODY =
  "A rater verifies what's actually installed — but that happens after the permit, and the permit needs a Title 24 report (CF1R) first. If you don't have yours yet, T24Studio prepares performance-path Title 24 reports for ADUs, homes, and small commercial projects across California."
const MODULE_ANCHOR = 'get a Title 24 report (CF1R) from T24Studio'

const LINE_ANCHOR = 'Need the CF1R before field verification? T24Studio does Title 24 reports'

const linkClass =
  'text-accent underline decoration-accent-rule underline-offset-2 hover:decoration-accent'

/**
 * For resource articles. Deliberately quieter than the "Need a rater for this?"
 * block that closes every article: finding a rater is what this site is for.
 */
export function ReportFirstModule() {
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
    </aside>
  )
}

/** For the rater page: one small line under the contact block. */
export function ReportFirstLine() {
  return (
    <aside data-module="report-first" className="mt-4 text-[0.8rem] leading-relaxed">
      <a href={T24STUDIO_URL} target="_blank" rel="noopener" className={linkClass}>
        {LINE_ANCHOR}
      </a>
    </aside>
  )
}
