-- title24directory.com — slug history (/directory/rater/<old slug> redirects forever)
--
-- 007 gave every listing a readable address and warned that nothing remembers
-- an address once it is changed. This remembers it, so a badge or link pasted
-- on someone else's site keeps working after the listing is renamed.
--
-- 1. slug_redirects — one row per address a listing used to have. A row points
--    at the listing (rater_id), not at another slug, so a listing renamed three
--    times still sends every old address to the current one in a single hop.
--
-- 2. TRIGGERS on raters. Whenever a slug changes — the admin edit form, a row
--    edited in the dashboard, plain SQL — the old one is recorded. The triggers
--    only record and refuse. They never write raters.slug, so 007's rule holds:
--    a slug moves only when someone moves it.
--
-- 3. RETIRED ADDRESSES STAY RESERVED. An old address belongs to its listing for
--    good; a badge pasted in 2027 must never land on a different company.
--      - rater_slug_next_free() from 007 is redefined here to skip them, so a
--        new listing that would have been given one gets the next -2, -3, ...
--      - Setting another listing's slug to one fails with a unique violation
--        whose message contains "former address".
--      - A listing may take one of its OWN old addresses back. That address is
--        live again, so its redirect row is dropped and the address it just
--        left is recorded instead.
--
-- 4. Deleting a listing deletes its redirects (ON DELETE CASCADE). There is no
--    page left to send anyone to, and its addresses become free again, exactly
--    as its live slug does today.
--
-- BEFORE YOU RUN THIS
--   - Needs 007 (it stops with a message if raters.slug is missing). 008 and
--     009 do not matter to it.
--   - Finish any bulk slug rebuild FIRST. From the moment this is installed
--     every slug change is remembered and the old address is reserved, which is
--     wrong for addresses that were never public. To forget one by hand:
--       DELETE FROM slug_redirects WHERE old_slug = '<slug>';
--   - A slug that was changed before this ran left no trace. To add one:
--       INSERT INTO slug_redirects (old_slug, rater_id) VALUES ('<old>', '<id>');
--
-- Re-running 007 after this puts back its own rater_slug_next_free(), which
-- does not know about retired addresses. Nothing breaks (the trigger below
-- still refuses a reserved address, so that one submission fails instead of
-- being given the next free slug), but re-run this file afterwards. 007's
-- verification will also list the two triggers created here next to its own;
-- they are the recorders described above, not a way for slugs to change.
--
-- Run this BEFORE deploying the code that reads the table, or after: the code
-- treats a missing table as "no redirects". Safe to re-run.

BEGIN;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
     WHERE table_schema = 'public' AND table_name = 'raters' AND column_name = 'slug'
  ) THEN
    RAISE EXCEPTION 'raters.slug is missing: run supabase/007_rater_slugs.sql first';
  END IF;
END;
$$;

-- ---- 1. table --------------------------------------------------------------

