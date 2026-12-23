import { isUuid, raterPath, SLUG_RE } from '@/lib/rater-path'
import { absoluteUrl } from '@/lib/site'

/** Wording is fixed: it states a fact about the listing and claims nothing more. */
export const BADGE_LABEL = 'Listed in the Title 24 Directory'

/** Drawn by scripts/build-badge.mjs. Pasted into other sites, so it cannot move. */
export const BADGE_IMAGE = {
  src: '/badge/listed-in-title-24-directory.png',
  width: 220,
  height: 56,
}

/**
 * The HTML a listed business pastes into its own site, or null when the listing
 * has no slug to link to.
 *
 * A UUID gets null too, although its URL resolves: we cannot edit the badge once
 * it is on someone else's page, so it must carry the permanent address from the
 * start. Everything interpolated below is either ours or has passed SLUG_RE,
 * which leaves nothing to escape.
 */
export function badgeSnippets(slug: string | null | undefined): { text: string; image: string } | null {
  if (!slug || !SLUG_RE.test(slug) || isUuid(slug)) return null

  // Same call as the page's canonical, so the two cannot disagree.
  const url = absoluteUrl(raterPath({ id: slug, slug }))
  const link = (content: string) => `<a href="${url}" target="_blank" rel="noopener">${content}</a>`

  return {
    text: link(BADGE_LABEL),
    image: link(
      `<img src="${absoluteUrl(BADGE_IMAGE.src)}" alt="${BADGE_LABEL}" width="${BADGE_IMAGE.width}" height="${BADGE_IMAGE.height}">`,
    ),
  }
}
