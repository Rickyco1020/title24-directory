/**
 * About text and FAQs for listings: check the data file, write the migration.
 *
 * WHY THIS EXISTS
 * ---------------
 * Rater pages have an About section and an FAQ section (migration 008) that
 * stay hidden until `raters.about` and `raters.faqs` are filled. The text has to
 * come from the business. scripts/data/rater-content-2026-12-22.json has an
 * entry for every listing. Where a firm's own website said enough, the entry
 * holds text written only from that website, the pages it came from and, for
 * every sentence, the words on the page that back it. Where it did not, the
 * entry holds one line saying why and no text.
 *
 * Notes about individual businesses (what a reviewer should look at, drafts
 * that were held back) are deliberately not in this repository, which is
 * public. They sit with the seed data and the link report, outside it.
 *
 * This script is the gate between that file and the database:
 *
 *   check   every rule below holds for every listing in the file. Exits
 *           non-zero on the first run that finds a problem.
 *   sql     runs the same checks, then writes the migration. The migration is
 *           never edited by hand: change the data file and run this again.
 *   live    fetches each source page again and reports which quotes are still
 *           on it. REPORT ONLY, never fatal: sites change, block scripts, or
 *           draw their text with JavaScript, and none of that is an error here.
 *
 * THE RULES `check` ENFORCES
 * --------------------------
 *   - Every source page is on the listing's own website (or on a domain the
 *     entry names in `source_domains`, for a site that redirects).
 *   - Every sentence of the About and every FAQ answer is covered by at least
 *     one evidence item, and no evidence item points at text that is not there.
 *   - Field services only: nothing about CF1R reports, Title 24 calculations,
 *     energy modeling, load calculations, plan review, design or permits.
 *   - No phone numbers, emails, web addresses, prices or licence numbers in the
 *     text, and no phone numbers, emails or street addresses in the quotes.
 *   - CalCERTS is never presented as a current credential or registry, even
 *     where the firm's own site still says so. Naming the changeover
 *     ("CalCERTS-to-CHEERS") is allowed.
 *   - "Certified", "certification", "certificate" and "accredited" appear only
 *     for a listing whose page shows a certification number a visitor can look
 *     up. An entry says so with `shows_certification_number`; without it the
 *     wording is refused. The site checks nobody's credentials.
 *   - A listing marked `publish` has About text; one that is not has a reason
 *     in `held` and carries no text.
 *
 * What it cannot check is whether a quote really is on the firm's site, and
 * whether the sentence says what the quote says. `live` helps with the first.
 * The second is a person reading the file.
 *
 * USAGE
 * -----
 *   npx tsx scripts/rater-content.ts check
 *   npx tsx scripts/rater-content.ts sql
 *   npx tsx scripts/rater-content.ts live [--only <listing id>]
 *
 * No database access and no keys. Nothing here writes to Supabase.
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const DATA = join(ROOT, 'scripts/data/rater-content-2026-12-22.json')
const SQL = join(ROOT, 'supabase/012_rater_about_faqs_content.sql')

type Faq = { q: string; a: string }
/** One sentence of the About, or one FAQ answer, and the words on the firm's site that back it. */
type Evidence = { claim: string; quotes: { quote: string; url: string }[] }
type Published = {
  id: string
  business_name: string
  website: string
  publish: true
  /**
   * The listing's page shows a certification number. Read from the live listing
   * pages on 2026-12-23: read them again before relying on it, because a number
   * can be added or removed after that. Absent means no number.
   */
  shows_certification_number?: true
  /** Another domain the listed website sends visitors to. Almost always absent. */
  source_domains?: string[]
  source_urls: string[]
  about: string
  faqs: Faq[]
  evidence: Evidence[]
}
/** A listing with no text, and the one-line reason why. */
type Held = { id: string; business_name: string; website: string | null; publish: false; held: string }
type Listing = Published | Held
type DataFile = { fetched: string; listings: Listing[] }

const data = JSON.parse(readFileSync(DATA, 'utf8')) as DataFile

// ---- checks ----------------------------------------------------------------