CREATE TABLE IF NOT EXISTS slug_redirects (
  old_slug   TEXT PRIMARY KEY,
  rater_id   UUID NOT NULL REFERENCES raters(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  -- The same shape raters.slug must have (007).
  CONSTRAINT slug_redirects_old_slug_format CHECK (
    old_slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'
    AND old_slug !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
  )
);

CREATE INDEX IF NOT EXISTS slug_redirects_rater_id_idx ON slug_redirects (rater_id);

-- ---- 2. functions ----------------------------------------------------------

-- 007's function with one more place to look: an address is taken if a listing
-- holds it now OR one ever did.
CREATE OR REPLACE FUNCTION rater_slug_next_free(base TEXT)
RETURNS TEXT
LANGUAGE plpgsql
VOLATILE
SET search_path = pg_catalog, public, pg_temp
AS $$
DECLARE
  candidate TEXT := base;
  n INT := 1;
BEGIN
  WHILE EXISTS (SELECT 1 FROM raters r WHERE r.slug = candidate)
     OR EXISTS (SELECT 1 FROM slug_redirects s WHERE s.old_slug = candidate) LOOP
    n := n + 1;
    candidate := base || '-' || n;
  END LOOP;
  RETURN candidate;
END;
$$;

-- Fires after a listing is inserted, and after an update that changed its slug.
-- SECURITY DEFINER: recording must not depend on whoever made the change being
-- allowed to write slug_redirects. It reads nothing but the row being saved.
CREATE OR REPLACE FUNCTION rater_slug_remember()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
DECLARE
  holder UUID;
BEGIN
  SELECT s.rater_id INTO holder FROM slug_redirects s WHERE s.old_slug = NEW.slug;

  IF holder IS NOT NULL AND holder <> NEW.id THEN
    -- The admin edit form looks for "former address" in this message.
    RAISE EXCEPTION 'slug "%" is a former address of another listing and still redirects to it', NEW.slug
      USING ERRCODE = 'unique_violation',
            HINT = 'Pick another slug, or delete its row from slug_redirects to give the address up for good.';
  END IF;

  -- Its own old address, taken back: live again, so no longer a redirect.
  IF holder = NEW.id THEN
    DELETE FROM slug_redirects WHERE old_slug = NEW.slug;
  END IF;

  IF TG_OP = 'UPDATE' AND OLD.slug IS NOT NULL AND OLD.slug <> NEW.slug THEN
    INSERT INTO slug_redirects (old_slug, rater_id)
    VALUES (OLD.slug, NEW.id)
    ON CONFLICT (old_slug) DO UPDATE SET rater_id = EXCLUDED.rater_id, created_at = NOW();
  END IF;

  RETURN NULL;
END;
$$;

-- Guards rows typed in by hand: a redirect may never shadow a page that exists,
-- or that listing would become unreachable at its own address.
CREATE OR REPLACE FUNCTION slug_redirects_not_live()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = pg_catalog, public, pg_temp
AS $$
BEGIN
  IF EXISTS (SELECT 1 FROM raters r WHERE r.slug = NEW.old_slug) THEN
    RAISE EXCEPTION 'slug "%" is the current address of a listing, so it cannot also be a redirect', NEW.old_slug
      USING ERRCODE = 'unique_violation';
  END IF;
  RETURN NEW;
END;
$$;

-- Functions in `public` are callable through the API by default. Nothing
-- outside the database needs these. (rater_slug_next_free keeps the grants 007
-- gave it: CREATE OR REPLACE does not reset them.)
REVOKE ALL ON FUNCTION rater_slug_remember() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION slug_redirects_not_live() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION rater_slug_remember() TO service_role;
GRANT EXECUTE ON FUNCTION slug_redirects_not_live() TO service_role;

-- ---- 3. triggers -----------------------------------------------------------

DROP TRIGGER IF EXISTS raters_slug_history_on_insert ON raters;
CREATE TRIGGER raters_slug_history_on_insert
  AFTER INSERT ON raters
  FOR EACH ROW EXECUTE FUNCTION rater_slug_remember();

-- AFTER, so it sees the slug every BEFORE trigger has finished with.
DROP TRIGGER IF EXISTS raters_slug_history_on_update ON raters;
CREATE TRIGGER raters_slug_history_on_update
  AFTER UPDATE ON raters
  FOR EACH ROW
  WHEN (OLD.slug IS DISTINCT FROM NEW.slug)
  EXECUTE FUNCTION rater_slug_remember();

DROP TRIGGER IF EXISTS slug_redirects_not_live ON slug_redirects;
CREATE TRIGGER slug_redirects_not_live
  BEFORE INSERT OR UPDATE ON slug_redirects
  FOR EACH ROW EXECUTE FUNCTION slug_redirects_not_live();

-- ---- 4. access -------------------------------------------------------------

-- The site reads this table with the public anon key (proxy.ts sends the 301),
-- so it is readable, but only for listings the public can already see. Nobody
-- but the service role and the triggers above writes it.
ALTER TABLE slug_redirects ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON slug_redirects FROM PUBLIC, anon, authenticated;
GRANT SELECT ON slug_redirects TO anon, authenticated;
GRANT ALL ON slug_redirects TO service_role;

DROP POLICY IF EXISTS slug_redirects_public_read ON slug_redirects;
CREATE POLICY slug_redirects_public_read ON slug_redirects
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM raters r
       WHERE r.id = slug_redirects.rater_id
         AND r.status IN ('approved', 'featured')
    )
  );

COMMIT;

-- The API reads slug_redirects joined to raters, which it can only do once it
-- has noticed the new table and its foreign key.
NOTIFY pgrst, 'reload schema';

-- verification ---------------------------------------------------------------
-- Expect: one row, rls_on = true, policies = 1.
SELECT c.relname, c.relrowsecurity AS rls_on,
       (SELECT count(*) FROM pg_policies p WHERE p.tablename = c.relname) AS policies
  FROM pg_class c
 WHERE c.oid = 'public.slug_redirects'::regclass;

-- Expect: four rows — raters_slug_history_on_insert / INSERT,
-- raters_slug_history_on_update / UPDATE, and slug_redirects_not_live twice
-- (INSERT and UPDATE).
SELECT event_object_table, trigger_name, event_manipulation
  FROM information_schema.triggers
 WHERE trigger_name IN ('raters_slug_history_on_insert', 'raters_slug_history_on_update', 'slug_redirects_not_live')
 ORDER BY event_object_table, trigger_name, event_manipulation;

-- Expect: true. False means 007 was re-run after this file; run this again.
SELECT pg_get_functiondef('public.rater_slug_next_free(text)'::regprocedure) LIKE '%slug_redirects%'
       AS new_listings_skip_retired_slugs;

-- Expect: anon and authenticated hold SELECT and nothing else.
SELECT grantee, privilege_type
  FROM information_schema.role_table_grants
 WHERE table_schema = 'public' AND table_name = 'slug_redirects'
   AND grantee IN ('anon', 'authenticated')
 ORDER BY grantee, privilege_type;

-- Expect: no rows. A row here is an address that is both live and a redirect.
SELECT s.old_slug FROM slug_redirects s JOIN raters r ON r.slug = s.old_slug;

-- Every remembered address and where it goes now. Empty on the first run.
SELECT s.old_slug, '/directory/rater/' || r.slug AS redirects_to, r.business_name, s.created_at
  FROM slug_redirects s JOIN raters r ON r.id = s.rater_id
 ORDER BY s.created_at;
