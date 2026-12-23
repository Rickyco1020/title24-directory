// Old listing addresses: reading rows, and the in-memory copy proxy.ts asks.
//
// Run: npx tsx lib/slug-redirects.test.ts   (from the repo root)
//
// No framework, no database. The database half of this feature is tested in
// supabase/010_slug_redirects.test.ts and the redirect itself in
// lib/rater-proxy.test.ts.

import assert from 'node:assert/strict'
import { createSlugRedirects, redirectPair, type LoadPage, type LookUp } from './slug-redirects'

const row = (old_slug: unknown, slug: unknown) => ({ old_slug, raters: { slug } })

// ---- redirectPair ----------------------------------------------------------

assert.deepEqual(redirectPair(row('acme-energy-irvine', 'acme-hers-irvine')), ['acme-energy-irvine', 'acme-hers-irvine'])
// The typed client describes a to-one join as an array.
assert.deepEqual(redirectPair({ old_slug: 'a', raters: [{ slug: 'b' }] }), ['a', 'b'])

const UUID = '3f2b8c1e-9a4d-4e6f-8b7a-1c2d3e4f5a6b'
for (const bad of [
  null,
  undefined,
  'a',
  {},
  { old_slug: 'a' },
  { old_slug: 'a', raters: null },
  { old_slug: 'a', raters: [] },
  row('a', null),
  row(null, 'b'),
  // A redirect to itself would loop.
  row('a', 'a'),
  // Not slugs: nothing but a stored slug is ever put in a Location header.
  row('a', 'B'),
  row('A', 'b'),
  row('a', 'b/c'),
  row('a', '//evil.example'),
  row('a', ''),
  row('a b', 'b'),
  // A UUID is an id, and proxy.ts looks those up in `raters` instead.
  row(UUID, 'b'),
  row('a', UUID),
]) {
  assert.equal(redirectPair(bad), null, JSON.stringify(bad))
}

// ---- the copy --------------------------------------------------------------

/** A table that counts how often it is read, and a clock that only moves when told to. */
function fixture(rows: unknown[]) {
  const state = { rows, reads: 0, ranges: [] as [number, number][], fail: false, cap: Infinity, time: 1_000_000 }
  const loadPage: LoadPage = async (from, to) => {
    state.reads++
    state.ranges.push([from, to])
    if (state.fail) throw new Error('database unreachable')
    const end = Math.min(to + 1, from + state.cap)
    return { rows: state.rows.slice(from, end), total: state.rows.length }
  }
  return { state, loadPage, now: () => state.time }
}

