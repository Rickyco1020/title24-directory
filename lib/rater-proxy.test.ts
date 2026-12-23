// The redirect itself: an old slug for a renamed firm answers 301 to the
// current slug.
//
// Run: npx tsx lib/rater-proxy.test.ts   (from the repo root)
//
// This calls the real proxy.ts, which uses the real Supabase client. Only the
// Supabase API is a stand-in: a server on localhost that answers the two
// requests the proxy makes and refuses any other shape of request, so the test
// also pins what is asked of the API. No framework, no network, no database.
// What the database does on a rename is tested in
// supabase/010_slug_redirects.test.ts.

import assert from 'node:assert/strict'
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http'
import type { AddressInfo } from 'node:net'

type Listing = { id: string; slug: string; status: 'pending' | 'approved' | 'featured' }

const ACME = '11111111-1111-4111-8111-111111111111'
const PENDING = '22222222-2222-4222-8222-222222222222'

// ---- a stand-in for the Supabase API ----------------------------------------

const api = {
  raters: [
    { id: ACME, slug: 'acme-energy-irvine', status: 'approved' },
    { id: PENDING, slug: 'pending-company-fresno', status: 'pending' },
  ] as Listing[],
  redirects: [] as { old_slug: string; rater_id: string }[],
  /** Migration 010 has not been run. */
  tableMissing: true,
  down: false,
  requests: [] as string[],
}

const LIVE = ['approved', 'featured']
const send = (res: ServerResponse, status: number, body: unknown, headers: Record<string, string> = {}) => {
  res.writeHead(status, { 'Content-Type': 'application/json', ...headers })
  res.end(JSON.stringify(body))
}

function answer(req: IncomingMessage, res: ServerResponse) {
  const url = new URL(req.url ?? '/', 'http://api.test')
  const q = url.searchParams
  api.requests.push(`${url.pathname}?${decodeURIComponent(q.toString())}`)
  if (api.down) return send(res, 503, { message: 'upstream unavailable' })
  if (req.headers.apikey !== 'test-anon-key') return send(res, 401, { message: 'not the anon key' })

  const eq = (name: string) => q.get(name)?.replace(/^eq\./, '')
  const onlyLive = (name: string) => q.get(name) === 'in.(approved,featured)'

  if (url.pathname === '/rest/v1/raters') {
    if (q.get('select') !== 'id,slug' || !onlyLive('status') || !q.get('id')?.startsWith('eq.')) {
      return send(res, 400, { message: `unexpected raters request: ${url.search}` })
    }
    return send(res, 200, api.raters.filter(r => r.id === eq('id') && LIVE.includes(r.status)).map(({ id, slug }) => ({ id, slug })))
  }

  if (url.pathname === '/rest/v1/slug_redirects') {
    if (api.tableMissing) {
      return send(res, 404, { code: 'PGRST205', message: "Could not find the table 'public.slug_redirects' in the schema cache" })
    }
    // An inner join to the listing, limited to listings the public can see.
    if (q.get('select') !== 'old_slug,raters!inner(slug)' || !onlyLive('raters.status')) {
      return send(res, 400, { message: `unexpected slug_redirects request: ${url.search}` })
    }
    const rows = api.redirects
      .filter(r => !q.has('old_slug') || r.old_slug === eq('old_slug'))
      .flatMap(r => {
        const rater = api.raters.find(x => x.id === r.rater_id && LIVE.includes(x.status))
        return rater ? [{ old_slug: r.old_slug, raters: { slug: rater.slug } }] : []
      })
      .sort((a, b) => a.old_slug.localeCompare(b.old_slug))
    const from = Number(q.get('offset') ?? 0)
    const page = rows.slice(from, from + Number(q.get('limit') ?? rows.length))
    const range = page.length ? `${from}-${from + page.length - 1}` : '*'
    return send(res, 200, page, { 'Content-Range': `${range}/${rows.length}` })
  }

  return send(res, 404, { message: `no such endpoint: ${url.pathname}` })
}

/** What a slug edit does in the database (migration 010's trigger). */
function rename(id: string, slug: string) {
  const rater = api.raters.find(r => r.id === id)!
  api.redirects = api.redirects.filter(r => r.old_slug !== slug)
  api.redirects.push({ old_slug: rater.slug, rater_id: id })
  rater.slug = slug
}

// ---- the test ----------------------------------------------------------------

