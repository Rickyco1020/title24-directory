/**
 * How alike the indexable city pages of one county are. Read-only: GET only.
 *
 *   npx tsx scripts/verify-city-overlap.ts --base http://localhost:3000
 *     [--threshold 0.8] [--scope page|main] [--list 15] [--concurrency 8]
 *     [--allow N] [--json out.json]
 *
 * Overlap is the share of five-word phrases two pages have in common: the
 * phrases in both, over the phrases in either (1.0 = identical text). It is
 * measured on the text a reader sees, tags and scripts removed, lower-cased.
 * `--scope page` is the whole document, header and footer included, which is
 * what a crawler compares. `--scope main` is the <main> element alone.
 *
 * Only same-county pairs are compared, and only cities whose page is indexable
 * (answers 200 without a robots noindex). Cities in different counties already
 * differ by their whole county-wide list.
 *
 * It reports by default. Pass --allow N to make it a gate: it then exits 1 when
 * more than N pairs reach the threshold. Exits 1 whenever a city page does not
 * answer 200, and 2 on bad usage.
 */
import { writeFileSync } from 'node:fs'
import { CITIES } from '../lib/california-data'

const TIMEOUT_MS = 60_000
const PHRASE_WORDS = 5

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`)
  return i === -1 ? undefined : process.argv[i + 1]
}

const baseArg = arg('base')
const threshold = Number(arg('threshold') ?? 0.8)
const scope = arg('scope') ?? 'page'
const listed = Number(arg('list') ?? 15)
const concurrency = Number(arg('concurrency') ?? 8)
const allowArg = arg('allow')
const allow = allowArg === undefined ? null : Number(allowArg)
const jsonOut = arg('json')
if (
  !baseArg ||
  !(threshold > 0 && threshold <= 1) ||
  !['page', 'main'].includes(scope) ||
  !Number.isInteger(concurrency) ||
  concurrency < 1 ||
  (allow !== null && (!Number.isInteger(allow) || allow < 0))
) {
  console.error(
    'usage: verify-city-overlap.ts --base <url> [--threshold 0.8] [--scope page|main] [--list 15] [--concurrency 8] [--allow N] [--json file]',
  )
  process.exit(2)
}
const base = new URL(baseArg).origin

async function get(path: string): Promise<{ status: number; body: string }> {
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(base + path, { redirect: 'manual', signal: AbortSignal.timeout(TIMEOUT_MS) })
      return { status: res.status, body: await res.text() }
    } catch (err) {
      // One retry, for a dropped connection only. A wrong answer is never retried.
      if (attempt === 2) return { status: 0, body: String(err) }
    }
  }
}

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' }

/** The words a reader sees, in order. */
function words(html: string): string[] {
  let source = html
  if (scope === 'main') {
    const main = /<main\b[\s\S]*?<\/main>/i.exec(html)
    if (main) source = main[0]
  }
  const text = source
    .replace(/<(script|style|noscript|template)\b[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&#x([0-9a-f]+);/gi, (_, hex: string) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec: string) => String.fromCodePoint(Number(dec)))
    .replace(/&([a-z]+);/gi, (whole, name: string) => ENTITIES[name.toLowerCase()] ?? whole)
    .toLowerCase()
  return text.match(/[a-z0-9]+(?:['’][a-z0-9]+)*/g) ?? []
}

function phrases(tokens: readonly string[]): Set<string> {
  const out = new Set<string>()
  for (let i = 0; i + PHRASE_WORDS <= tokens.length; i++) out.add(tokens.slice(i, i + PHRASE_WORDS).join(' '))
  return out
}

function overlap(a: ReadonlySet<string>, b: ReadonlySet<string>): number {
  let both = 0
  for (const phrase of a) if (b.has(phrase)) both++
  const either = a.size + b.size - both
  return either === 0 ? 1 : both / either
}

const isNoindex = (html: string) =>
  /<meta[^>]+name=["']robots["'][^>]*content=["'][^"']*noindex/i.test(html) ||
  /<meta[^>]+content=["'][^"']*noindex[^"']*["'][^>]*name=["']robots["']/i.test(html)

async function main() {
  type Page = { slug: string; county: string; words: number; phrases: Set<string> }
  const pages: Page[] = []
  const failed: string[] = []
  let noindexed = 0

  const queue = [...CITIES]
  await Promise.all(
    Array.from({ length: concurrency }, async () => {
      for (let city = queue.shift(); city; city = queue.shift()) {
        const { status, body } = await get(`/directory/${city.slug}`)
        if (status !== 200) failed.push(`${city.slug} (${status})`)
        else if (isNoindex(body)) noindexed++
        else {
          const tokens = words(body)
          pages.push({ slug: city.slug, county: city.county, words: tokens.length, phrases: phrases(tokens) })
        }
      }
    }),
  )
  pages.sort((a, b) => a.slug.localeCompare(b.slug))

  const pairs: { a: string; b: string; county: string; overlap: number }[] = []
  for (let i = 0; i < pages.length; i++) {
    for (let j = i + 1; j < pages.length; j++) {
      if (pages[i].county !== pages[j].county) continue
      pairs.push({
        a: pages[i].slug,
        b: pages[j].slug,
        county: pages[i].county,
        overlap: overlap(pages[i].phrases, pages[j].phrases),
      })
    }
  }
  pairs.sort((x, y) => y.overlap - x.overlap || x.a.localeCompare(y.a) || x.b.localeCompare(y.b))

  const over = pairs.filter(p => p.overlap >= threshold)
  const sorted = pairs.map(p => p.overlap).sort((x, y) => x - y)
  const median = sorted.length
    ? sorted.length % 2
      ? sorted[(sorted.length - 1) / 2]
      : (sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2
    : 0
  const wordCounts = pages.map(p => p.words).sort((x, y) => x - y)

  console.log(`base ${base}, scope ${scope}, ${PHRASE_WORDS}-word phrases`)
  console.log(`city pages: ${CITIES.length} requested, ${pages.length} indexable, ${noindexed} noindex, ${failed.length} not 200`)
  if (failed.length) console.log(`  not 200: ${failed.slice(0, 20).join(', ')}${failed.length > 20 ? ' …' : ''}`)
  if (wordCounts.length) {
    console.log(`words per indexable page: min ${wordCounts[0]}, median ${wordCounts[Math.floor(wordCounts.length / 2)]}, max ${wordCounts[wordCounts.length - 1]}`)
  }
  console.log(`same-county pairs: ${pairs.length}`)
  console.log(`pairs at >= ${threshold}: ${over.length}`)
  // A count at one threshold hides pairs sitting just under it.
  const bands = [0.9, 0.8, 0.75, 0.7, 0.6].map(t => `>=${t}: ${pairs.filter(p => p.overlap >= t).length}`)
  console.log(`by band: ${bands.join(', ')}`)
  console.log(`median ${median.toFixed(2)}, highest ${(pairs[0]?.overlap ?? 0).toFixed(2)}`)
  for (const p of pairs.slice(0, listed)) {
    console.log(`  ${p.overlap.toFixed(3)}  ${p.a} / ${p.b}  (${p.county})`)
  }

  if (jsonOut) {
    writeFileSync(
      jsonOut,
      JSON.stringify({ base, scope, threshold, indexable: pages.length, noindexed, failed, median, over: over.length, pairs }, null, 1),
    )
  }

  // A crawl that could not read the pages has measured nothing.
  if (failed.length || pages.length === 0) {
    console.error('FAIL: some city pages did not answer 200')
    process.exit(1)
  }
  if (allow !== null && over.length > allow) {
    console.error(`FAIL: ${over.length} pairs at >= ${threshold} (allowed ${allow})`)
    process.exit(1)
  }
  if (allow !== null) console.log('PASS')
}

main().catch(err => {
  console.error(err)
  process.exit(1)
})
