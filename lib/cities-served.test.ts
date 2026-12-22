// What the "cities served" box stores.
//
// Run: npx tsx lib/cities-served.test.ts   (from the repo root)

import assert from 'node:assert/strict'
import { CA_COUNTIES, CITIES } from './california-data'
import { parseCitiesServed } from './cities-served'

// A city that shares its name with a county is still a city in this box.
const citySlugs = new Set(CITIES.map(c => c.slug))
const shared = CA_COUNTIES.filter(c => citySlugs.has(c.slug))
assert.ok(shared.length > 0)
for (const { name, slug } of shared) {
  assert.deepEqual(parseCitiesServed(name), [slug], name)
  assert.deepEqual(parseCitiesServed(slug), [slug], slug)
  assert.deepEqual(parseCitiesServed(`${name} County`), [], `${name} County`)
}

assert.deepEqual(parseCitiesServed('Los Angeles, Santa Monica'), ['los-angeles', 'santa-monica'])
assert.deepEqual(parseCitiesServed('Irvine, CA; irvine\nTustin'), ['irvine', 'tustin'])
assert.deepEqual(parseCitiesServed('Lathrop'), ['lathrop'])
assert.deepEqual(parseCitiesServed(''), [])

// Saving the admin form unchanged must not lose a city.
for (const { slug } of CITIES) assert.deepEqual(parseCitiesServed(slug), [slug], slug)

console.log(`All green. ${shared.length} city names shared with a county.`)