async function main() {
  const server = createServer(answer)
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve))
  process.env.NEXT_PUBLIC_SUPABASE_URL = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'test-anon-key'

  // The proxy's copy of the table is good for a minute. Move the clock instead of waiting.
  const realNow = Date.now
  let skipped = 0
  Date.now = () => realNow() + skipped
  const later = (ms: number) => {
    skipped += ms
  }

  // Imported only now: lib/supabase.ts reads the two variables as it loads.
  const { NextRequest } = await import('next/server')
  const { proxy, config } = await import('../proxy')

  const SITE = 'https://www.title24directory.com'
  const visit = async (path: string) => {
    const response = await proxy(new NextRequest(SITE + path))
    const location = response.headers.get('location')
    return {
      status: response.status,
      location: location && location.replace(SITE, ''),
      passedOn: response.headers.get('x-middleware-next') === '1',
      cacheControl: response.headers.get('cache-control'),
    }
  }
  const passesOn = async (path: string) => {
    const r = await visit(path)
    assert.ok(r.passedOn && r.location === null, `${path} should reach the page, got ${r.status} ${r.location}`)
  }
  const redirects = async (path: string, to: string) => {
    const r = await visit(path)
    assert.equal(r.status, 301, `${path} should answer 301`)
    assert.equal(r.location, to, path)
    assert.equal(r.cacheControl, 'public, max-age=3600', path)
    assert.equal(r.passedOn, false, path)
  }
  const apiCalls = () => api.requests.length

  // The proxy has to see every listing address now, not only UUIDs.
  assert.equal(config.matcher, '/directory/rater/:segment')

  // ---- deployed before migration 010 has run --------------------------------
  // The table is missing. Nothing redirects, nothing breaks, and old UUID
  // addresses keep working exactly as before.
  await passesOn('/directory/rater/acme-energy-irvine')
  await passesOn('/directory/rater/some-other-slug')
  await redirects(`/directory/rater/${ACME}`, '/directory/rater/acme-energy-irvine')
  const whileMissing = apiCalls()
  for (let i = 0; i < 20; i++) await passesOn('/directory/rater/acme-energy-irvine')
  assert.equal(apiCalls(), whileMissing, 'a missing table must not be asked about on every page view')

  // ---- migration run, then the firm is renamed -------------------------------
  api.tableMissing = false
  rename(ACME, 'acme-hers-irvine')
  later(60_000)

  // THE ACCEPTANCE CHECK: the old slug answers 301 to the current slug.
  await redirects('/directory/rater/acme-energy-irvine', '/directory/rater/acme-hers-irvine')
  // The query string survives, as it does for UUID addresses.
  await redirects('/directory/rater/acme-energy-irvine?utm_source=badge&x=1', '/directory/rater/acme-hers-irvine?utm_source=badge&x=1')

  // The current address is a page, not a redirect. So is everything unknown.
  await passesOn('/directory/rater/acme-hers-irvine')
  await passesOn('/directory/rater/never-existed')
  // UUID addresses now lead to the new slug too.
  await redirects(`/directory/rater/${ACME}`, '/directory/rater/acme-hers-irvine')
  await passesOn('/directory/rater/99999999-9999-4999-8999-999999999999')

  // Ordinary page views cost no request to the API at all.
  const beforeViews = apiCalls()
  for (let i = 0; i < 50; i++) await passesOn('/directory/rater/acme-hers-irvine')
  assert.equal(apiCalls(), beforeViews)

  // Anything that is not exactly /directory/rater/<one segment> is left alone,
  // whatever the matcher lets through.
  for (const path of [
    '/directory/rater/acme-energy-irvine/opengraph-image',
    '/directory/rater',
    '/directory/rater/',
    '/directory/acme-energy-irvine',
    '/directory/rater/ACME-ENERGY-IRVINE',
  ]) {
    await passesOn(path)
  }

  // ---- renamed a second time -------------------------------------------------
  rename(ACME, 'acme-hers-testing-irvine')

  // Within the minute the proxy's copy still says "-> acme-hers-irvine", but
  // an old address is checked before anyone is sent anywhere: one hop, to the
  // right place, straight away.
  await redirects('/directory/rater/acme-energy-irvine', '/directory/rater/acme-hers-testing-irvine')
  // The address retired a moment ago is not in the copy yet, so for up to a
  // minute it reaches the page (which finds no listing there)...
  await passesOn('/directory/rater/acme-hers-irvine')
  // ...and after that it redirects like the other one.
  later(60_000)
  await redirects('/directory/rater/acme-hers-irvine', '/directory/rater/acme-hers-testing-irvine')
  await redirects('/directory/rater/acme-energy-irvine', '/directory/rater/acme-hers-testing-irvine')
  await passesOn('/directory/rater/acme-hers-testing-irvine')

  // ---- the listing takes an old address back ---------------------------------
  rename(ACME, 'acme-energy-irvine')
  // The copy still calls it an old address. The check says it is live again,
  // so it is served as a page: no redirect away from it, and no loop.
  await passesOn('/directory/rater/acme-energy-irvine')
  later(60_000)
  await passesOn('/directory/rater/acme-energy-irvine')
  await redirects('/directory/rater/acme-hers-irvine', '/directory/rater/acme-energy-irvine')
  await redirects('/directory/rater/acme-hers-testing-irvine', '/directory/rater/acme-energy-irvine')

  // ---- a listing that is not public -------------------------------------------
  rename(PENDING, 'pending-co-fresno')
  later(60_000)
  // Redirecting to a page the public cannot open would only move the 404.
  await passesOn('/directory/rater/pending-company-fresno')
  await passesOn(`/directory/rater/${PENDING}`)
  api.raters.find(r => r.id === PENDING)!.status = 'approved'
  later(60_000)
  await redirects('/directory/rater/pending-company-fresno', '/directory/rater/pending-co-fresno')

  // ---- the API goes down ------------------------------------------------------
  api.down = true
  later(60_000)
  // Old addresses the proxy already knows keep redirecting; the rest reach the page.
  await redirects('/directory/rater/acme-hers-irvine', '/directory/rater/acme-energy-irvine')
  await passesOn('/directory/rater/acme-energy-irvine')
  await passesOn(`/directory/rater/${ACME}`)
  api.down = false

  Date.now = realNow
  await new Promise(resolve => server.close(resolve))
  console.log(`All green. Old slugs and UUIDs answer 301 to the current slug (${apiCalls()} API requests in all).`)
}

main().catch(err => {
  console.error(err)
  process.exit(1)
})
