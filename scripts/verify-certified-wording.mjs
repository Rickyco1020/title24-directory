/**
 * Checks the certified-display rule on every page in the sitemap: the word
 * "certified" appears on a listing only where that listing shows a
 * certification number, and the site's own copy never calls the directory's
 * listings certified. Read-only: it only sends GET requests.
 *
 *   node scripts/verify-certified-wording.mjs --base http://localhost:3000
 *   node scripts/verify-certified-wording.mjs --base https://www.title24directory.com
 *
 * Run it after anything that changes listing descriptions, About text, or copy
 * that points readers at the directory. Guides may still say what the code
 * requires ("a certified rater signs the CF3R"); that is not a claim about a
 * listing, so guide body text is only checked where it links to the directory.
 * A business whose own name contains the word keeps its name.
 */
const arg = process.argv.indexOf('--base')
const base = (arg > 0 ? process.argv[arg + 1] : 'http://localhost:3000').replace(/\/+$/, '')

const CERTIFIED = /\bcertified\b/i
// The label beside a certification number, on a rater page and on a full card.
const NUMBER_CELL = />Certification<\/dt>/

let failures = 0
function check(name, problems, detail = '') {
  if (problems.length) failures++
  console.log(`${problems.length ? 'FAIL' : 'PASS'}  ${name}${detail ? ` (${detail})` : ''}`)
  for (const p of problems.slice(0, 30)) console.log(`      ${p}`)
  if (problems.length > 30) console.log(`      and ${problems.length - 30} more`)
}
const decode = s =>
  s.replace(/&amp;/g, '&').replace(/&#x27;|&#39;|&rsquo;/g, "'").replace(/&quot;|&ldquo;|&rdquo;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
/** Visible text only: no scripts, styles or tags. */
const text = html =>
  decode(html.replace(/<(script|style)\b[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim()
/** A listing card, as opposed to the <article> a guide is wrapped in. */
const CARD = /<article\b(?:(?!<\/article>)[\s\S])*?href="\/directory\/rater\/[\s\S]*?<\/article>/g
const without = (s, name) => (name ? s.split(name).join(' ') : s)
const around = (s, re) => {
  const m = re.exec(s)
  return m ? `"…${s.slice(Math.max(0, m.index - 50), m.index + 60).trim()}…"` : ''
}

async function get(path) {
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(base + path, { signal: AbortSignal.timeout(30_000) })
      return { status: res.status, body: await res.text() }
    } catch (err) {
      if (attempt === 2) return { status: 0, body: String(err) }
    }
  }
}

const sitemap = await get('/sitemap.xml')
const paths = [...sitemap.body.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => new URL(decode(m[1])).pathname)
if (sitemap.status !== 200 || !paths.length) {
  console.error(`${base}/sitemap.xml: status ${sitemap.status}, ${paths.length} URLs`)
  process.exit(2)
}

const pages = new Map()
const queue = [...new Set(paths)]
await Promise.all(
  Array.from({ length: 8 }, async () => {
    while (queue.length) {
      const path = queue.pop()
      pages.set(path, await get(path))
    }
  }),
)
check('every sitemap page loads', [...pages].filter(([, p]) => p.status !== 200).map(([path, p]) => `${path}: ${p.status}`), `${pages.size} pages`)

const isRater = path => path.startsWith('/directory/rater/')
const isGuide = path => /^\/resources\/[^/]+$/.test(path)

// ---- 1. rater pages: "certified" anywhere on the page needs a number on the page
const raterPages = [...pages].filter(([path]) => isRater(path))
let withNumber = 0
const unbacked = []
for (const [path, { body }] of raterPages) {
  const shown = NUMBER_CELL.test(body)
  if (shown) withNumber++
  // Head and structured data count too: they are what a search result shows.
  const head = [...body.matchAll(/<(?:title|script type="application\/ld\+json")[^>]*>([\s\S]*?)<\//g)].map(m => m[1]).join(' ')
  const meta = [...body.matchAll(/<meta[^>]+content="([^"]*)"/g)].map(m => m[1]).join(' ')
  const name = text(/<h1[^>]*>([\s\S]*?)<\/h1>/.exec(body)?.[1] ?? '')
  const all = without(`${text(body)} ${decode(head)} ${decode(meta)}`, name)
  if (CERTIFIED.test(all) && !shown) unbacked.push(`${path}: ${around(all, CERTIFIED)}`)
}
check(
  'no rater page without a certification number says "certified"',
  unbacked,
  `${raterPages.length} rater pages, ${withNumber} show a number, ${raterPages.length - withNumber} do not`,
)

// ---- 2. listing cards on every other page, same rule per card
let cards = 0
const badCards = []
for (const [path, { body }] of pages) {
  if (isRater(path)) continue
  for (const [card] of body.matchAll(CARD)) {
    cards++
    const name = text(/<h3[^>]*>([\s\S]*?)<\/h3>/.exec(card)?.[1] ?? '')
    const words = without(text(card), name)
    if (CERTIFIED.test(words) && !NUMBER_CELL.test(card)) badCards.push(`${path}: ${name}: ${around(words, CERTIFIED)}`)
  }
}
check('no listing card without a certification number says "certified"', badCards, `${cards} cards`)

// ---- 3. the site's own copy does not call the directory's listings certified
const chrome = []
for (const [path, { body }] of pages) {
  const noCards = body.replace(CARD, ' ')
  const footer = /<footer\b[\s\S]*?<\/footer>/.exec(noCards)?.[0] ?? ''
  if (CERTIFIED.test(text(footer))) chrome.push(`${path}: footer ${around(text(footer), CERTIFIED)}`)
  for (const [, h1] of noCards.matchAll(/<h1[^>]*>([\s\S]*?)<\/h1>/g)) {
    // A rater page's h1 is the business name; a guide's is its subject.
    if (!isGuide(path) && !isRater(path) && CERTIFIED.test(text(h1))) chrome.push(`${path}: h1 "${text(h1)}"`)
  }
  // Search-result copy. A guide's description is about its subject, not the listings.
  if (!isGuide(path) && !isRater(path)) {
    const title = /<title>([^<]*)<\/title>/.exec(body)?.[1] ?? ''
    const desc = /<meta name="description" content="([^"]*)"/.exec(body)?.[1] ?? ''
    if (CERTIFIED.test(title) || CERTIFIED.test(desc)) chrome.push(`${path}: title or description "${decode(`${title} | ${desc}`)}"`)
  }
  // Links into the directory, and sentences that send readers there.
  for (const [, label] of noCards.matchAll(/<a\b[^>]*href="\/directory(?!\/rater\/)[^"]*"[^>]*>([\s\S]*?)<\/a>/g)) {
    if (CERTIFIED.test(text(label))) chrome.push(`${path}: link "${text(label)}"`)
  }
  const pitch = /\b(?:search|find|browse)\b[^.?!]{0,40}\bcertified\b[^.?!]{0,90}\bdirectory\b/i
  const main = text(noCards.replace(/<footer\b[\s\S]*?<\/footer>/g, ' '))
  if (pitch.test(main)) chrome.push(`${path}: ${around(main, pitch)}`)
  // City, county, zone and search pages are about the listings from top to bottom,
  // so their intros, counts and FAQs do not get to use the word either.
  if (path.startsWith('/directory') && !isRater(path) && CERTIFIED.test(main)) chrome.push(`${path}: ${around(main, CERTIFIED)}`)
}
check('site copy does not describe the directory\'s listings as certified', chrome, `${pages.size} pages`)

console.log(failures ? `\n${failures} check(s) failed.` : '\nAll checks passed.')
process.exit(failures ? 1 : 0)
