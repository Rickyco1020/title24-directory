// Checks on the resource guides and the parser that renders them.
//
// Run: npx tsx lib/article-text.test.ts   (from the repo root)

import { existsSync, readFileSync } from 'node:fs'
import {
  CONTENTS_MIN_WORDS,
  articleLinks,
  isSitePath,
  markupIn,
  parseArticle,
  parseInline,
  unsupportedMarkup,
  wordCount,
} from './article-text'
import { CA_COUNTIES, CITIES } from './california-data'
import { RESOURCE_DATES } from './resource-dates'
import { ARTICLES } from './resources'
import { REPORT_FIRST_RELATED } from '../components/ReportFirst'
import { CZ_NUMBERS } from './zone-map'

let passed = 0
const failures: string[] = []

function check(name: string, cond: boolean, detail = '') {
  if (cond) passed++
  else failures.push(`${name}${detail ? ` — ${detail}` : ''}`)
}
function same(name: string, actual: unknown, expected: unknown) {
  check(name, JSON.stringify(actual) === JSON.stringify(expected), JSON.stringify(actual))
}

const COUNTY_SLUGS = new Set(CA_COUNTIES.map(c => c.slug))
const CITY_SLUGS = new Set(CITIES.map(c => c.slug))

/** True when a root-relative path is a page this site serves. */
function pageExists(path: string): boolean {
  const [clean] = path.split(/[?#]/)
  const parts = clean.split('/').filter(Boolean)
  const [top, second, third] = parts
  if (top === 'resources' && parts.length === 2) return second in ARTICLES
  if (top === 'directory' && second === 'county' && parts.length === 3) return COUNTY_SLUGS.has(third)
  if (top === 'directory' && second === 'zone' && parts.length === 3) return CZ_NUMBERS.includes(third)
  if (top === 'directory' && parts.length === 2) return CITY_SLUGS.has(second)
  return existsSync(`app/${parts.join('/')}${parts.length ? '/' : ''}page.tsx`)
}

// --- The parser --------------------------------------------------------------

const sample = parseArticle(
  'Intro line one\nline two\n\n## First part\n\nBody.\n\n- one\n- two\n\n### Sub\n\n3. three\n4. four\n\n## First part\n\nEnd.',
)
same('text before the first heading is the introduction', sample.intro, [{ type: 'p', text: 'Intro line one line two' }])
same('repeated headings get different ids', sample.sections.map(s => s.id), ['first-part', 'first-part-2'])
same('blocks come out in order', sample.sections[0].blocks.map(b => b.type), ['p', 'ul', 'h3', 'ol'])
same('a numbered list keeps its first number', sample.sections[0].blocks[3], { type: 'ol', start: 3, items: ['three', 'four'] })
same('a heading cannot take the id of the FAQ', parseArticle('## Frequently asked questions').sections[0].id, 'frequently-asked-questions-2')

same('bold', parseInline('a **b** c'), [
  { type: 'text', text: 'a ' },
  { type: 'bold', children: [{ type: 'text', text: 'b' }] },
  { type: 'text', text: ' c' },
])
same('a site link', parseInline('[x](/directory)'), [
  { type: 'link', href: '/directory', children: [{ type: 'text', text: 'x' }] },
])
for (const href of ['https://example.com', '//example.com', '/\\example.com', 'javascript:alert(1)', 'directory']) {
  check(`${href} is not a site path`, !isSitePath(href))
  same(`${href} never becomes a link`, parseInline(`[x](${href})`), [{ type: 'text', text: `[x](${href})` }])
}
same('word count reads markup as text', wordCount({ content: '## Two words\n\n**Three** [more words](/directory) - here' }), 6)
same('word count includes FAQs', wordCount({ content: 'one', faqs: [{ q: 'two', a: 'three four' }] }), 4)
check('a table is reported', unsupportedMarkup('| a | b |').length > 0)
check('an outside link is reported', unsupportedMarkup('[x](https://example.com)').length > 0)
check('supported markup is not reported', unsupportedMarkup('## H\n\n- **a** [b](/directory)\n1. c').length === 0)

// --- The guides --------------------------------------------------------------

const slugs = Object.keys(ARTICLES)
same('every guide has dates and every date has a guide', Object.keys(RESOURCE_DATES).sort(), [...slugs].sort())

const listed = [...readFileSync('app/resources/page.tsx', 'utf8').matchAll(/\{ slug: '([^']+)'/g)].map(m => m[1])
same('/resources lists every guide once', [...listed].sort(), [...slugs].sort())

same(
  'the "Need the report first?" module is on the four agreed guides only',
  slugs.filter(slug => ARTICLES[slug].reportFirst).sort(),
  ['performance-path-title-24', 'title-24-compliance-guide', 'what-is-a-cf1r', 'what-is-a-hers-rater'],
)
same(
  'each of those guides has its own related T24Studio page, and no other guide does',
  Object.keys(REPORT_FIRST_RELATED).sort(),
  slugs.filter(slug => ARTICLES[slug].reportFirst).sort(),
)
check(
  'related T24Studio pages are different https pages on t24studio.com',
  new Set(Object.values(REPORT_FIRST_RELATED).map(r => r.href)).size === Object.keys(REPORT_FIRST_RELATED).length &&
    Object.values(REPORT_FIRST_RELATED).every(r => /^https:\/\/t24studio\.com\/[a-z0-9-]+\/$/.test(r.href)),
)

for (const slug of slugs) {
  const article = ARTICLES[slug]
  const { faqs, related, place, sources, reportFirst } = article
  const text = parseArticle(article.content)
  const dates = RESOURCE_DATES[slug]

  for (const [name, date] of Object.entries(dates ?? {})) {
    check(`${slug}: ${name} is a date`, /^\d{4}-\d{2}-\d{2}$/.test(date) && !Number.isNaN(Date.parse(date)), date)
  }
  check(`${slug}: not updated before it was published`, !dates || dates.updated >= dates.published)
  check(`${slug}: has a title, description and tags`, Boolean(article.title && article.description && article.tags.length))
  check(`${slug}: title and description are plain text`, [article.title, article.seoTitle, article.description].every(s => !markupIn(s).length))

  check(`${slug}: has sections`, text.sections.length > 0)
  const ids = text.sections.map(s => s.id)
  check(`${slug}: heading ids are unique`, new Set(ids).size === ids.length)
  check(`${slug}: no empty section`, text.sections.every(s => s.blocks.length > 0))
  const bad = unsupportedMarkup(article.content)
  check(`${slug}: only supported markup`, !bad.length, bad.join('; '))

  for (const link of articleLinks(article.content)) {
    check(`${slug}: ${link} exists`, pageExists(link))
    check(`${slug}: does not link to itself`, link !== `/resources/${slug}`)
  }

  if (faqs) {
    check(`${slug}: faqs are complete`, faqs.length > 0 && faqs.every(({ q, a }) => q.trim() && a.trim()))
    check(`${slug}: faqs are plain text`, faqs.every(({ q, a }) => !markupIn(q).length && !markupIn(a).length))
    check(`${slug}: no question twice`, new Set(faqs.map(f => f.q)).size === faqs.length)
    check(`${slug}: the body has no FAQ section of its own`, !text.sections.some(s => /^(faqs?|frequently asked)/i.test(s.heading)))
  }
  if (related) {
    check(`${slug}: three different related guides`, related.length === 3 && new Set(related).size === 3)
    check(`${slug}: related guides exist`, related.every(r => r in ARTICLES && r !== slug), related.join(', '))
  }
  if (sources) check(`${slug}: sources are https links`, sources.length > 0 && sources.every(s => s.url.startsWith('https://')))
  if (typeof reportFirst === 'object') {
    // A heading that no longer matches would drop the module without a word.
    check(`${slug}: reportFirst names a heading`, text.sections.some(s => s.heading === reportFirst.afterHeading), reportFirst.afterHeading)
  }
  if (place) {
    check(
      `${slug}: ${place.kind} ${place.slug} exists`,
      (place.kind === 'county' ? COUNTY_SLUGS : CITY_SLUGS).has(place.slug),
    )
  }
}

for (const f of failures) console.error(`FAIL ${f}`)
const long = slugs.filter(slug => wordCount(ARTICLES[slug]) > CONTENTS_MIN_WORDS).length
console.log(`${passed} passed, ${failures.length} failed. ${long} of ${slugs.length} guides are long enough for a contents list.`)
if (failures.length) process.exit(1)
