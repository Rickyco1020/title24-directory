// The certified-display rule, and the air balancing service the form offers.
//
// Run: npx tsx lib/certified.test.ts   (from the repo root)

import assert from 'node:assert/strict'
import { certifiedWithoutNumber } from './certified'
import {
  AIR_BALANCING,
  CATEGORIES,
  CATEGORY_LABELS,
  LISTING_SERVICES,
  displayServices,
  isAirBalancingOnly,
} from './categories'
import { usualServices } from './rater-services'

// ---- "certified" needs a number beside it --------------------------------

const claim = 'A California Certified HERS Rater offering Title 24 verifications.'

assert.equal(certifiedWithoutNumber({ description: claim }), true)
assert.equal(certifiedWithoutNumber({ description: claim, license_number: '' }), true)
// Seeded rows store '' or spaces for a missing number.
assert.equal(certifiedWithoutNumber({ description: claim, license_number: '   ' }), true)
assert.equal(certifiedWithoutNumber({ description: claim, license_number: 'CC2009876' }), false)
assert.equal(certifiedWithoutNumber({ description: 'NLCAA-certified employer.' }), true)
assert.equal(certifiedWithoutNumber({ description: 'HERS testing.', about: 'We are CERTIFIED raters.' }), true)

// No claim, nothing to flag.
assert.equal(certifiedWithoutNumber({ description: 'HERS testing and duct leakage.' }), false)
assert.equal(certifiedWithoutNumber({ description: null, license_number: null }), false)
assert.equal(certifiedWithoutNumber({}), false)

// A certification the business sells is not a claim about the business.
assert.equal(certifiedWithoutNumber({ description: 'LEED and ENERGY STAR building certifications.' }), false)
assert.equal(certifiedWithoutNumber({ description: 'HERS testing and certification.' }), false)
assert.equal(certifiedWithoutNumber({ description: 'Submits Certificate of Acceptance reports.' }), false)

// ---- air balancing -------------------------------------------------------

// Offered by the forms, labelled on cards and pages, explained on the listing.
assert.deepEqual(
  LISTING_SERVICES.map(s => s.value),
  [...CATEGORIES.map(c => c.value), 'air_balancing'],
)
assert.equal(CATEGORY_LABELS[AIR_BALANCING.value], AIR_BALANCING.label)
for (const { value, label } of LISTING_SERVICES) assert.equal(CATEGORY_LABELS[value], label, value)
assert.deepEqual(usualServices(['air_balancing']).map(s => s.name), ['Air balancing'])

// It is not a browsable category: the directory filter and the homepage read CATEGORIES.
assert.equal((CATEGORIES as readonly { value: string }[]).some(c => c.value === AIR_BALANCING.value), false)

// A firm that ticks only that box is stored as air balancing and nothing else.
assert.deepEqual(displayServices(['air_balancing']), ['air_balancing'])
assert.equal(isAirBalancingOnly(['air_balancing']), true)
assert.equal(isAirBalancingOnly(['air_balancing', 'air_balancing']), true)
assert.equal(isAirBalancingOnly(['hers', 'air_balancing']), false)
assert.equal(isAirBalancingOnly(['ecc', 'air_balancing']), false)
assert.equal(isAirBalancingOnly(['hers']), false)
assert.equal(isAirBalancingOnly([]), false)
assert.equal(isAirBalancingOnly(null), false)

console.log('All green.')
