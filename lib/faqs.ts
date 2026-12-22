/** One question and answer, plain text. `raters.faqs` stores an array of these. */
export type Faq = { q: string; a: string }

/**
 * Read an FAQ list out of a jsonb column. The column is edited by hand, so
 * anything that is not a complete question and answer is dropped rather than
 * rendered as an empty heading.
 */
export function parseFaqs(value: unknown): Faq[] {
  if (!Array.isArray(value)) return []
  return value.flatMap(item => {
    const { q, a } = (item ?? {}) as { q?: unknown; a?: unknown }
    if (typeof q !== 'string' || typeof a !== 'string') return []
    const faq = { q: q.trim(), a: a.trim() }
    return faq.q && faq.a ? [faq] : []
  })
}