async function main() {
  // An old slug resolves to the current one. A live slug, and anything else, is null.
  {
    const { state, loadPage, now } = fixture([row('acme-energy-irvine', 'acme-hers-irvine')])
    const redirects = createSlugRedirects({ loadPage, now })
    assert.equal(await redirects.resolve('acme-energy-irvine'), 'acme-hers-irvine')
    assert.equal(await redirects.resolve('acme-hers-irvine'), null)
    assert.equal(await redirects.resolve('no-such-listing'), null)
    // One read served all three.
    assert.equal(state.reads, 1)
    assert.deepEqual(state.ranges, [[0, 999]])
  }

  // Things that cannot be a slug never reach the database at all.
  {
    const { state, loadPage, now } = fixture([row('a', 'b')])
    const redirects = createSlugRedirects({ loadPage, now })
    for (const junk of ['', 'A', 'a b', 'a/b', '..', UUID, UUID.toUpperCase(), 'a--b', '-a']) {
      assert.equal(await redirects.resolve(junk), null, junk)
    }
    assert.equal(state.reads, 0)
  }

  // A listing renamed twice: both old addresses go straight to the current one.
  {
    const { loadPage, now } = fixture([row('first', 'third'), row('second', 'third')])
    const redirects = createSlugRedirects({ loadPage, now })
    assert.equal(await redirects.resolve('first'), 'third')
    assert.equal(await redirects.resolve('second'), 'third')
    assert.equal(await redirects.resolve('third'), null)
  }

  // The copy is reused for a minute, then read again, and a rename made in
  // between is picked up.
  {
    const { state, loadPage, now } = fixture([])
    const redirects = createSlugRedirects({ loadPage, now, ttlMs: 60_000 })
    assert.equal(await redirects.resolve('old-name'), null)
    state.rows = [row('old-name', 'new-name')]
    state.time += 59_999
    assert.equal(await redirects.resolve('old-name'), null)
    assert.equal(state.reads, 1)
    state.time += 1
    assert.equal(await redirects.resolve('old-name'), 'new-name')
    assert.equal(state.reads, 2)
  }

  // Requests that arrive together share one read.
  {
    const { state, loadPage, now } = fixture([row('a', 'b')])
    const redirects = createSlugRedirects({ loadPage, now })
    const answers = await Promise.all(Array.from({ length: 25 }, () => redirects.resolve('a')))
    assert.deepEqual([...new Set(answers)], ['b'])
    assert.equal(state.reads, 1)
  }

  // Database down from the start (or migration 010 not run): no redirects, no
  // exception, and it is left alone for the retry interval instead of being
  // asked again on every page view.
  {
    const { state, loadPage, now } = fixture([row('a', 'b')])
    state.fail = true
    const redirects = createSlugRedirects({ loadPage, now, retryMs: 30_000 })
    assert.equal(await redirects.resolve('a'), null)
    assert.equal(await redirects.resolve('a'), null)
    assert.equal(state.reads, 1)
    state.time += 30_000
    state.fail = false
    assert.equal(await redirects.resolve('a'), 'b')
    assert.equal(state.reads, 2)
  }

  // Database goes down later: the copy already held keeps answering.
  {
    const { state, loadPage, now } = fixture([row('a', 'b')])
    const redirects = createSlugRedirects({ loadPage, now, ttlMs: 60_000, retryMs: 30_000 })
    assert.equal(await redirects.resolve('a'), 'b')
    state.fail = true
    state.time += 60_000
    assert.equal(await redirects.resolve('a'), 'b')
    assert.equal(state.reads, 2)
    state.time += 29_999
    assert.equal(await redirects.resolve('a'), 'b')
    assert.equal(state.reads, 2)
  }

  // More rows than one response holds. Supabase caps a response at its own
  // max-rows, so each page starts where the last one actually ended.
  {
    const many = Array.from({ length: 2500 }, (_, i) => row(`old-${i}`, `new-${i}`))
    const { state, loadPage, now } = fixture(many)
    state.cap = 700
    const redirects = createSlugRedirects({ loadPage, now })
    assert.equal(await redirects.resolve('old-0'), 'new-0')
    assert.equal(await redirects.resolve('old-1234'), 'new-1234')
    assert.equal(await redirects.resolve('old-2499'), 'new-2499')
    assert.deepEqual(state.ranges.map(r => r[0]), [0, 700, 1400, 2100])
  }

  // A row that is not a usable redirect is skipped, not fatal.
  {
    const { loadPage, now } = fixture([row('loop', 'loop'), { junk: true }, row('a', 'b')])
    const redirects = createSlugRedirects({ loadPage, now })
    assert.equal(await redirects.resolve('loop'), null)
    assert.equal(await redirects.resolve('a'), 'b')
  }

  // ---- checking a hit before redirecting -----------------------------------

  // The copy can be a minute old. Before redirecting, the one slug is asked
  // for directly, and that answer wins.
  {
    const { loadPage, now } = fixture([row('a', 'b'), row('taken-back', 'elsewhere')])
    const asked: string[] = []
    const answers: Record<string, string | null | undefined> = {
      // Moved again since the copy was made.
      a: 'c',
      // The listing took this address back: it is a live page again.
      'taken-back': null,
    }
    const lookUp: LookUp = async slug => {
      asked.push(slug)
      return answers[slug]
    }
    const redirects = createSlugRedirects({ loadPage, lookUp, now })
    assert.equal(await redirects.resolve('a'), 'c')
    assert.equal(await redirects.resolve('taken-back'), null)
    // A slug the copy does not hold costs no query: that is every normal page view.
    assert.equal(await redirects.resolve('some-live-listing'), null)
    assert.deepEqual(asked, ['a', 'taken-back'])
  }

  // No answer to the check (undefined, or it threw): the copy stands.
  {
    const { loadPage, now } = fixture([row('a', 'b')])
    let lookUp: LookUp = async () => undefined
    assert.equal(await createSlugRedirects({ loadPage, lookUp, now }).resolve('a'), 'b')
    lookUp = async () => {
      throw new Error('timeout')
    }
    assert.equal(await createSlugRedirects({ loadPage, lookUp, now }).resolve('a'), 'b')
  }

  console.log('All green. slug redirects: rows, caching, paging, failure, confirmation.')
}

main().catch(err => {
  console.error(err)
  process.exit(1)
})
