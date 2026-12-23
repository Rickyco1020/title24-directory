/**
 * Pure parsing for resource article text: blocks, heading ids, links and the
 * word count. The page, its table of contents and lib/article-text.test.ts all
 * read an article through here, so an anchor cannot point at an id the body
 * does not have. The markup itself is documented in components/ArticleBody.tsx.
 */
import { slugify } from '@/lib/california-data'
import type { Article } from '@/lib/resources/types'

export type Block =
  | { type: 'p' | 'h3'; text: string }
  | { type: 'ul'; items: string[] }
  | { type: 'ol'; start: number; items: string[] }

export type Section = { id: string; heading: string; blocks: Block[] }

export type ArticleText = {
  /** Whatever comes before the first `## `. */
  intro: Block[]
  sections: Section[]
}

export type Inline =
  | { type: 'text'; text: string }
  | { type: 'bold'; children: Inline[] }
  | { type: 'link'; href: string; children: Inline[] }

/** Id of the element wrapped around the FAQ, which the contents list links to. */
export const FAQ_ID = 'frequently-asked-questions'

/** Articles longer than this many words get a table of contents. */
export const CONTENTS_MIN_WORDS = 900

/** Id of the label that names the contents list. */
export const CONTENTS_LABEL_ID = 'on-this-page'

/** Ids the page and the layout already use, so no heading may take them. */
const RESERVED_IDS = [FAQ_ID, CONTENTS_LABEL_ID, 'main']

export function parseArticle(content: string): ArticleText {
  const intro: Block[] = []
  const sections: Section[] = []
  const ids = new Set(RESERVED_IDS)
  let blocks = intro
  // True while a plain line continues the paragraph or list item above it.
  let open = false

  for (const raw of content.split('\n')) {
    const line = raw.trim()
    const last = blocks.at(-1)
    let m: RegExpMatchArray | null

    if (!line) {
      open = false
    } else if ((m = line.match(/^## +(.+)$/))) {
      blocks = []
      sections.push({ id: headingId(m[1], ids), heading: m[1], blocks })
      open = false
    } else if ((m = line.match(/^### +(.+)$/))) {
      blocks.push({ type: 'h3', text: m[1] })
      open = false
    } else if ((m = line.match(/^- +(.+)$/))) {
      if (last?.type === 'ul') last.items.push(m[1])
      else blocks.push({ type: 'ul', items: [m[1]] })
      open = true
    } else if ((m = line.match(/^(\d{1,2})\. +(.+)$/))) {
      if (last?.type === 'ol') last.items.push(m[2])
      else blocks.push({ type: 'ol', start: Number(m[1]), items: [m[2]] })
      open = true
    } else if (open && last?.type === 'p') {
      last.text += ` ${line}`
    } else if (open && (last?.type === 'ul' || last?.type === 'ol')) {
      last.items[last.items.length - 1] += ` ${line}`
    } else {
      blocks.push({ type: 'p', text: line })
      open = true
    }
  }
  return { intro, sections }
}

/** An id from the heading's own words, numbered only when it is already taken. */
function headingId(heading: string, taken: Set<string>): string {
  const base = slugify(heading).replace(/^-+|-+$/g, '') || 'section'
  let id = base
  for (let n = 2; taken.has(id); n++) id = `${base}-${n}`
  taken.add(id)
  return id
}

/**
 * A path on this site: one leading slash, then neither a slash nor a backslash.
 * Browsers read `//host` and `/\host` as another site.
 */
export function isSitePath(href: string): boolean {
  return /^\/(?![/\\])\S*$/.test(href)
}

/**
 * `**bold**` and `[text](/path)`. A link to anything but a path on this site is
 * left as the text the author typed: it never becomes an href.
 */
export function parseInline(text: string): Inline[] {
  const out: Inline[] = []
  let plain = ''
  let at = 0
  const flush = () => {
    if (plain) out.push({ type: 'text', text: plain })
    plain = ''
  }
  for (const m of text.matchAll(/\*\*(.+?)\*\*|\[([^\]]+)\]\(([^)\s]+)\)/g)) {
    plain += text.slice(at, m.index)
    at = m.index + m[0].length
    const [whole, bold, label, href] = m
    if (bold !== undefined) {
      flush()
      out.push({ type: 'bold', children: parseInline(bold) })
    } else if (isSitePath(href)) {
      flush()
      out.push({ type: 'link', href, children: parseInline(label) })
    } else {
      plain += whole
    }
  }
  plain += text.slice(at)
  flush()
  return out
}

/** The text a reader sees once the markup is gone. */
function plainText(nodes: Inline[]): string {
  return nodes.map(n => (n.type === 'text' ? n.text : plainText(n.children))).join('')
}

function linksIn(nodes: Inline[]): string[] {
  return nodes.flatMap(n =>
    n.type === 'text' ? [] : [...(n.type === 'link' ? [n.href] : []), ...linksIn(n.children)],
  )
}

/** Every run of body text, before inline markup is resolved. H2s are not included. */
function bodyRuns({ intro, sections }: ArticleText): string[] {
  return [intro, ...sections.map(s => s.blocks)]
    .flat()
    .flatMap(b => ('items' in b ? b.items : [b.text]))
}

/** Every site path the article text links to. */
export function articleLinks(content: string): string[] {
  return bodyRuns(parseArticle(content)).flatMap(run => linksIn(parseInline(run)))
}

/** Words a reader sees: headings, body and FAQs. A dash on its own is not a word. */
export function wordCount({ content, faqs = [] }: Pick<Article, 'content' | 'faqs'>): number {
  const parsed = parseArticle(content)
  return [
    ...parsed.sections.map(s => s.heading),
    ...bodyRuns(parsed).map(run => plainText(parseInline(run))),
    ...faqs.flatMap(({ q, a }) => [q, a]),
  ]
    .join(' ')
    .split(/\s+/)
    .filter(word => /[\p{L}\p{N}]/u.test(word)).length
}

const MARKUP: [name: string, pattern: RegExp][] = [
  ['asterisk', /\*/],
  ['backtick', /`/],
  ['underscore emphasis', /(^|[\s(])_+\S/],
  ['link', /\]\(/],
  ['URL', /https?:\/\//i],
  ['HTML tag', /<[a-z!/]/i],
  ['HTML entity', /&(#\w+|[a-z]+\d*);/i],
  ['heading', /^\s*(#{2,}|#(\s|$))/m],
  ['table', /^\s*\|/m],
  ['quote', /^\s*>/m],
  ['list', /^\s*([-+•]|\d{1,2}[.)])(\s|\p{L}|$)/mu],
  ['rule', /^\s*([-_]\s*){3,}$/m],
]

/** Names of any markup in text that is meant to be plain, such as an FAQ. */
export function markupIn(text: string): string[] {
  return MARKUP.filter(([, pattern]) => pattern.test(text)).map(([name]) => name)
}

/**
 * Markup the renderer would print literally, with the line it was found in.
 * Headings take no inline markup, and indenting a line does not nest it, so
 * both of those are reported too.
 */
export function unsupportedMarkup(content: string): string[] {
  return content.split('\n').flatMap(line => {
    const text = line.replace(/^(###? |- |\d{1,2}\. ) */, '')
    const found = markupIn(/^###? /.test(line) ? text : plainText(parseInline(text)))
    if (/^\s+\S/.test(line)) found.push('indented line')
    return found.map(name => `${name} in "${line.trim().slice(0, 60)}"`)
  })
}
