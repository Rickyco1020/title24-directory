/**
 * Acceptance crawl for structured data and rater pages. Read-only: GET requests only.
 *
 *   node --no-warnings scripts/verify-schema.ts --base https://www.title24directory.com \
 *     [--rater /directory/rater/<slug>] ... [--concurrency 8]
 *
 * Reads the raw HTML, as a crawler that runs no JavaScript would. Pages are
 * found from the sitemap plus the links between place pages, so cities with no
 * listings are covered too. --rater limits the rater page checks to the given
 * pages and prints a word count for each; the default is every listing.
 * Exits 1 if any check fails, 2 on bad usage.
 *
 * Expected values come from the visible page or from a different page, never
 * from the JSON-LD itself, and a check that compared nothing fails.
 *
 * Schema URLs name the production host whatever --base is, so they are compared
 * by path and fetched from --base.
 */
const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i
const TIMEOUT_MS = 60_000

function args(name: string): string[] {
  return process.argv.flatMap((a, i) => (a === `--${name}` ? [process.argv[i + 1] ?? ''] : []))
}

const baseArg = args('base')[0]
const onlyRaters = args('rater')
const concurrency = Number(args('concurrency')[0] ?? 8)
if (
  !baseArg || !URL.canParse(baseArg) || !Number.isInteger(concurrency) || concurrency < 1 ||
  onlyRaters.some(p => !/^\/directory\/rater\/[^/?#]+$/.test(p))
) {
  console.error('usage: verify-schema.ts --base <url> [--rater /directory/rater/<slug>] ... [--concurrency 8]')
  process.exit(2)
}
const base = new URL(baseArg).origin

// ---- results ---------------------------------------------------------------

const CHECKS = {
  pages: 'pages answer with sound HTML',
  nodes: 'JSON-LD nodes per page type',
  home: 'home WebSite and Organization',
  lists: 'ItemList matches the cards',
  groups: 'city-specific raters come first',
  faqs: 'FAQPage matches the visible FAQ',
  business: "LocalBusiness uses the rater's own site",
  links: 'rater page links',
  headings: 'no heading without content',
  words: 'rater page word count',
} as const
type Check = keyof typeof CHECKS
const results = Object.fromEntries(
  Object.keys(CHECKS).map(k => [k, { compared: 0, problems: [] as string[], detail: '' }]),
) as Record<Check, { compared: number; problems: string[]; detail: string }>

function expect(check: Check, ok: unknown, problem: string): boolean {
  results[check].compared++
  if (!ok) results[check].problems.push(problem)
  return Boolean(ok)
}

const quote = (v: unknown) => {
  const s = JSON.stringify(v) ?? 'nothing'
  return s.length > 90 ? `${s.slice(0, 87)}...` : s
}

// ---- HTML ------------------------------------------------------------------

type El = { tag: string; attrs: Record<string, string>; children: (El | string)[]; parent: El | null }

const VOID = new Set('area base br col embed hr img input link meta source track wbr'.split(' '))
const RAW = new Set(['script', 'style', 'textarea', 'title'])
const NAMED: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0' }

const decode = (s: string) =>
  s.replace(/&(?:#x([0-9a-f]+)|#(\d+)|(\w+));/gi, (all, hex, dec, name) =>
    hex ? String.fromCodePoint(parseInt(hex, 16)) : dec ? String.fromCodePoint(Number(dec)) : (NAMED[name] ?? all),
  )

/** Enough of a parser for the well-formed HTML React writes. Anything else is reported in `errors`. */
function parse(html: string): { root: El; errors: string[] } {
  const root: El = { tag: '#root', attrs: {}, children: [], parent: null }
  const errors: string[] = []
  const token = /<!--[\s\S]*?-->|<![^>]*>|<\/([a-z][\w-]*)\s*>|<([a-z][\w-]*)((?:\s+[^\s=>/]+(?:=(?:"[^"]*"|'[^']*'|[^\s>]*))?)*)\s*(\/?)>/gi
  let at = root
  let last = 0
  const text = (end: number) => {
    if (end > last) at.children.push(decode(html.slice(last, end)))
  }
  for (let m = token.exec(html); m; m = token.exec(html)) {
    text(m.index)
    last = token.lastIndex
    const [, close, open, rawAttrs, selfClosed] = m
    if (close) {
      let el: El | null = at
      while (el && el.tag !== close.toLowerCase()) el = el.parent
      if (el !== at) errors.push(`</${close}> closes ${el ? `past an open <${at.tag}>` : 'nothing'}`)
      if (el?.parent) at = el.parent
    } else if (open) {
      const attrs: Record<string, string> = {}
      for (const a of rawAttrs.matchAll(/([^\s=>/]+)(?:=(?:"([^"]*)"|'([^']*)'|([^\s>]*)))?/g))
        attrs[a[1].toLowerCase()] = decode(a[2] ?? a[3] ?? a[4] ?? '')
      const el: El = { tag: open.toLowerCase(), attrs, children: [], parent: at }
      at.children.push(el)
      if (RAW.has(el.tag)) {
        const end = html.toLowerCase().indexOf(`</${el.tag}`, last)
        if (end === -1) errors.push(`<${el.tag}> is never closed`)
        const stop = end === -1 ? html.length : end
        const raw = html.slice(last, stop)
        el.children.push(el.tag === 'script' || el.tag === 'style' ? raw : decode(raw))
        last = end === -1 ? stop : html.indexOf('>', stop) + 1
        token.lastIndex = last
      } else if (!VOID.has(el.tag) && !selfClosed) at = el
    }
  }
  text(html.length)
  if (at !== root) errors.push(`<${at.tag}> is never closed`)
  return { root, errors }
}

function* walk(el: El): Generator<El> {
  for (const c of el.children) {
    if (typeof c === 'string') continue
    yield c
    yield* walk(c)
  }
}
const all = (el: El, test: (e: El) => boolean) => [...walk(el)].filter(test)
const byTag = (el: El, ...tags: string[]) => all(el, e => tags.includes(e.tag))
const hasClass = (el: El, name: string) => (el.attrs.class ?? '').split(/\s+/).includes(name)
const isHeading = (el: El) => /^h[1-6]$/.test(el.tag)
const isUnseen = (el: El) => ['script', 'style', 'template', 'noscript'].includes(el.tag)
const isHidden = (el: El) => isUnseen(el) || 'hidden' in el.attrs || hasClass(el, 'sr-only') || hasClass(el, 'hidden')

/** Text exactly as written. */
function textOf(el: El): string {
  return el.children.map(c => (typeof c === 'string' ? c : isUnseen(c) ? '' : textOf(c))).join('')
}
/** Visible words. Elements separate words, so two adjacent tags do not run together. */
function wordsOf(el: El, skip: (e: El) => boolean = isHidden): string[] {
  const text = (e: El): string => e.children.map(c => (typeof c === 'string' ? c : skip(c) ? ' ' : ` ${text(c)} `)).join('')
  return text(el).split(/\s+/).filter(w => /[\p{L}\p{N}]/u.test(w))
}
function closest(el: El, ...tags: string[]): El | null {
  let e = el.parent
  while (e && !tags.includes(e.tag)) e = e.parent
  return e
}
/** The element after this one inside the same parent. */
function nextElement(el: El): El | null {
  const siblings = el.parent?.children.filter((c): c is El => typeof c !== 'string') ?? []
  return siblings[siblings.indexOf(el) + 1] ?? null
}

/**
 * Put streamed pieces back where they belong. React cuts a long streamed result
 * into <div hidden id="S:n"> blocks after </main> and leaves <template id="P:n">
 * at each cut, which can fall in the middle of a card.
 */
function rejoin(root: El) {
  const pieces = new Map(byTag(root, 'div').filter(d => /^S:/.test(d.attrs.id ?? '')).map(d => [d.attrs.id.slice(2), d]))
  for (const mark of byTag(root, 'template').filter(t => /^P:/.test(t.attrs.id ?? ''))) {
    const piece = pieces.get(mark.attrs.id.slice(2))
    const into = mark.parent
    if (!piece || !into) continue
    for (const c of piece.children) if (typeof c !== 'string') c.parent = into
    into.children.splice(into.children.indexOf(mark), 1, ...piece.children)
    piece.children = []
  }
}

// ---- pages -----------------------------------------------------------------

type Node = Record<string, unknown>
type Card = { name: string; path: string; serves: string[]; more: boolean; website: string | null; el: El }
type Page = { path: string; status: number; type: string; body: string; root: El; main: El; nodes: Node[]; cards: Card[] }

const fetched = new Map<string, Promise<{ status: number; type: string; body: string }>>()

function get(path: string) {
  const known = fetched.get(path)
  if (known) return known
  const request = (async () => {
    for (let attempt = 1; ; attempt++) {
      try {
        const res = await fetch(new URL(path, base), { redirect: 'manual', signal: AbortSignal.timeout(TIMEOUT_MS) })
        return { status: res.status, type: res.headers.get('content-type') ?? '', body: await res.text() }
      } catch (err) {
        // One retry, for a dropped connection only. A wrong answer is never retried.
        if (attempt === 2) return { status: 0, type: '', body: String(err) }
      }
    }
  })()
  fetched.set(path, request)
  return request
}

async function each<T>(items: Iterable<T>, fn: (item: T) => Promise<void>): Promise<void> {
  const queue = [...items]
  await Promise.all(
    Array.from({ length: Math.min(concurrency, queue.length) }, async () => {
      for (let item = queue.shift(); item !== undefined; item = queue.shift()) await fn(item)
    }),
  )
}

const pathOf = (url: string) => {
  const u = new URL(url, base)
  return u.pathname + u.search
}
const typesOf = (node: Node) => [node['@type']].flat().map(String)
const isObject = (v: unknown): v is Node => typeof v === 'object' && v !== null && !Array.isArray(v)

/** Every rater card on the page, read from the markup in components/RaterCard.tsx. */
function cardsOf(root: El): Card[] {
  return byTag(root, 'article').flatMap(el => {
    const link = byTag(el, 'h3').flatMap(h => byTag(h, 'a'))[0]
    if (!link?.attrs.href?.startsWith('/directory/rater/')) return []
    const serves = byTag(el, 'dt').find(dt => textOf(dt) === 'Serves')
    const coverage = serves ? textOf(nextElement(serves) ?? serves) : ''
    return [{
      name: textOf(link),
      path: link.attrs.href,
      serves: coverage.replace(/ \+\d+ more$/, '').split(', ').filter(Boolean),
      more: / \+\d+ more$/.test(coverage),
      website: byTag(el, 'a').find(a => textOf(a) === 'Website')?.attrs.href ?? null,
      el,
    }]
  })
}

async function load(path: string): Promise<Page | null> {
  const res = await get(path)
  if (!expect('pages', res.status === 200, `${path} answers ${res.status}`)) return null
  const { root, errors } = parse(res.body)
  expect('pages', !errors.length, `${path}: malformed HTML: ${errors.slice(0, 3).join('; ')}`)
  rejoin(root)
  const mains = byTag(root, 'main')
  if (!expect('pages', mains.length === 1, `${path} has ${mains.length} <main> elements`)) return null

  const nodes: Node[] = []
  for (const script of byTag(root, 'script').filter(s => s.attrs.type === 'application/ld+json')) {
    try {
      const data: unknown = JSON.parse(String(script.children[0]))
      const blocks = Array.isArray(data) ? data : [data]
      for (const b of blocks) {
        expect('nodes', isObject(b) && /^https?:\/\/schema\.org\/?$/.test(String(b['@context'])), `${path}: a JSON-LD block has no schema.org @context`)
        nodes.push(...(isObject(b) && Array.isArray(b['@graph']) ? b['@graph'] : [b]))
      }
    } catch (err) {
      expect('nodes', false, `${path}: a JSON-LD block does not parse: ${err}`)
    }
  }

  const cards = cardsOf(root)
  // If RaterCard's markup changes, fail here instead of quietly counting fewer cards.
  const stray = byTag(root, 'a').filter(a => a.attrs.href?.startsWith('/directory/rater/') && !cards.some(c => closest(a, 'article') === c.el))
  if (!path.startsWith('/directory/rater/'))
    expect('lists', !stray.length, `${path}: ${stray.length} rater links outside a recognised card, e.g. ${stray[0]?.attrs.href}`)
  return { path, ...res, root, main: mains[0], nodes, cards }
}

// ---- checks used on more than one page type --------------------------------

function checkNodes(page: Page, wanted: string[]) {
  const got = page.nodes.flatMap(typesOf).sort()
  expect('nodes', got.join() === [...wanted].sort().join(), `${page.path}: has [${got.join(', ')}], expected [${[...wanted].sort().join(', ')}]`)

  const banned: string[] = []
  const scan = (v: unknown) => {
    if (Array.isArray(v)) return v.forEach(scan)
    if (!isObject(v)) return
    banned.push(...typesOf(v).filter(t => /^(Aggregate|Employer)?(Review|Rating)$/.test(t.replace(/^.*[/#:]/, ''))))
    banned.push(...Object.keys(v).filter(k => /^(reviews?|aggregateRating|reviewRating|starRating)$/.test(k)))
    Object.values(v).forEach(scan)
  }
  scan(page.nodes)
  banned.push(...all(page.root, e => /Review|Rating/.test(`${e.attrs.itemtype ?? ''} ${e.attrs.typeof ?? ''}`)).map(e => `${e.tag} microdata`))
  expect('nodes', !banned.length, `${page.path}: review or rating markup: ${banned.join(', ')}`)
}

/** Position 1..n, and a name on each. */
function checkPositions(check: Check, page: Page, node: Node): Node[] {
  const items = Array.isArray(node.itemListElement) ? node.itemListElement.filter(isObject) : []
  const type = typesOf(node).join()
  expect(check, items.length > 0, `${page.path}: ${type} has no elements`)
  const positions = items.map(i => i.position)
  expect(check, positions.every((p, i) => p === i + 1), `${page.path}: ${type} positions are ${quote(positions)}`)
  return items
}

function checkBreadcrumb(page: Page) {
  for (const node of page.nodes.filter(n => typesOf(n).includes('BreadcrumbList'))) {
    const items = checkPositions('nodes', page, node)
    const nav = all(page.main, e => e.tag === 'nav' && e.attrs['aria-label'] === 'Breadcrumb')[0]
    const visible = nav ? byTag(nav, 'li').map(li => textOf(li).replace(/^\//, '')) : []
    expect('nodes', visible.length && visible.join('|') === items.map(i => i.name).join('|'), `${page.path}: BreadcrumbList ${quote(items.map(i => i.name))} but the page shows ${quote(visible)}`)
  }
}

type Entry = { name: string; path: string }

function checkItemList(page: Page, shown: Entry[], what: string, origin: string) {
  const lists = page.nodes.filter(n => typesOf(n).includes('ItemList'))
  expect('lists', shown.length > 0, `${page.path}: draws no ${what}s`)
  if (!expect('lists', lists.length === 1, `${page.path}: ${lists.length} ItemLists for ${shown.length} ${what}s`)) return
  const items = checkPositions('lists', page, lists[0])
  expect('lists', lists[0].numberOfItems === shown.length, `${page.path}: numberOfItems ${quote(lists[0].numberOfItems)}, but ${shown.length} ${what}s are drawn`)
  expect('lists', items.length === shown.length, `${page.path}: ${items.length} elements, but ${shown.length} ${what}s are drawn`)

  const entries = items.map(i => {
    const item = isObject(i.item) ? i.item : {}
    return { name: i.name ?? item.name, url: i.url ?? item.url ?? (typeof i.item === 'string' ? i.item : item['@id']) }
  })
  const off = shown.flatMap((s, n) => {
    const e = entries[n] ?? {}
    const url = typeof e.url === 'string' && URL.canParse(e.url) ? new URL(e.url) : null
    if (e.name !== s.name) return [`#${n + 1} is named ${quote(e.name)}, the ${what} says ${quote(s.name)}`]
    if (!url) return [`#${n + 1} has no absolute URL: ${quote(e.url)}`]
    if (url.origin !== origin) return [`#${n + 1} is on ${url.origin}, the site is ${origin}`]
    if (url.pathname + url.search !== s.path) return [`#${n + 1} points to ${url.pathname}, the ${what} to ${s.path}`]
    return []
  })
  expect('lists', !off.length, `${page.path}: ${off.length} entries differ from the ${what}s: ${off[0]}`)
  const uuids = [...entries.map(e => String(e.url)), ...shown.map(s => s.path)].filter(u => UUID.test(u))
  expect('lists', !uuids.length, `${page.path}: ${uuids.length} UUID URLs, e.g. ${uuids[0]}`)
}

/** The visible questions and answers from components/FaqSection.tsx, or null when the page shows none. */
function visibleFaq(page: Page): { q: string; a: string }[] | null {
  const title = (s: El) => byTag(s, 'h2', 'h3').map(textOf).find(t => /frequently asked|\bfaqs?\b|common questions/i.test(t))
  const sections = byTag(page.main, 'section').filter(s => title(s) && !isHidden(s))
  const questions = sections.flatMap(s => byTag(s, 'dt')).map(dt => ({ q: textOf(dt), a: nextElement(dt)?.tag === 'dd' ? textOf(nextElement(dt)!) : '' }))
  // Catches an FAQ under a heading the pattern above does not know.
  const loose = byTag(page.main, 'dt').filter(dt => /\?\s*$/.test(textOf(dt)) && !sections.includes(closest(dt, 'section')!))
  expect('faqs', !loose.length, `${page.path}: ${loose.length} questions outside a "Frequently asked questions" section`)
  if (sections.length) expect('faqs', questions.length, `${page.path}: FAQ heading with no questions under it`)
  return sections.length ? questions : null
}

/** Returns whether the page shows an FAQ. */
function checkFaq(page: Page): boolean {
  const visible = visibleFaq(page)
  const schema = page.nodes.filter(n => typesOf(n).includes('FAQPage'))
  if (!expect('faqs', schema.length === (visible ? 1 : 0), `${page.path}: ${schema.length} FAQPage nodes, visible FAQ: ${visible ? 'yes' : 'no'}`)) return Boolean(visible)
  if (!visible) return false
  const listed = [schema[0].mainEntity].flat().filter(isObject).map(e => ({ type: e['@type'], q: e.name, a: isObject(e.acceptedAnswer) ? e.acceptedAnswer.text : undefined }))
  expect('faqs', listed.every(e => e.type === 'Question'), `${page.path}: mainEntity holds something other than a Question`)
  expect('faqs', listed.length === visible.length, `${page.path}: ${listed.length} questions in the schema, ${visible.length} on the page`)
  visible.forEach((v, i) => {
    expect('faqs', v.q.trim() && v.a.trim(), `${page.path}: visible question ${i + 1} is incomplete: ${quote(v)}`)
    expect('faqs', listed[i]?.q === v.q, `${page.path}: question ${i + 1} is ${quote(listed[i]?.q)} in the schema, ${quote(v.q)} on the page`)
    expect('faqs', listed[i]?.a === v.a, `${page.path}: answer ${i + 1} is ${quote(listed[i]?.a)} in the schema, ${quote(v.a)} on the page`)
  })
  return true
}

/** Headings, <dt>s and small labels must each have something under them. */
function checkHeadings(page: Page) {
  const headings = all(page.main, isHeading)
  expect('headings', headings.filter(h => h.tag === 'h1').length === 1, `${page.path}: not exactly one h1`)
  for (const h of headings) {
    const scope = closest(h, 'section', 'article', 'aside', 'main')!
    const inScope = [...walk(scope)]
    const after = inScope.slice(inScope.indexOf(h) + 1)
    const end = after.findIndex(e => isHeading(e) && e.tag <= h.tag)
    const until = new Set(end === -1 ? after : after.slice(0, end))
    // Only text sitting directly in an element after the heading; a nested heading is not content.
    const content = [...until].filter(e => !isHidden(e) && !isHeading(e) && !closest(e, 'h1', 'h2', 'h3', 'h4', 'h5', 'h6'))
      .some(e => e.children.some(c => typeof c === 'string' && /[\p{L}\p{N}]/u.test(c)))
    expect('headings', textOf(h).trim() && content, `${page.path}: <${h.tag}> ${quote(textOf(h))} has nothing under it`)
  }
  for (const label of all(page.main, e => e.tag === 'dt' || (e.tag === 'p' && hasClass(e, 't-label')))) {
    const next = nextElement(label)
    expect('headings', textOf(label).trim() && next && wordsOf(next).length, `${page.path}: label ${quote(textOf(label))} has nothing under it`)
  }
}

// ---- the crawl -------------------------------------------------------------

async function main() {
  const started = Date.now()
  console.log(`${base}, concurrency ${concurrency}\n`)

  const sitemap = await get('/sitemap.xml')
  const locs = [...sitemap.body.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => pathOf(decode(m[1])))
  expect('pages', sitemap.status === 200 && locs.length, `/sitemap.xml answers ${sitemap.status} with ${locs.length} URLs`)
  const under = (re: RegExp) => new Set(locs.filter(p => re.test(p)))
  const listed = {
    city: under(/^\/directory\/[^/?]+$/),
    county: under(/^\/directory\/county\/[^/]+$/),
    zone: under(/^\/directory\/zone\/[^/]+$/),
    article: under(/^\/resources\/[^/]+$/),
    rater: under(/^\/directory\/rater\/[^/]+$/),
  }
  for (const [kind, paths] of Object.entries(listed)) expect('pages', paths.size, `no ${kind} pages in the sitemap`)

  const loadAll = async (paths: Iterable<string>) => {
    const out = new Map<string, Page>()
    await each(paths, async p => {
      const page = await load(p)
      if (page) out.set(p, page)
    })
    return out
  }
  const linksFrom = (pages: Iterable<Page>, re: RegExp, within: 'main' | 'root' = 'main') =>
    new Set([...pages].flatMap(p => byTag(p[within], 'a')).map(a => a.attrs.href ?? '').filter(h => re.test(h)))

  // 1. Home.
  const home = await load('/')
  const canonical = home && all(home.root, e => e.tag === 'link' && e.attrs.rel === 'canonical')[0]?.attrs.href
  const origin = canonical && URL.canParse(canonical) ? new URL(canonical).origin : base
  expect('home', canonical, '/ has no canonical link')
  if (home) {
    checkNodes(home, ['WebSite', 'Organization'])
    const site = home.nodes.find(n => typesOf(n).includes('WebSite'))
    const org = home.nodes.find(n => typesOf(n).includes('Organization'))
    const publisher = isObject(site?.publisher) ? site.publisher['@id'] : undefined
    expect('home', typeof publisher === 'string' && publisher === org?.['@id'], `WebSite.publisher @id is ${quote(publisher)}, Organization @id is ${quote(org?.['@id'])}`)
    const logo = isObject(org?.logo) ? (org.logo.url ?? org.logo.contentUrl) : org?.logo
    if (expect('home', typeof logo === 'string' && URL.canParse(logo), `Organization.logo is not an absolute URL: ${quote(logo)}`)) {
      const url = new URL(String(logo))
      const res = await get(url.origin === origin ? url.pathname + url.search : url.href)
      expect('home', res.status === 200 && res.type.startsWith('image/') && res.body.length, `logo ${url.href} answers ${res.status} ${res.type}`)
      results.home.detail = `publisher resolves, logo ${url.pathname} is ${res.type}`
    }
  }

  // 2. Directory: every page of the list, plus one filter.
  const directory = new Map<string, Page>()
  for (let todo = ['/directory', '/directory?page=2']; todo.length; ) {
    for (const [p, page] of await loadAll(todo)) directory.set(p, page)
    // The results are streamed: in the raw HTML the cards and pager come after </main>.
    todo = [...linksFrom(directory.values(), /^\/directory\?page=\d+$/, 'root')].filter(p => !fetched.has(p))
  }
  const roster = new Map([...directory.values()].flatMap(p => p.cards).map(c => [c.path, c]))
  const drawn = [...directory.values()].reduce((n, p) => n + p.cards.length, 0)
  expect('lists', drawn === listed.rater.size && roster.size === drawn, `/directory draws ${drawn} cards (${roster.size} distinct) over ${directory.size} pages; the sitemap has ${listed.rater.size} raters`)
  const filtered = await loadAll(['/directory?type=hers'])
  for (const page of filtered.values())
    expect('lists', Number(textOf(page.root).match(/(\d+) raters? found/)?.[1]) < drawn, `${page.path}: the filter does not narrow the list`)
  for (const page of [...directory.values(), ...filtered.values()]) {
    checkNodes(page, ['ItemList'])
    checkItemList(page, page.cards, 'card', origin)
  }

  // 3. Places. Zones link to every county and counties to every city, listed or not.
  const zones = await loadAll(listed.zone)
  const counties = await loadAll(new Set([...listed.county, ...linksFrom(zones.values(), /^\/directory\/county\/[^/?]+$/)]))
  const cities = await loadAll(new Set([...listed.city, ...linksFrom(counties.values(), /^\/directory\/[^/?]+$/)]))
  const raters = await loadAll(listed.rater)

  let zoneItems = ''
  for (const page of zones.values()) {
    checkNodes(page, ['BreadcrumbList', 'ItemList'])
    checkBreadcrumb(page)
    // A zone page that draws no rater cards lists its counties instead.
    const cells: Entry[] = byTag(page.main, 'ul').filter(ul => hasClass(ul, 'cell-grid')).flatMap(ul => byTag(ul, 'a'))
      .map(a => ({ name: textOf(byTag(a, 'span')[0] ?? a), path: a.attrs.href ?? '' }))
    zoneItems = page.cards.length ? 'raters' : 'counties'
    if (page.cards.length) checkItemList(page, page.cards, 'card', origin)
    else checkItemList(page, cells, 'county cell', origin)
  }

  // A city page has two tiers and counts only the first as its own: the raters
  // who name the city. The county-wide tier is the county page's list, so it is
  // drawn on the city page but left out of the city's count and ItemList.
  const tierOf = (card: Card) => {
    const heading = textOf(byTag(closest(card.el, 'section', 'details') ?? card.el, 'h2')[0] ?? card.el)
    return /^Also serving .+ County$/.test(heading) ? 'county' : /^Serving /.test(heading) ? 'city' : heading
  }

  const empty = { city: 0, county: 0 }
  let cityFaqs = 0
  for (const [kind, pages] of [['county', counties], ['city', cities]] as const) {
    for (const page of pages.values()) {
      const label = kind === 'city' ? 'City-specific raters' : 'Raters'
      const own = kind === 'city' ? page.cards.filter(c => tierOf(c) === 'city') : page.cards
      const cell = byTag(page.main, 'dt').find(dt => textOf(dt) === label)
      const count = cell ? Number(textOf(nextElement(cell) ?? cell)) : NaN
      const capped = /Showing (the first )?\d+/.test(textOf(page.main))
      expect('lists', count === own.length || (capped && count > own.length), `${page.path}: "${label}" says ${count}, ${own.length} such cards drawn`)
      expect('lists', listed[kind].has(page.path) === own.length > 0, `${page.path}: ${own.length} cards of its own, but ${listed[kind].has(page.path) ? 'in' : 'not in'} the sitemap`)
      checkBreadcrumb(page)
      // A city named by enough raters answers a few questions from its own
      // listings (lib/city-faq.ts). No county page does.
      const faq = checkFaq(page)
      if (faq) cityFaqs++
      expect('faqs', !faq || (kind === 'city' && own.length > 0), `${page.path}: an FAQ on a ${kind} page with ${own.length} raters of its own`)
      checkNodes(page, [...(own.length ? ['BreadcrumbList', 'ItemList'] : ['BreadcrumbList']), ...(faq ? ['FAQPage'] : [])])
      if (own.length) checkItemList(page, own, 'card', origin)
      if (!page.cards.length) {
        empty[kind]++
        expect('lists', /No raters listed yet/.test(textOf(page.main)), `${page.path}: no cards and no "No raters listed yet" message`)
      }
    }
  }
  expect('nodes', empty.city, 'no city without raters was found to check')

  // 4. City groups. Which group a rater belongs in is read from the rater's own page.
  const cityLinks = new Map([...raters].map(([p, page]) => [p, linksFrom([page], /^\/directory\/[^/?]+$/)]))
  const namedOn = new Map<string, Set<string>>() // rater -> cities that list it specifically
  let bothGroups = 0
  for (const page of cities.values()) {
    const groups = page.cards.map(tierOf)
    if (!page.cards.length) continue
    const unknown = groups.find(g => g !== 'city' && g !== 'county')
    expect('groups', !unknown, `${page.path}: a card is in neither group, under ${quote(unknown)}`)
    const firstCounty = groups.indexOf('county')
    expect('groups', firstCounty === -1 || groups.lastIndexOf('city') < firstCounty, `${page.path}: a county-wide card comes before a city-specific one`)
    if (firstCounty > 0) bothGroups++
    page.cards.forEach((c, i) => {
      const names = cityLinks.get(c.path)?.has(page.path)
      expect('groups', names === (groups[i] === 'city'), `${page.path}: ${c.path} is in the ${groups[i]} group, but its own page ${names ? 'names' : 'does not name'} this city`)
      if (groups[i] === 'city') namedOn.set(c.path, (namedOn.get(c.path) ?? new Set()).add(page.path))
    })
  }
  expect('groups', bothGroups, 'no city page shows both groups, so their order was never tested')
  results.groups.detail = `${bothGroups} city pages show both groups`

  // 5. Articles.
  const articles = await loadAll(listed.article)
  let articleFaqs = 0
  for (const page of articles.values()) {
    const faq = checkFaq(page)
    if (faq) articleFaqs++
    checkNodes(page, ['Article', 'BreadcrumbList', ...(faq ? ['FAQPage'] : [])])
    checkBreadcrumb(page)
  }

  // 6. Rater pages.
  const wanted = onlyRaters.length ? [...new Set(onlyRaters)] : [...listed.rater]
  for (const [p, page] of await loadAll(wanted.filter(p => !listed.rater.has(p)))) raters.set(p, page)
  const placePath = (pages: Map<string, Page>, re: RegExp) =>
    new Map([...pages.values()].flatMap(p => byTag(p.main, 'a')).filter(a => re.test(a.attrs.href ?? '')).map(a => [textOf(byTag(a, 'span')[0] ?? a), a.attrs.href]))
  const countyPath = placePath(zones, /^\/directory\/county\//)
  const cityPath = placePath(counties, /^\/directory\/[^/?]+$/)
  const internal = new Map<string, string>() // link -> a page it is on
  const counts: [number, string][] = []
  let raterFaqs = 0
  let withSite = 0

  for (const path of wanted) {
    const page = raters.get(path)
    if (!page) continue // already reported by load()
    const faq = checkFaq(page)
    if (faq) raterFaqs++
    checkNodes(page, ['BreadcrumbList', 'LocalBusiness', ...(faq ? ['FAQPage'] : [])])
    checkBreadcrumb(page)
    checkHeadings(page)

    const card = roster.get(path)
    if (!expect('links', card, `${path}: no card on any /directory page to compare with`) || !card) continue
    const hrefs = byTag(page.main, 'a').map(a => a.attrs.href ?? '')

    // The website comes from the card and from the page; both must agree with the schema.
    // The "Need the CF1R" line under the contact block is ours, not the rater's.
    const own = byTag(page.main, 'a').filter(a => closest(a, 'aside')?.attrs['data-module'] !== 'report-first')
    const outside = [...new Set(own.map(a => a.attrs.href ?? '').filter(h => /^https?:/i.test(h) && ![base, origin].includes(new URL(h).origin)))]
    const site = outside[0]
    if (site) withSite++
    expect('business', outside.length <= 1 && (card.website ?? undefined) === site, `${path}: links to ${quote(outside)}, its card to ${quote(card.website)}`)
    const business = page.nodes.find(n => typesOf(n).includes('LocalBusiness'))
    if (expect('business', business, `${path}: no LocalBusiness`) && business) {
      expect('business', business.name === card.name, `${path}: LocalBusiness is named ${quote(business.name)}, the card says ${quote(card.name)}`)
      const sameAs = [business.sameAs ?? []].flat()
      expect('business', business.url === site, `${path}: url is ${quote(business.url)}, the rater's site is ${quote(site)}`)
      expect('business', site ? sameAs.length === 1 && sameAs[0] === site : !('sameAs' in business), `${path}: sameAs is ${quote(business.sameAs)}, the rater's site is ${quote(site)}`)
    }

    // The card names the first four places served, counties first, in stored order.
    const county = card.serves.find(s => s.endsWith(' County'))
    const countyHref = county && countyPath.get(county.replace(/ County$/, ''))
    expect('links', countyHref && hrefs.includes(countyHref), `${path}: no link to its county page ${countyHref ?? `(${quote(county)} has none)`}`)
    const city = card.serves.map(s => cityPath.get(s)).find(Boolean)
    const named = namedOn.get(path) ?? new Set()
    if (city) expect('links', hrefs.includes(city), `${path}: no link to its first city page ${city}`)
    // Four or more counties push the cities off the card; fall back to the city pages naming this rater.
    else if (named.size) expect('links', hrefs.some(h => named.has(h)), `${path}: no link to any of the ${named.size} city pages that name it`)
    for (const a of byTag(page.root, 'a')) {
      const url = a.attrs.href && URL.canParse(a.attrs.href, base) ? new URL(a.attrs.href, base) : null
      if (url && [base, origin].includes(url.origin) && /^\/directory(\/|$)/.test(url.pathname)) internal.set(url.pathname + url.search, path)
    }

    const words = wordsOf(page.main).length
    counts.push([words, path])
    expect('words', words, `${path}: <main> is empty`)
  }
  await each(internal, async ([link, from]) => {
    const { status } = await get(link)
    expect('links', status === 200, `${link} answers ${status}, linked from ${from}`)
  })

  // ---- report ----
  counts.sort((a, b) => a[0] - b[0])
  const at = (i: number) => (counts[i] ? `${counts[i][0]} (${counts[i][1].split('/').pop()})` : 'none')
  results.pages.detail = `home, ${directory.size + filtered.size} directory, ${zones.size} zone, ${counties.size} county, ${cities.size} city, ${articles.size} article, ${raters.size} rater`
  results.nodes.detail = `no review or rating markup, ${empty.city} cities and ${empty.county} counties without raters`
  results.lists.detail = `${drawn} cards over ${directory.size} directory pages; zone lists hold ${zoneItems}`
  results.faqs.detail = `${articleFaqs} of ${articles.size} articles, ${raterFaqs} of ${counts.length} rater pages and ${cityFaqs} of ${cities.size} city pages show an FAQ`
  expect('faqs', articleFaqs + raterFaqs + cityFaqs, 'no page shows an FAQ, so no text was compared')
  results.business.detail = `${withSite} of ${counts.length} rater pages have a website`
  results.links.detail = `${internal.size} distinct /directory links from ${counts.length} rater pages`
  results.headings.detail = `${counts.length} rater pages`
  results.words.detail = `lowest ${at(0)}, median ${at(counts.length >> 1)}, highest ${at(counts.length - 1)}`

  let failed = 0
  for (const [key, name] of Object.entries(CHECKS)) {
    const { compared, problems, detail } = results[key as Check]
    if (!compared) problems.push('nothing was compared')
    console.log(`${problems.length ? 'FAIL' : 'PASS'}  ${name}: ${[detail, `${compared} comparisons`].filter(Boolean).join('; ')}`)
    for (const p of problems.slice(0, 10)) console.log(`        ${p}`)
    if (problems.length > 10) console.log(`        ...and ${problems.length - 10} more`)
    if (problems.length) failed++
  }
  if (onlyRaters.length) for (const [words, path] of counts) console.log(`\n${words} words in <main>: ${path}`)
  const total = Object.keys(CHECKS).length
  console.log(`\n${failed ? `${failed} of ${total} checks FAILED` : `all ${total} checks passed`} in ${((Date.now() - started) / 1000).toFixed(1)}s`)
  process.exitCode = failed ? 1 : 0
}

main().catch(err => {
  console.error(err)
  process.exitCode = 1
})

// Marks this file as a module, so its names do not clash with the other scripts'.
export {}
