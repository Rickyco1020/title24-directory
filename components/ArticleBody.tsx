import Link from 'next/link'
import { parseInline, type ArticleText, type Block, type Inline } from '@/lib/article-text'

/**
 * Renders the text of a resource article (`content` in lib/resources/<slug>.ts).
 *
 * The markup is a small, fixed subset of Markdown:
 *
 *   text before the first `## `   an introduction with no heading
 *   `## Heading`                  a section, listed in the table of contents
 *   `### Heading`                 a subhead inside a section
 *   blank line                    ends a paragraph
 *   `- item`                      bulleted list
 *   `1. item`                     numbered list, starting from the number typed
 *   `**bold**`                    bold
 *   `[text](/path)`               a link to a page on this site
 *
 * Headings are plain text. Anything else (external links, HTML, tables, quotes,
 * single-asterisk italics) is printed as typed, and lib/article-text.test.ts
 * fails on it. Links take root-relative paths only, so article copy cannot
 * carry an outbound or `javascript:` URL; see isSitePath in lib/article-text.ts.
 *
 * `insert` puts one block after the section with that exact heading.
 */
export default function ArticleBody({
  text,
  insert,
}: {
  text: ArticleText
  insert?: { afterHeading: string; node: React.ReactNode }
}) {
  return (
    // Body copy is capped at 68ch. Run full-width, long-form prose here reached
    // about 110 characters a line, past the point where the eye reliably finds
    // the next one.
    <div className="space-y-10">
      {text.intro.length > 0 && <Blocks blocks={text.intro} />}
      {text.sections.map(section => (
        <section key={section.id}>
          {/* The scroll margin clears the 4rem sticky header in app/layout.tsx. */}
          <h2 id={section.id} className="scroll-mt-20 text-[1.3rem] font-bold leading-snug">
            {section.heading}
          </h2>
          <div className="mt-3">
            <Blocks blocks={section.blocks} />
          </div>
          {section.heading === insert?.afterHeading && insert.node}
        </section>
      ))}
    </div>
  )
}

function Blocks({ blocks }: { blocks: Block[] }) {
  return (
    <div className="max-w-[68ch] space-y-4 leading-relaxed">
      {blocks.map((block, i) => {
        switch (block.type) {
          case 'h3':
            return <h3 key={i} className="pt-2 text-[1.05rem] font-bold leading-snug">{block.text}</h3>
          case 'ul':
            return <ul key={i} className="list-disc space-y-2 pl-5 marker:text-muted">{listItems(block.items)}</ul>
          case 'ol':
            return (
              <ol key={i} start={block.start} className="list-decimal space-y-2 pl-6 marker:text-muted">
                {listItems(block.items)}
              </ol>
            )
          case 'p':
            return <p key={i}>{inline(parseInline(block.text))}</p>
        }
      })}
    </div>
  )
}

function listItems(items: string[]) {
  return items.map((item, i) => <li key={i}>{inline(parseInline(item))}</li>)
}

function inline(nodes: Inline[]): React.ReactNode {
  return nodes.map((node, i) => {
    switch (node.type) {
      case 'text':
        return node.text
      case 'bold':
        return <strong key={i} className="font-semibold text-ink">{inline(node.children)}</strong>
      case 'link':
        return (
          <Link key={i} href={node.href} className="text-accent underline decoration-accent-rule underline-offset-2 hover:decoration-accent">
            {inline(node.children)}
          </Link>
        )
    }
  })
}
