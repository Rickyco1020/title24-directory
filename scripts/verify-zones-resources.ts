// Acceptance crawl for the climate zone pages and the resource guides. Reads
// the rendered HTML and compares it with the data the pages are built from.
//
// Run: npx tsx scripts/verify-zones-resources.ts --base https://www.title24directory.com

import { CONTENTS_MIN_WORDS, FAQ_ID, parseArticle, wordCount } from '../lib/article-text'
import { RESOURCE_DATES } from '../lib/resource-dates'
import { ARTICLES } from '../lib/resources'
import { countyName } from '../lib/california-data'
import { countiesForZone } from '../lib/climate-zones'
import { zoneContent } from '../lib/zone-content'
import { CZ_NUMBERS } from '../lib/zone-map'

const at = process.argv.indexOf('--base')
const BASE = (at < 0 ? 'http://localhost:3000' : process.argv[at + 1]).replace(/\/$/, '')

// PLACE_CARD_LIMIT in lib/rater-counts.ts, which cannot be imported without a database.
const PLACE_CARD_LIMIT = 50

let passed = 0
const failures: string[] = []
function check(name: string, cond: boolean, detail = '') {
  if (cond) passed++
  else failures.push(`${name}${detail ? ` — ${detail.slice(0, 200)}` : ''}`)
}
function same(name: string, actual: unknown, expected: unknown) {
  const [a, e] = [JSON.stringify(actual), JSON.stringify(expected)]
  check(name, a === e, `got ${a}, expected ${e}`)
}

const NAMED: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', nbsp: ' ' }
const decode = (s: string) =>
  s.replace(/&(?:#x([\da-f]+)|#(\d+)|(\w+));/gi, (whole, hex, dec, name) =>
    hex ? String.fromCodePoint(parseInt(hex, 16)) : dec ? String.fromCodePoint(Number(dec)) : (NAMED[name] ?? whole),
  )
/** What a reader sees: scripts and tags removed, entities decoded. */
const visible = (html: string) =>
  decode(html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<!--[\s\S]*?-->/g, '').replace(/<[^>]+>/g, ' '))
    .replace(/\s+/g, ' ')
    .trim()
const squash = (s: string) => s.replace(/\s+/g, ' ').trim()
const all = (html: string, re: RegExp) => [...html.matchAll(re)].map(m => decode(m[1]))
const unique = (list: string[]) => [...new Set(list)]

type Json = Record<string, unknown>
const schemas = (html: string, type: string): Json[] =>
  [...html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)]
    .map(m => JSON.parse(m[1]) as Json)
    .filter(o => o['@type'] === type)

async function page(path: string): Promise<{ html: string; main: string }> {
  const res = await fetch(BASE + path, { redirect: 'manual' })
  check(`${path} is 200`, res.status === 200, `${res.status}`)
  const html = await res.text()
  const main = html.match(/<main[\s\S]*?<\/main>/)?.[0] ?? html
  const canonical = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1]
  check(`${path} canonical`, canonical?.endsWith(path) ?? false, canonical)
  check(`${path} has no missing value`, !/\b(undefined|NaN|\[object Object\])\b/.test(visible(main)))
  return { html, main }
}

