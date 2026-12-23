// Checks on the climate zone copy: shape, length, and agreement with the CEC
// mapping the rest of the site uses.
//
// Run: npx tsx lib/zone-content.test.ts   (from the repo root)

import { CITIES } from './california-data'
import { CITY_ZONES, COUNTY_ZONES, countiesForZone } from './climate-zones'
import { markupIn } from './article-text'
import { zoneContent, zonesMissingExplainer } from './zone-content'
import { CZ_NUMBERS } from './zone-map'

let passed = 0
const failures: string[] = []

function check(name: string, cond: boolean, detail = '') {
  if (cond) passed++
  else failures.push(`${name}${detail ? ` — ${detail}` : ''}`)
}

check('sixteen zones', CZ_NUMBERS.length === 16 && new Set(CZ_NUMBERS).size === 16)
check('no zone is missing its explainer', zonesMissingExplainer().length === 0, zonesMissingExplainer().join(', '))

const openings = new Set<string>()

for (const zone of CZ_NUMBERS) {
  const { counties, largestCities, explainer } = zoneContent(zone)
  const text = explainer.join(' ')
  const words = text.split(/\s+/).filter(Boolean).length

  check(`zone ${zone}: 150 to 250 words`, words >= 150 && words <= 250, `${words}`)
  check(`zone ${zone}: no blank paragraph`, explainer.every(p => p.trim() === p && p.length > 0))
  check(`zone ${zone}: plain text`, explainer.every(p => markupIn(p).length === 0))
  check(`zone ${zone}: no em dash`, !text.includes('—'))
  openings.add(text.split(/\s+/).slice(0, 6).join(' '))

  // Counties come from the shared mapping, both ways round.
  check(
    `zone ${zone}: counties match lib/climate-zones.ts`,
    JSON.stringify(counties) === JSON.stringify(countiesForZone(zone)),
  )
  const mapped = Object.keys(COUNTY_ZONES).filter(slug => COUNTY_ZONES[slug].includes(zone))
  check(
    `zone ${zone}: every mapped county is listed`,
    mapped.every(slug => counties.full.includes(slug)) && counties.full.every(slug => mapped.includes(slug)),
  )
  check(`zone ${zone}: has a county`, counties.full.length + counties.partial.length > 0)

  check(`zone ${zone}: eight largest cities`, largestCities.length === 8 && new Set(largestCities).size === 8)
  for (const slug of largestCities) {
    check(`zone ${zone}: ${slug} is mapped to it`, CITY_ZONES[slug]?.includes(zone) ?? false)
  }

  // "X is in Zone N", "X and Y are in Zone N" and "X in Zone N" must agree with
  // CITY_ZONES. Counties and split cities are phrased other ways.
  for (const { name, slug } of CITIES) {
    const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    for (const m of text.matchAll(new RegExp(`\\b${escaped} (?:is |are )?in (?:Zone )?(\\d+)\\b`, 'g'))) {
      check(`zone ${zone}: "${m[0]}"`, CITY_ZONES[slug]?.includes(m[1]) ?? false, CITY_ZONES[slug]?.join('/'))
    }
  }
  for (const m of text.matchAll(/\bZones? (\d+)/g)) {
    check(`zone ${zone}: "${m[0]}" exists`, CZ_NUMBERS.includes(m[1]))
  }

  // Any county the copy names has to touch the zone. Zone 13 names Merced to say
  // that it is all in Zone 12.
  for (const m of text.matchAll(/\b(?:In )?((?:[A-Z][a-z]+ )+)County\b/g)) {
    const slug = m[1].trim().toLowerCase().replace(/ /g, '-')
    const here = counties.full.includes(slug) || counties.partial.includes(slug)
    check(`zone ${zone}: ${m[1]}County touches it`, here || (zone === '13' && slug === 'merced'))
  }
}

check('no two explainers open the same way', openings.size === CZ_NUMBERS.length)

for (const f of failures) console.error(`FAIL ${f}`)
console.log(`${passed} passed, ${failures.length} failed`)
if (failures.length) process.exit(1)
