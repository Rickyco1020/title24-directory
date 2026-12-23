// Migration 010 against a real Postgres: what the triggers record, what they
// refuse, and what the public key may read.
//
// Run, from the repo root:
//   npm i --no-save @electric-sql/pglite
//   npx tsx supabase/010_slug_redirects.test.ts
//
// PGlite is Postgres compiled to run inside Node: nothing to start, nothing
// left behind, and no connection to the real database. It is not in
// package.json (--no-save), the same way tsx is not. Without it this exits 2.
//
// The files run are the real ones: schema.sql, then 002 to 010 in order.

import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

type Rows = Record<string, unknown>[]
type Db = {
  exec(sql: string): Promise<unknown>
  query(sql: string, params?: unknown[]): Promise<{ rows: Rows }>
  close(): Promise<void>
}

const DIR = __dirname
const sqlFile = (name: string) => readFileSync(join(DIR, name), 'utf8')
const MIGRATIONS = readdirSync(DIR)
  .filter(f => /^\d{3}_.*\.sql$/.test(f) && f.slice(0, 3) <= '010')
  .sort()

// What a Supabase project has before any of our SQL runs: the three API roles,
// and every new table and function in `public` granted to all of them.
const SUPABASE_BASELINE = `
  CREATE ROLE anon NOLOGIN;
  CREATE ROLE authenticated NOLOGIN;
  CREATE ROLE service_role NOLOGIN BYPASSRLS;
  GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
  ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO anon, authenticated, service_role;
  ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO anon, authenticated, service_role;
  ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON FUNCTIONS TO anon, authenticated, service_role;
`

async function open(): Promise<Db> {
  // Not a literal, so the type checker (and the site build) does not need the
  // package to be installed.
  const name = '@electric-sql/pglite'
  let mod: { PGlite: new () => Db }
  try {
    mod = await import(name)
  } catch {
    console.error('PGlite is not installed. Run: npm i --no-save @electric-sql/pglite')
    process.exit(2)
  }
  const db = new mod.PGlite()
  await db.exec(SUPABASE_BASELINE)
  return db
}