async function verifyZone(zone: string) {
  const path = `/directory/zone/${zone}`
  const { main } = await page(path)
  const text = visible(main)
  const { explainer, largestCities } = zoneContent(zone)
  check(`${path} explainer`, explainer.length > 0 && explainer.every(p => text.includes(squash(p))))

  const { full, partial } = countiesForZone(zone)
  same(
    `${path} counties`,
    unique(all(main, /href="\/directory\/county\/([^"#?]+)"/g)).sort(),
    [...full, ...partial].sort(),
  )
  check(`${path} county names`, [...full, ...partial].every(slug => text.includes(countyName(slug))))
  const hrefs = new Set(all(main, /href="\/directory\/([^"/#?]+)"/g))
  check(`${path} largest cities`, largestCities.every(slug => hrefs.has(slug)))

  const total = Number(text.match(/(\d+) raters? covers? counties in climate zone/)?.[1] ?? 0)
  same(`${path} count in the sheet matches the heading`, Number(text.match(/Raters (\d+) Counties/)?.[1]), total)
  const cards = unique(all(main, /href="(\/directory\/rater\/[^"#?]+)"/g))
  same(`${path} cards drawn`, cards.length, Math.min(total, PLACE_CARD_LIMIT))
  const lists = schemas(main, 'ItemList')
  same(`${path} one ItemList when there are cards`, lists.length, cards.length ? 1 : 0)
  if (lists[0]) {
    const items = lists[0].itemListElement as { url: string; name: string }[]
    same(`${path} ItemList length`, lists[0].numberOfItems, cards.length)
    same(`${path} ItemList is the cards, in order`, items.map(i => new URL(i.url).pathname), cards)
    check(`${path} ItemList names are on the page`, items.every(i => text.includes(squash(i.name))))
  }
  return total
}

async function verifyGuide(slug: string) {
  const path = `/resources/${slug}`
  const { main } = await page(path)
  const article = ARTICLES[slug]
  const { faqs = [], related = [], place } = article
  const { published, updated } = RESOURCE_DATES[slug]
  const text = visible(main)

  // Byline and Article schema.
  check(`${path} byline`, text.includes('By Title 24 Directory'))
  const shown = all(main, /<time dateTime="([^"]+)"/gi)
  same(`${path} visible dates`, shown, [published, updated])
  const [schema, ...extra] = schemas(main, 'Article')
  check(`${path} one Article schema`, Boolean(schema) && !extra.length)
  same(`${path} schema dates match the byline`, [schema?.datePublished, schema?.dateModified], shown)
  const author = schema?.author as Json | undefined
  same(`${path} author`, [author?.['@type'], author?.name], ['Organization', 'Title 24 Directory'])
  same(`${path} headline is the H1`, schema?.headline, squash(visible(main.match(/<h1[\s\S]*?<\/h1>/)?.[0] ?? '')))

  // FAQ and FAQPage schema.
  const pages = schemas(main, 'FAQPage')
  same(`${path} FAQPage schema only with FAQs`, pages.length, faqs.length ? 1 : 0)
  same(`${path} FAQ shown only with FAQs`, main.includes(`id="${FAQ_ID}"`), faqs.length > 0)
  if (pages[0]) {
    const inSchema = (pages[0].mainEntity as { name: string; acceptedAnswer: { text: string } }[]).map(q => [
      squash(q.name),
      squash(q.acceptedAnswer.text),
    ])
    const questions = [...main.matchAll(/<dt[^>]*>([\s\S]*?)<\/dt>\s*<dd[^>]*>([\s\S]*?)<\/dd>/g)].map(m => [
      visible(m[1]),
      visible(m[2]),
    ])
    same(`${path} FAQ schema is the visible text`, inSchema, questions)
    same(`${path} FAQ count`, questions.length, faqs.length)
  }

  // Related reading.
  const relatedHtml = main.match(/Related reading<\/h2>([\s\S]*?)<\/section>/)?.[1]
  same(`${path} related section only when set`, relatedHtml !== undefined, related.length > 0)
  same(`${path} related links`, all(relatedHtml ?? '', /href="\/resources\/([^"]+)"/g), related)

  // Closing call to action.
  // Four guides also carry the "Need the report first?" aside, which has data-module.
  const aside = main.match(/<aside (?!data-module)[\s\S]*?<\/aside>/)?.[0] ?? ''
  check(`${path} call to action`, visible(aside).includes('Find a rater in your area'))
  const target = place ? `/directory/${place.kind === 'county' ? 'county/' : ''}${place.slug}` : '/directory'
  same(`${path} call to action links`, all(aside, /href="([^"]+)"/g), place ? [target, '/directory'] : [target])

  // Contents list.
  const contents = main.match(/<nav aria-labelledby[\s\S]*?<\/nav>/)?.[0]
  const wanted = wordCount(article) > CONTENTS_MIN_WORDS
  same(`${path} contents list only over ${CONTENTS_MIN_WORDS} words`, contents !== undefined, wanted)
  if (contents) {
    const ids = [...parseArticle(article.content).sections.map(s => s.id), ...(faqs.length ? [FAQ_ID] : [])]
    same(`${path} contents list`, all(contents, /href="#([^"]+)"/g), ids)
    check(`${path} contents targets exist once`, ids.every(id => main.split(` id="${id}"`).length === 2))
  }
  check(`${path} no raw markup`, !/\*\*|\]\(\/|(^| )##/.test(text))
}

async function main() {
  const totals: string[] = []
  for (const zone of CZ_NUMBERS) totals.push(`${zone}:${await verifyZone(zone)}`)
  for (const slug of Object.keys(ARTICLES)) await verifyGuide(slug)

  const { main: index } = await page('/resources')
  same('/resources links every guide', unique(all(index, /href="\/resources\/([^"]+)"/g)).sort(), Object.keys(ARTICLES).sort())

  const sitemap = await (await fetch(`${BASE}/sitemap.xml`)).text()
  for (const [slug, { updated }] of Object.entries(RESOURCE_DATES)) {
    const entry = sitemap.match(new RegExp(`<loc>[^<]*/resources/${slug}</loc>\\s*<lastmod>([^<]+)`))?.[1]
    check(`sitemap lastmod for ${slug}`, entry?.startsWith(updated) ?? false, entry)
  }
  for (const zone of CZ_NUMBERS) check(`sitemap has zone ${zone}`, sitemap.includes(`/directory/zone/${zone}</loc>`))

  for (const f of failures) console.error(`FAIL ${f}`)
  console.log(`Raters per zone: ${totals.join(' ')}`)
  console.log(`${passed} passed, ${failures.length} failed at ${BASE}`)
  if (failures.length) process.exit(1)
}

void main()
