import type { Faq } from '@/lib/faqs'
import type { Source } from '@/lib/sources'

/** The directory page an article's closing call to action points at. */
export type ArticlePlace = { kind: 'county' | 'city'; slug: string }

export type Article = {
  title: string
  /** The <title> half; the layout appends the site name. */
  seoTitle: string
  description: string
  tags: string[]
  /** Body text. The markup it may use is listed in components/ArticleBody.tsx. */
  content: string
  /** Plain text only: the same strings feed the visible FAQ and its schema. */
  faqs?: Faq[]
  /** Exactly three sibling article slugs, chosen by hand. */
  related?: string[]
  /** Omit unless the article has a real tie to one place; the default is /directory. */
  place?: ArticlePlace
  /** Pages the article cites, from lib/sources.ts. None, no Sources block. */
  sources?: Source[]
  /**
   * Where the "Need the report first?" module goes. Four guides carry it and no
   * others. `afterHeading` is a section heading, word for word.
   */
  reportFirst?: 'end' | { afterHeading: string }
}