async function main() {
  assert.deepEqual(MIGRATIONS.at(-1), '010_slug_redirects.sql')
  assert.ok(MIGRATIONS.includes('007_rater_slugs.sql'))

  // ---- needs 007 -----------------------------------------------------------
  {
    const db = await open()
    await db.exec(sqlFile('schema.sql'))
    await assert.rejects(db.exec(sqlFile('010_slug_redirects.sql')), /run supabase\/007_rater_slugs\.sql first/)
    await db.exec('ROLLBACK')
    const { rows } = await db.query(`SELECT to_regclass('public.slug_redirects') AS t`)
    assert.equal(rows[0].t, null, 'a refused run must leave nothing behind')
    await db.close()
  }

  const db = await open()
  await db.exec(sqlFile('schema.sql'))
  for (const file of MIGRATIONS) await db.exec(sqlFile(file))

  const all = async (sql: string, params?: unknown[]) => (await db.query(sql, params)).rows
  const one = async (sql: string, params?: unknown[]) => (await all(sql, params))[0]

  /** The statement must fail; returns the error. Run outside a transaction, so nothing is left half done. */
  const refused = async (sql: string, params?: unknown[]): Promise<{ code?: string; message: string }> => {
    try {
      await db.query(sql, params)
    } catch (err) {
      return err as { code?: string; message: string }
    }
    assert.fail(`expected this to be refused: ${sql}`)
  }

  const as = async <T>(role: string, fn: () => Promise<T>): Promise<T> => {
    await db.exec(`SET ROLE ${role}`)
    try {
      return await fn()
    } finally {
      await db.exec('RESET ROLE')
    }
  }

  /** Adds a listing the way the site does (no slug given) and returns { id, slug }. */
  const addListing = async (name: string, city: string, status = 'approved') =>
    (await one(
      `INSERT INTO raters (business_name, email, services, cities_served, counties_served, status)
       VALUES ($1, 'owner@example.com', '{hers}', ARRAY[$2], '{orange}', $3)
       RETURNING id, slug`,
      [name, city, status],
    )) as { id: string; slug: string }

  const slugOf = async (id: string) => (await one(`SELECT slug FROM raters WHERE id = $1`, [id])).slug

  /** Every redirect as 'old -> current', the join the site reads. */
  const redirects = async () =>
    (
      await all(
        `SELECT s.old_slug, r.slug FROM slug_redirects s JOIN raters r ON r.id = s.rater_id
          WHERE r.status IN ('approved', 'featured') ORDER BY s.old_slug`,
      )
    ).map(r => `${r.old_slug} -> ${r.slug}`)

  // ---- nothing is recorded until a slug changes ----------------------------

  const acme = await addListing('Acme Energy', 'irvine')
  const bright = await addListing('Bright HERS', 'los-angeles')
  assert.equal(acme.slug, 'acme-energy-irvine')
  assert.equal(bright.slug, 'bright-hers-los-angeles')
  assert.deepEqual(await redirects(), [])

  // 007's rule still holds: renaming the business or moving it does not move its page.
  await db.query(`UPDATE raters SET business_name = 'Acme HERS Testing', cities_served = '{tustin}' WHERE id = $1`, [
    acme.id,
  ])
  assert.equal(await slugOf(acme.id), 'acme-energy-irvine')
  assert.deepEqual(await redirects(), [])

  // ---- a renamed firm: the old slug leads to the current one ----------------

  await db.query(`UPDATE raters SET slug = 'acme-hers-irvine' WHERE id = $1`, [acme.id])
  assert.deepEqual(await redirects(), ['acme-energy-irvine -> acme-hers-irvine'])

  // Renamed again. Both old addresses reach the current one in a single hop.
  await db.query(`UPDATE raters SET slug = 'acme-hers-testing-irvine' WHERE id = $1`, [acme.id])
  assert.deepEqual(await redirects(), [
    'acme-energy-irvine -> acme-hers-testing-irvine',
    'acme-hers-irvine -> acme-hers-testing-irvine',
  ])

  // ---- a retired address is reserved for its listing -----------------------

  // Another listing may not be given it...
  let err = await refused(`UPDATE raters SET slug = 'acme-hers-irvine' WHERE id = $1`, [bright.id])
  assert.equal(err.code, '23505')
  assert.match(err.message, /former address/)
  assert.equal(await slugOf(bright.id), 'bright-hers-los-angeles')

  // ...nor may a new row that names it outright...
  err = await refused(
    `INSERT INTO raters (business_name, email, services, slug) VALUES ('Impostor', 'x@example.com', '{hers}', 'acme-energy-irvine')`,
  )
  assert.equal(err.code, '23505')
  assert.match(err.message, /former address/)
  assert.equal((await one(`SELECT count(*)::int AS n FROM raters WHERE business_name = 'Impostor'`)).n, 0)

  // ...and a new business whose name and city spell one out gets the next free slug instead.
  const newcomer = await addListing('Acme Energy', 'irvine')
  assert.equal(newcomer.slug, 'acme-energy-irvine-2')
  const third = await addListing('Acme Energy', 'irvine')
  assert.equal(third.slug, 'acme-energy-irvine-3')

  // Nothing above moved the redirects.
  assert.deepEqual(await redirects(), [
    'acme-energy-irvine -> acme-hers-testing-irvine',
    'acme-hers-irvine -> acme-hers-testing-irvine',
  ])

  // ---- taking an old address back ------------------------------------------

  await db.query(`UPDATE raters SET slug = 'acme-energy-irvine' WHERE id = $1`, [acme.id])
  // It is a live page again, so it is no longer a redirect; the address just left is one.
  assert.deepEqual(await redirects(), [
    'acme-hers-irvine -> acme-energy-irvine',
    'acme-hers-testing-irvine -> acme-energy-irvine',
  ])
  // The invariant the proxy relies on: no address is both a page and a redirect.
  assert.deepEqual(await all(`SELECT s.old_slug FROM slug_redirects s JOIN raters r ON r.slug = s.old_slug`), [])

  // ---- rows typed in by hand -----------------------------------------------

  // A slug changed before this migration existed can be added.
  await db.query(`INSERT INTO slug_redirects (old_slug, rater_id) VALUES ('acme-energy', $1)`, [acme.id])
  assert.ok((await redirects()).includes('acme-energy -> acme-energy-irvine'))

  // A redirect may not shadow a page that exists.
  err = await refused(`INSERT INTO slug_redirects (old_slug, rater_id) VALUES ('bright-hers-los-angeles', $1)`, [acme.id])
  assert.equal(err.code, '23505')
  assert.match(err.message, /current address/)
  err = await refused(`UPDATE slug_redirects SET old_slug = 'bright-hers-los-angeles' WHERE old_slug = 'acme-energy'`)
  assert.equal(err.code, '23505')

  // Nor be something that is not a slug, or is shaped like an id.
  for (const bad of ['Acme-Energy', 'acme energy', 'acme--energy', '', '3f2b8c1e-9a4d-4e6f-8b7a-1c2d3e4f5a6b']) {
    err = await refused(`INSERT INTO slug_redirects (old_slug, rater_id) VALUES ($1, $2)`, [bad, acme.id])
    assert.equal(err.code, '23514', bad)
  }
  // Nor point at a listing that does not exist.
  err = await refused(
    `INSERT INTO slug_redirects (old_slug, rater_id) VALUES ('ghost', '00000000-0000-4000-8000-000000000000')`,
  )
  assert.equal(err.code, '23503')

  // ---- what the public key can see and do ----------------------------------

  // A listing that is not public yet: its history is kept, but not shown.
  const pending = await addListing('Pending Co', 'fresno', 'pending')
  await db.query(`UPDATE raters SET slug = 'pending-company-fresno' WHERE id = $1`, [pending.id])
  assert.equal((await one(`SELECT count(*)::int AS n FROM slug_redirects WHERE rater_id = $1`, [pending.id])).n, 1)

  const publicView = () =>
    as('anon', async () =>
      (
        await all(
          `SELECT s.old_slug, r.slug FROM slug_redirects s JOIN raters r ON r.id = s.rater_id ORDER BY s.old_slug`,
        )
      ).map(r => `${r.old_slug} -> ${r.slug}`),
    )
  const acmeRedirects = [
    'acme-energy -> acme-energy-irvine',
    'acme-hers-irvine -> acme-energy-irvine',
    'acme-hers-testing-irvine -> acme-energy-irvine',
  ]
  assert.deepEqual(await publicView(), acmeRedirects)
  // Even without the join, the pending listing's row is not there to read.
  assert.equal(
    (await as('anon', () => one(`SELECT count(*)::int AS n FROM slug_redirects WHERE old_slug = 'pending-co-fresno'`))).n,
    0,
  )
  // Approved: now its old address redirects too.
  await db.query(`UPDATE raters SET status = 'approved' WHERE id = $1`, [pending.id])
  assert.deepEqual(await publicView(), [...acmeRedirects, 'pending-co-fresno -> pending-company-fresno'].sort())

  // Read only. No public role can add, move or remove a redirect.
  for (const role of ['anon', 'authenticated']) {
    for (const sql of [
      `INSERT INTO slug_redirects (old_slug, rater_id) VALUES ('hijack', '${bright.id}')`,
      `UPDATE slug_redirects SET rater_id = '${bright.id}'`,
      `DELETE FROM slug_redirects`,
    ]) {
      err = await as(role, () => refused(sql))
      assert.equal(err.code, '42501', `${role}: ${sql}`)
    }
  }
  assert.equal((await one(`SELECT count(*)::int AS n FROM slug_redirects`)).n, 4)

  // ---- the roles that do change slugs --------------------------------------

  // The admin form and Get Listed both write as the service role.
  await as('service_role', async () => {
    await db.query(`UPDATE raters SET slug = 'bright-hers-la' WHERE id = $1`, [bright.id])
    const viaForm = await addListing('Bright HERS', 'los-angeles')
    assert.equal(viaForm.slug, 'bright-hers-los-angeles-2')
  })
  assert.ok((await redirects()).includes('bright-hers-los-angeles -> bright-hers-la'))

  // A role allowed to edit listings but with no rights on slug_redirects at
  // all still leaves a redirect behind: recording does not depend on the editor.
  await db.exec(`CREATE ROLE editor NOLOGIN BYPASSRLS; GRANT USAGE ON SCHEMA public TO editor; GRANT SELECT, UPDATE ON raters TO editor;`)
  await as('editor', async () => {
    err = await refused(`SELECT 1 FROM slug_redirects`)
    assert.equal(err.code, '42501')
    await db.query(`UPDATE raters SET slug = 'bright-hers-socal' WHERE id = $1`, [bright.id])
  })
  assert.ok((await redirects()).includes('bright-hers-la -> bright-hers-socal'))
  assert.ok((await redirects()).includes('bright-hers-los-angeles -> bright-hers-socal'))

  // ---- many rows in one statement ------------------------------------------

  const before = (await all(`SELECT id, slug FROM raters ORDER BY id`)) as { id: string; slug: string }[]
  await db.exec(`UPDATE raters SET slug = slug || '-ca'`)
  for (const { id, slug } of before) {
    assert.deepEqual(await one(`SELECT rater_id FROM slug_redirects WHERE old_slug = $1`, [slug]), { rater_id: id }, slug)
  }

  // ---- deleting a listing ---------------------------------------------------

  // Its redirects go with it, and its addresses are free again.
  await db.query(`DELETE FROM raters WHERE id = $1`, [acme.id])
  assert.equal((await one(`SELECT count(*)::int AS n FROM slug_redirects WHERE rater_id = $1`, [acme.id])).n, 0)
  assert.equal((await addListing('Acme HERS', 'irvine')).slug, 'acme-hers-irvine')

  // ---- running the files again ---------------------------------------------

  const snapshot = async () => all(`SELECT old_slug, rater_id FROM slug_redirects ORDER BY old_slug`)
  const kept = await snapshot()
  const skipsRetired = async () =>
    (
      await one(
        `SELECT pg_get_functiondef('public.rater_slug_next_free(text)'::regprocedure) LIKE '%slug_redirects%' AS ok`,
      )
    ).ok

  // 010 twice: same rows, same triggers, each once.
  await db.exec(sqlFile('010_slug_redirects.sql'))
  assert.deepEqual(await snapshot(), kept)
  assert.deepEqual(
    (
      await all(
        `SELECT tgname FROM pg_trigger WHERE NOT tgisinternal
            AND tgrelid IN ('public.raters'::regclass, 'public.slug_redirects'::regclass) ORDER BY tgname`,
      )
    ).map(r => r.tgname),
    ['raters_slug_history_on_insert', 'raters_slug_history_on_update', 'raters_slug_on_insert', 'slug_redirects_not_live'],
  )
  assert.equal(await skipsRetired(), true)

  // 007 again after 010, as the header of 010 warns: new listings stop
  // skipping retired slugs, but a retired slug still cannot be taken. The
  // submission fails; it does not capture someone else's old address.
  await db.exec(sqlFile('007_rater_slugs.sql'))
  assert.equal(await skipsRetired(), false)
  assert.deepEqual(await snapshot(), kept)
  err = await refused(
    `INSERT INTO raters (business_name, email, services, cities_served) VALUES ('Bright HERS', 'x@example.com', '{hers}', '{los-angeles}')`,
  )
  assert.equal(err.code, '23505')
  assert.match(err.message, /former address/)
  // And 010 once more puts it right.
  await db.exec(sqlFile('010_slug_redirects.sql'))
  assert.equal(await skipsRetired(), true)
  assert.equal((await addListing('Bright HERS', 'los-angeles')).slug, 'bright-hers-los-angeles-3')

  // Still true after everything above.
  assert.deepEqual(await all(`SELECT s.old_slug FROM slug_redirects s JOIN raters r ON r.slug = s.old_slug`), [])

  await db.close()
  console.log(`All green. ${MIGRATIONS.length} migrations applied (${MIGRATIONS[0].slice(0, 3)} to 010), slug history verified.`)
}

main().catch(err => {
  console.error(err)
  process.exit(1)
})
