/**
 * When each resource guide was first published and last edited.
 *
 * The guides themselves are in `lib/resources/`, one file per slug, and carry no
 * dates of their own. These are the only source of them: the byline and Article
 * schema on `/resources/<slug>` print them, and `app/sitemap.ts` uses `updated`
 * as the lastmod. The first set was read out of git history, per article body,
 * on 2026-11-19, because a sitemap stamped with the build time changed on every
 * deploy whether or not a word had.
 *
 * Editing a guide? Bump its `updated` here in the same commit. Adding one? Add
 * its slug here too: the page needs the dates and the sitemap lists exactly the
 * slugs in this map. `lib/article-text.test.ts` fails if the two disagree.
 */
export const RESOURCE_DATES: Record<string, { published: string; updated: string }> = {
  'what-is-a-hers-rater': { published: '2026-03-07', updated: '2026-12-22' },
  'cf2r-vs-cf3r': { published: '2026-03-07', updated: '2026-12-22' },
  'title-24-compliance-guide': { published: '2026-03-07', updated: '2026-12-22' },
  'what-is-acceptance-testing': { published: '2026-03-07', updated: '2026-12-22' },
  'hers-vs-ecc-rater': { published: '2026-03-07', updated: '2026-12-22' },
  'title-24-solar-requirements': { published: '2026-03-07', updated: '2026-12-22' },
  'what-is-a-cf1r': { published: '2026-03-07', updated: '2026-12-22' },
  'duct-leakage-testing': { published: '2026-03-07', updated: '2026-12-22' },
  'heat-pump-water-heater-title-24': { published: '2026-03-07', updated: '2026-12-22' },
  'performance-path-title-24': { published: '2026-03-08', updated: '2026-12-22' },
  'adu-title-24-requirements': { published: '2026-10-05', updated: '2026-12-22' },
  'hers-test-cost': { published: '2026-10-05', updated: '2026-12-22' },
  '2025-energy-code-changes': { published: '2026-10-05', updated: '2026-12-22' },
  'hvac-replacement-hers-rater': { published: '2026-03-07', updated: '2026-12-22' },
  'refrigerant-charge-verification': { published: '2026-10-05', updated: '2026-12-22' },
  'quality-insulation-installation-qii': { published: '2026-10-05', updated: '2026-12-22' },
  'how-to-find-cf3r-registry': { published: '2026-10-05', updated: '2026-12-22' },
  'hvac-changeout-permit-california': { published: '2026-10-05', updated: '2026-10-05' },
  'title-24-commissioning-requirements': { published: '2026-12-22', updated: '2026-12-22' },
  'air-balancing-title-24': { published: '2026-12-22', updated: '2026-12-22' },
  'hvac-airflow-fan-efficacy-testing': { published: '2026-12-22', updated: '2026-12-22' },
  'ventilation-range-hood-verification': { published: '2026-12-22', updated: '2026-12-22' },
  'mechanical-acceptance-testing': { published: '2026-12-22', updated: '2026-12-22' },
  'lighting-controls-acceptance-testing': { published: '2026-12-22', updated: '2026-12-22' },
}
