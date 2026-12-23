'use client'

import { useId, useMemo, useState } from 'react'
import Link from 'next/link'
import BadgeSnippet from '@/components/BadgeSnippet'
import { badgeSnippets } from '@/lib/badge'

type Listing = { name: string; slug: string }

const nameKey = (name: string) => name.trim().toLowerCase()

/** Options sorted by name. Names shared by two listings also show their slug,
    which is unique and usually ends in the city. */
function toOptions(listings: Listing[]): { slug: string; label: string }[] {
  const usable = listings.filter(l => badgeSnippets(l.slug))
  const counts = new Map<string, number>()
  for (const l of usable) counts.set(nameKey(l.name), (counts.get(nameKey(l.name)) ?? 0) + 1)

  return usable
    // The locale is named so the server and the browser sort alike.
    .sort((a, b) => a.name.trim().localeCompare(b.name.trim(), 'en') || a.slug.localeCompare(b.slug, 'en'))
    .map(l => ({
      slug: l.slug,
      label: counts.get(nameKey(l.name))! > 1 ? `${l.name.trim()} (${l.slug})` : l.name.trim(),
    }))
}

/** For pages that do not know which business is reading: pick one, get its badge. */
export default function BadgePicker({ listings }: { listings: Listing[] }) {
  const id = useId()
  const [slug, setSlug] = useState('')
  const options = useMemo(() => toOptions(listings), [listings])

  if (options.length === 0) {
    return (
      // Also what shows before migration 007, when no listing page has a badge
      // either, so it cannot send people to one.
      <p className="text-sm leading-relaxed">
        The list of businesses isn&rsquo;t available right now. Please try again later.
      </p>
    )
  }

  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-ink">
        Your business
      </label>
      {/* autoComplete off: Firefox otherwise restores the old choice on reload,
          leaving a business selected with no badge under it. */}
      <select
        id={id}
        value={slug}
        onChange={e => setSlug(e.target.value)}
        autoComplete="off"
        className="w-full rounded border border-rule bg-surface px-3 py-2.5 text-sm text-ink transition-colors focus:border-ink focus:outline-none"
      >
        <option value="">Choose your listing</option>
        {options.map(o => (
          <option key={o.slug} value={o.slug}>
            {o.label}
          </option>
        ))}
      </select>
      <noscript>
        <p className="mt-2 text-sm leading-relaxed">
          This menu needs JavaScript. The same code is on{' '}
          <Link href="/directory" className="text-accent underline underline-offset-2">
            your own listing page
          </Link>
          .
        </p>
      </noscript>

      {slug && (
        <div className="mt-5">
          {/* Keyed so a "Copied" message never carries over to the next business. */}
          <BadgeSnippet key={slug} slug={slug} />
        </div>
      )}
    </div>
  )
}
