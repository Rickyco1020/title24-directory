'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { BADGE_IMAGE, BADGE_LABEL, badgeSnippets } from '@/lib/badge'

/**
 * Both versions of the badge for one listing, each with the HTML to paste.
 *
 * The previews are deliberately not links. A listing still in review can have a
 * slug before it has a live page, and the link would be a 404.
 */
export default function BadgeSnippet({ slug }: { slug: string }) {
  const snippets = badgeSnippets(slug)
  if (!snippets) return null

  return (
    <div className="space-y-4">
      <SnippetBox label="Text link" code={snippets.text}>
        <span className="text-sm text-ink underline underline-offset-2">{BADGE_LABEL}</span>
      </SnippetBox>
      <SnippetBox label="Image" code={snippets.image}>
        {/* A plain <img> because that is what the pasted code renders. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={BADGE_IMAGE.src}
          alt={BADGE_LABEL}
          width={BADGE_IMAGE.width}
          height={BADGE_IMAGE.height}
          loading="lazy"
        />
      </SnippetBox>
    </div>
  )
}

function SnippetBox({ label, code, children }: { label: string; code: string; children: ReactNode }) {
  const codeRef = useRef<HTMLElement>(null)
  const [status, setStatus] = useState('')

  // Clearing the message is what lets a second copy be announced: a live region
  // stays silent when its text does not change.
  useEffect(() => {
    if (!status) return
    const timer = setTimeout(() => setStatus(''), 4000)
    return () => clearTimeout(timer)
  }, [status])

  async function copy() {
    try {
      // Undefined outside a secure context, and it can reject on permissions.
      // Both land in the catch.
      await navigator.clipboard.writeText(code)
      setStatus('Copied')
    } catch {
      if (codeRef.current) window.getSelection()?.selectAllChildren(codeRef.current)
      setStatus('Selected. Now copy it.')
    }
  }

  return (
    <div className="overflow-hidden rounded border border-rule bg-surface">
      <div className="flex items-center justify-between gap-3 border-b border-rule px-4 py-2">
        <p className="t-label">{label}</p>
        <div className="flex items-center gap-3">
          <p aria-live="polite" className="text-xs text-body">
            {status}
          </p>
          <button type="button" onClick={copy} className="btn-quiet shrink-0 px-3.5 py-1.5 text-sm">
            Copy<span className="sr-only"> {label.toLowerCase()} code</span>
          </button>
        </div>
      </div>
      <div className="px-4 py-4">{children}</div>
      {/* select-all: one click takes the whole snippet, with or without JavaScript.
          wrap-anywhere: the URL is one long word and would widen a phone screen. */}
      <code
        ref={codeRef}
        className="block select-all border-t border-rule bg-sunk px-4 py-3 font-mono text-xs leading-relaxed text-ink wrap-anywhere"
      >
        {code}
      </code>
    </div>
  )
}