const squash = (s: string) => s.replace(/\s+/g, ' ').trim()
const host = (url: string) => new URL(url).hostname.toLowerCase().replace(/^www\./, '')

/** Services the directory does not advertise. Same list migration 009 removed from descriptions. */
const OUT_OF_SCOPE: [RegExp, string][] = [
  [/\bcf-?1r\b/i, 'CF1R'],
  [/title[- ]?24 (energy )?(calc|report|compliance report|compliance doc|documentation|consult|analysis|model|energy report|energy calc|plan)/i, 'Title 24 calculations, reports or consulting'],
  [/\benergy (model|calculation|calc\b|analysis|compliance report|compliance doc|report|consult)/i, 'energy modeling, calculations or reports'],
  [/\bmanual [jsd]\b/i, 'Manual J/S/D'],
  [/\bload calc/i, 'load calculations'],
  [/\bplan (review|check)/i, 'plan review'],
  [/utility allowance/i, 'utility allowance calculations'],
  [/\b(hvac|duct|mechanical|system) design/i, 'design services'],
  [/permit (expedit|pull|running|service)|pull(s|ing)? (the )?permit/i, 'permit services'],
  [/\bsolar (design|sales|install|panel)/i, 'solar'],
  [/compliance (report|documentation|document\b)/i, 'compliance reports'],
]
const PRIVATE: [RegExp, string][] = [
  [/[\w.+-]+@[\w-]+\.[a-z]{2,}/i, 'an email address'],
  [/\(?\b\d{3}\)?[-. ]\d{3}[-. ]\d{4}\b/, 'a phone number'],
  [/https?:\/\/|www\.|\b[\w-]+\.(com|net|org|us|biz)\b/i, 'a web address'],
  [/\$\s?\d/, 'a price'],
  [/\b(lic(ense|ence)?\.? ?(no\.?|number|#)|cslb ?#)/i, 'a licence number'],
]
/** CalCERTS in any of the spellings firms use: CalCerts, CalCERT, Cal-CERTS, CALCERTS. */
const CALCERTS = /cal\s*-?\s*certs?/i
/** Naming the move from CalCERTS to CHEERS is not a claim to hold a CalCERTS credential. */
const CALCERTS_CHANGEOVER = /calcerts-to-cheers/gi
/** Certified, certification, certificate, certifying, accredited, with any prefix such as "CHEERS-". */
const CERTIFIED = /\b[\w-]*(?:certif|accredit)\w*/i
/** Cut from quotes and replaced with [phone number] or [street address]. */
const QUOTE_PRIVATE: [RegExp, string][] = [
  [/[\w.+-]+@[\w-]+\.[a-z]{2,}/i, 'an email address'],
  [/\(?\b\d{3}\)?[-. ]\d{3}[-. ]\d{4}\b/, 'a phone number'],
  [
    /\b\d{1,3}-?\d{0,5}\s(?:[NSEW]\.?\s)?(?:[A-Z0-9][A-Za-z0-9'.]*\s){1,4}(?:St|Street|Ave|Avenue|Blvd|Boulevard|Road|Rd|Drive|Dr|Way|Lane|Ln|Court|Ct|Pkwy|Parkway|Hwy|Highway|Place|Pl|Circle|Cir|Freeway)\b/,
    'a street address',
  ],
]
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/

function problemsWith(l: Listing): string[] {
  const out: string[] = []
  const say = (p: string) => out.push(p)
  if (!UUID.test(l.id)) say('id is not a UUID')

  if (!l.publish) {
    if (!l.held?.trim()) say('held back with no reason')
    if ('about' in l || 'faqs' in l || 'evidence' in l) say('held back but carries text: text for a held listing stays out of this file')
    return out
  }
  if ('held' in l) say('published but has a held reason')
  const about = l.about?.trim() ?? ''
  if (!about) say('no About text')
  if (l.faqs.length > 5) say('more than five FAQs')
  if (new Set(l.faqs.map(f => squash(f.q).toLowerCase())).size < l.faqs.length) say('the same FAQ question twice')
  for (const f of l.faqs) if (!f.q?.trim() || !f.a?.trim()) say('an FAQ is missing its question or answer')

  // Sources: the firm's own site, nothing else.
  if (!l.website) say('has text but the listing has no website to source it from')
  if (!l.source_urls.length) say('no source_urls')
  const own = new Set([...(l.website ? [host(l.website)] : []), ...(l.source_domains ?? [])])
  const cited = l.evidence.flatMap(e => e.quotes.map(q => q.url))
  for (const url of new Set([...l.source_urls, ...cited])) {
    let h = ''
    try {
      h = host(url)
    } catch {
      say(`not a URL: ${url}`)
      continue
    }
    if (!own.has(h)) say(`source is not the firm's own website: ${url}`)
  }
  for (const url of new Set(cited)) if (!l.source_urls.includes(url)) say(`evidence cites a page missing from source_urls: ${url}`)

  // Every sentence is covered: mark where each claim sits in the About and in
  // each answer, and nothing but spaces may be left unmarked.
  const units = [about, ...l.faqs.map(f => f.a)].map(squash)
  const covered = units.map(u => new Array<boolean>(u.length).fill(false))
  for (const e of l.evidence) {
    const claim = squash(e.claim)
    if (!e.quotes.length) say(`no quote for: "${claim.slice(0, 80)}"`)
    for (const q of e.quotes) {
      if (squash(q.quote).split(' ').length < 3) say(`quote too short to show anything: "${q.quote}"`)
      // A quote is the site's own words, but this file is public: contact details are cut out of it.
      for (const [pattern, label] of QUOTE_PRIVATE) if (pattern.test(q.quote)) say(`quote contains ${label}: "${q.quote}"`)
    }
    let found = false
    units.forEach((u, i) => {
      for (let at = claim ? u.indexOf(claim) : -1; at !== -1; at = u.indexOf(claim, at + 1)) {
        found = true
        covered[i].fill(true, at, at + claim.length)
      }
    })
    if (!found) say(`evidence for a sentence that is not in the text: "${claim.slice(0, 80)}"`)
  }
  units.forEach((u, i) => {
    const rest = squash([...u].map((ch, at) => (covered[i][at] ? ' ' : ch)).join(''))
    if (rest) say(`no evidence for: "${rest.slice(0, 100)}"`)
  })

  const text = [about, ...l.faqs.flatMap(f => [f.q, f.a])].join('\n')
  // A firm called "Energy Consult" is not advertising energy consulting by being
  // named, and "United Mechanical designs" is the firm's name and a verb.
  const shortName = l.business_name.split(/,|\s+(?:inc|llc|dba)\b/i)[0].trim()
  const withoutName = text.split(l.business_name).join(' ').split(shortName).join(' ')
  for (const [pattern, label] of OUT_OF_SCOPE) {
    const m = withoutName.match(pattern)
    if (m) say(`advertises ${label}: "${m[0]}"`)
  }
  for (const [pattern, label] of PRIVATE) {
    const m = text.match(pattern)
    if (m) say(`contains ${label}: "${m[0]}"`)
  }
  // The firm's site may still say it: the page would publish it as today's credential.
  const calcerts = text.replace(CALCERTS_CHANGEOVER, ' ').match(CALCERTS)
  if (calcerts) say(`presents CalCERTS as a current credential or registry: "${calcerts[0]}"`)
  if ('shows_certification_number' in l && l.shows_certification_number !== true) {
    say('shows_certification_number must be true or left out')
  }
  // The business name is left out, so a firm called "Certified Air Balance" is not caught by its name.
  if (!l.shows_certification_number) {
    const m = withoutName.match(CERTIFIED)
    if (m) say(`says "${m[0]}" but the listing shows no certification number`)
  }
  if (/\u2014/.test(text)) say('contains an em dash')
  if (text.includes('$t24j$')) say('contains the migration quoting tag')
  return out
}

function check(): boolean {
  const ids = new Set<string>()
  let bad = 0
  for (const l of data.listings) {
    const problems = problemsWith(l)
    if (ids.has(l.id)) problems.push('listed twice')
    ids.add(l.id)
    if (!problems.length) continue
    bad++
    console.log(`\n${l.business_name} (${l.id})`)
    for (const p of problems) console.log(`  - ${p}`)
  }

  const words = (s: string) => squash(s).split(' ').filter(Boolean).length
  const published = data.listings.filter((l): l is Published => l.publish)
  const added = published
    .map(l => words(l.about) + l.faqs.reduce((n, f) => n + words(f.q) + words(f.a), 0))
    .sort((a, b) => a - b)
  console.log(
    `\n${data.listings.length} listings. ${published.length} to publish, ` +
      `${published.filter(l => l.faqs.length).length} of them with FAQs. ` +
      `Words added per published page: median ${added[Math.floor(added.length / 2)] ?? 0}, ` +
      `lowest ${added[0] ?? 0}, highest ${added.at(-1) ?? 0}.`,
  )
  const reasons = new Map<string, number>()
  for (const l of data.listings) if (!l.publish) reasons.set(l.held, (reasons.get(l.held) ?? 0) + 1)
  console.log(`${data.listings.length - published.length} held back:`)
  for (const [reason, n] of [...reasons].sort((a, b) => b[1] - a[1])) console.log(`  ${n}  ${reason}`)
  console.log(bad ? `\nFAIL: ${bad} listing(s) with problems.` : '\nPASS')
  return bad === 0
}

// ---- migration -------------------------------------------------------------

const Q = '$t24j$'
const quoted = (s: string) => `${Q}${s}${Q}`

function sql(): string {
  const rows = data.listings.filter((l): l is Published => l.publish)
  const values = rows
    .map(l => {
      const faqs = l.faqs.length
        ? quoted(JSON.stringify(l.faqs.map(f => ({ q: squash(f.q), a: squash(f.a) }))))
        : 'NULL'
      // Paragraph breaks are kept; everything else is one space.
      const about = l.about.split(/\n\s*\n/).map(squash).filter(Boolean).join('\n\n')
      return `  -- ${l.business_name}\n  -- ${l.source_urls.join('\n  -- ')}\n  ('${l.id}', ${quoted(about)}, ${faqs})`
    })
    .join(',\n')

  return `-- title24directory.com — About text and FAQs for ${rows.length} listings
--
-- GENERATED by scripts/rater-content.ts from
-- scripts/data/rater-content-2026-12-22.json. Do not edit this file: change the
-- data file and run \`npx tsx scripts/rater-content.ts sql\`.
--
-- Fills raters.about and raters.faqs (migration 008) and nothing else. No new
-- columns, no change to any other field.
--
-- WHERE THE TEXT COMES FROM. Each listing's text was written only from that
-- firm's own website, fetched ${data.fetched}. The pages used are named above each
-- row, and the data file holds, for every sentence, the words on the page that
-- back it. It was not written from the business name, and a listing whose site
-- said too little is left out rather than padded: ${data.listings.length - rows.length} of ${data.listings.length} are not here.
-- The text describes field services only, in line with migration 009.
--
-- A listing that already has About or FAQ text is skipped, so this never
-- overwrites what a business sent in, and it is safe to run twice. A listing
-- that has since been removed is skipped too.
--
-- Needs migration 008. Rater pages are cached for a day, so the text can take
-- that long to show.
--
-- To undo, run the UPDATE again with the SET line changed to
--   SET about = NULL, faqs = NULL
-- and the last two lines of the WHERE changed to
--   AND r.about = c.about
-- which clears only the rows that still hold exactly this text.

BEGIN;

UPDATE raters AS r
   SET about = c.about,
       faqs = c.faqs::jsonb
  FROM (VALUES
${values}
  ) AS c(id, about, faqs)
 WHERE r.id = c.id::uuid
   AND r.about IS NULL
   AND r.faqs IS NULL;

COMMIT;

-- verification ---------------------------------------------------------------
-- Expect on the first run: with_about = ${rows.length}, with_faqs = ${rows.filter(l => l.faqs.length).length}
-- (lower if a listing was removed, higher if a business has sent text of its own).
SELECT count(about) AS with_about, count(faqs) AS with_faqs FROM raters;

-- Expect: no rows. Anything listed has an FAQ entry the page will not show.
SELECT r.id, r.business_name
  FROM raters r, jsonb_array_elements(r.faqs) AS f
 WHERE coalesce(btrim(f->>'q'), '') = '' OR coalesce(btrim(f->>'a'), '') = '';
`
}

// ---- live ------------------------------------------------------------------

// Spaces are dropped altogether: where a page breaks a sentence across tags,
// "CalCERTS</b>, which" and "CalCERTS, which" must still compare equal.
const plain = (html: string) =>
  squash(
    html
      .replace(/<(script|style|noscript)[\s\S]*?<\/\1>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/&nbsp;|&#160;/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/&#39;|&apos;|&rsquo;|&#8217;|\u2019/g, "'")
      .replace(/&quot;|&ldquo;|&rdquo;|&#8220;|&#8221;|[\u201c\u201d]/g, '"')
      .replace(/&ndash;|&mdash;|&#8211;|&#8212;|[\u2013\u2014]/g, '-'),
  )
    .toLowerCase()
    .replace(/\s+/g, '')

/** One listing: fetch its source pages, say which quotes are still on them. */
async function recheck(l: Published) {
  const quotes = l.evidence.flatMap(e => e.quotes)
  const pages = new Map<string, string | null>()
  for (const url of new Set(quotes.map(q => q.url))) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(20_000), redirect: 'follow' })
      pages.set(url, res.ok ? plain(await res.text()) : null)
    } catch {
      pages.set(url, null)
    }
  }
  const result = { found: 0, unread: 0, lines: [] as string[] }
  const gone: string[] = []
  for (const q of quotes) {
    const page = pages.get(q.url)
    if (page == null) result.unread++
    else if (
      // Where contact details were cut out, each piece either side must be there.
      q.quote.split(/\[(?:phone number|street address)\]/).map(plain).filter(Boolean).every(part => page.includes(part))
    )
      result.found++
    else gone.push(`"${q.quote}" on ${q.url}`)
  }
  const unreadable = [...pages].filter(([, text]) => text == null).map(([url]) => url)
  if (gone.length || unreadable.length) {
    result.lines.push(`\n${l.business_name} (${l.id})`)
    for (const u of unreadable) result.lines.push(`  could not read ${u}`)
    for (const g of gone) result.lines.push(`  not on the page now: ${g}`)
  }
  return { ...result, missing: gone.length }
}

async function live(only?: string) {
  const listings = data.listings.filter((l): l is Published => l.publish && (!only || l.id === only))
  let found = 0
  let missing = 0
  let unread = 0
  // Six firms at a time. Each firm's own pages are still fetched one after another.
  for (let at = 0; at < listings.length; at += 6) {
    for (const r of await Promise.all(listings.slice(at, at + 6).map(recheck))) {
      found += r.found
      missing += r.missing
      unread += r.unread
      for (const line of r.lines) console.log(line)
    }
  }
  console.log(`\nQuotes found ${found}, not found ${missing}, on pages that could not be read ${unread}.`)
  console.log('A quote that is not found may sit in text the page draws with JavaScript. Open the page before changing anything.')
}

// ---- main ------------------------------------------------------------------

const [command, ...rest] = process.argv.slice(2)
if (command === 'check') {
  process.exit(check() ? 0 : 1)
} else if (command === 'sql') {
  if (!check()) {
    console.log('Migration not written.')
    process.exit(1)
  }
  writeFileSync(SQL, sql())
  console.log(`Wrote ${SQL}`)
} else if (command === 'live') {
  const at = rest.indexOf('--only')
  await live(at === -1 ? undefined : rest[at + 1])
} else {
  console.log('Usage: npx tsx scripts/rater-content.ts check | sql | live [--only <listing id>]')
  process.exit(1)
}
