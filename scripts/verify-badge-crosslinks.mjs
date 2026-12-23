/**
 * Checks the badge and the Sources blocks on every page in the sitemap, and that
 * no page sends readers to T24Studio: the directory advertises field services
 * only, never CF1R or modeling work. Read-only: it only sends GET requests.
 *
 *   node scripts/verify-badge-crosslinks.mjs --base http://localhost:3000
 *   node scripts/verify-badge-crosslinks.mjs --base https://www.title24directory.com
 *
 * Run it after merging anything that touches the guides or the rater page: the
 * sources are an optional field, so losing one breaks no build.
 */
const arg = process.argv.indexOf('--base')
const base = (arg > 0 ? process.argv[arg + 1] : 'http://localhost:3000').replace(/\/+$/, '')

const SOURCE_GUIDES = ['2025-energy-code-changes', 'hers-vs-ecc-rater', 'how-to-find-cf3r-registry', 'title-24-compliance-guide', 'what-is-a-hers-rater']
const CEC = 'https://www.energy.ca.gov/programs-and-topics/programs/'
const SOURCE_URLS = [
  CEC + 'home-energy-rating-system-hers-program/home-energy-rating-system',
  CEC + 'energy-code-compliance-program/ecc-providers-energy-code-compliance',
]
const BADGE_TEXT = 'Listed in the Title 24 Directory'

let failures = 0
function check(name, problems, detail = '') {
  if (problems.length) failures++
  console.log(`${problems.length ? 'FAIL' : 'PASS'}  ${name}${detail ? ` (${detail})` : ''}`)
  for (const p of problems.slice(0, 5)) console.log(`      ${p}`)
  if (problems.length > 5) console.log(`      and ${problems.length - 5} more`)
}
const unescape = s =>
  s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&amp;/g, '&')
const badges = html =>
  [...html.matchAll(/<code[^>]*>([\s\S]*?)<\/code>/g)].map(m => unescape(m[1])).filter(s => s.startsWith('<a '))

const sitemap = await (await fetch(`${base}/sitemap.xml`)).text()
const paths = [...new Set([...sitemap.matchAll(/<loc>([^<]*)<\/loc>/g)].map(m => new URL(m[1]).pathname))]
const pages = new Map()
const queue = [...paths]
await Promise.all(
  Array.from({ length: 8 }, async () => {
    for (let path; (path = queue.shift()); ) {
      const res = await fetch(base + path)
      const html = await res.text()
      pages.set(path, {
        status: res.status,
        canonical: html.match(/<link rel="canonical" href="([^"]+)"/)?.[1],
        // Scripts go: the React payload in them repeats the page's text.
        html: html.replace(/<script\b[\s\S]*?<\/script>/g, ''),
      })
    }
  }),
)

const guide = slug => `/resources/${slug}`
const raters = paths.filter(p => p.startsWith('/directory/rater/'))
const where = test => paths.filter(p => test(pages.get(p).html))
const differs = (actual, expected) => [
  ...expected.filter(p => !actual.includes(p)).map(p => `missing on ${p}`),
  ...actual.filter(p => !expected.includes(p)).map(p => `unexpected on ${p}`),
]

check('sitemap has pages, including listings', paths.length && raters.length ? [] : ['none found'], `${paths.length} pages, ${raters.length} listings`)
check('every page answers 200', paths.filter(p => pages.get(p).status !== 200))

check(
  'no page links to T24Studio or names it',
  // The contact address on the legal pages is at that domain; it isn't a pitch.
  where(h => /href="https?:\/\/(www\.)?t24studio\.com|t24 ?studio(?!\.com)/i.test(h)),
)

// Same pattern as the query at the end of supabase/009_field_services_descriptions.sql.
const REPORT_WORK =
  /CF-?1R|energy (modeling|analysis)|building modeling|manual j|title[ -]24 (and title 20 )?(energy )?(compliance )?(calculations|reports|documentation|reporting|analysis|consulting)/i
check('no listing advertises CF1R, calculation or modeling work (needs migration 009)', raters.filter(p => REPORT_WORK.test(pages.get(p).html)))

const sourceGuides = SOURCE_GUIDES.map(guide)
check('sources on the 5 guides that carry them, nowhere else', differs(where(h => h.includes('data-module="sources"')), sourceGuides))
check('sources link both CEC pages', sourceGuides.filter(p => !SOURCE_URLS.every(u => pages.get(p)?.html.includes(`href="${u}"`))))

check(
  "badge on every rater page, both versions linking to that page's slug URL",
  raters.filter(p => {
    const { html, canonical } = pages.get(p)
    const found = badges(html)
    return !(
      canonical?.endsWith(p) &&
      !/\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(p) &&
      found.length === 2 &&
      found[0] === `<a href="${canonical}" target="_blank" rel="noopener">${BADGE_TEXT}</a>` &&
      found[1].startsWith(`<a href="${canonical}" target="_blank" rel="noopener"><img src="`)
    )
  }),
)
const getListed = pages.get('/get-listed')?.html ?? ''
const offered = [...getListed.matchAll(/<option value="([^"]+)"/g)].map(m => `/directory/rater/${m[1]}`)
check('/get-listed offers every listing', differs(offered, raters), `${offered.length} offered`)
const image = await fetch(`${base}/badge/listed-in-title-24-directory.png`)
check('badge image is served', image.ok && image.headers.get('content-type') === 'image/png' ? [] : [`status ${image.status}`])

console.log(failures ? `\n${failures} failed` : '\nAll passed')
process.exitCode = failures ? 1 : 0
