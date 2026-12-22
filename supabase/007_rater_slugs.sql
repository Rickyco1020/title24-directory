-- title24directory.com — readable rater URLs (/directory/rater/<slug>)
--
-- 1. raters.slug — "<business name>-<primary city>", e.g.
--    his-and-hers-title-24-raters-san-francisco. The primary city is the first
--    entry in cities_served. A listing that names no city uses its first county
--    ("...-los-angeles-county"), and one that names neither uses the business
--    name alone. If the result is taken, -2, -3, ... is appended.
--
-- 2. BACKFILL. Every row without a slug gets one, oldest listing first, so when
--    two listings want the same slug the older one keeps the plain version.
--
-- 3. INSERT TRIGGER. New rows get a slug however they arrive: the Get Listed
--    form, scripts/seed-raters.ts, or a row typed into the dashboard.
--
-- There is deliberately NO update trigger. A slug is a public URL, so renaming
-- a business or changing its cities must not move its page. To change one, edit
-- the column by hand. Note that nothing remembers the old slug: links to it
-- will 404. (Old UUID links keep working; they look the row up by id.)
--
-- raters.id is untouched and stays the primary key.
--
-- Run this BEFORE deploying the code that links to slugs. The code already live
-- ignores the new column. Safe to re-run: rows that have a slug keep it.

BEGIN;

-- No listing may be added between the backfill and the constraints below.
LOCK TABLE raters IN SHARE ROW EXCLUSIVE MODE;

ALTER TABLE raters ADD COLUMN IF NOT EXISTS slug TEXT;

-- ---- 1. functions ----------------------------------------------------------

-- Text to slug. Accents are folded (NFKD splits "é" into "e" plus a mark, and
-- the mark is dropped), "&" becomes "and", dots and apostrophes vanish so
-- "H.E.R.S" is "hers" and "Rick's" is "ricks", and anything else that is not a
-- letter or digit separates words.
CREATE OR REPLACE FUNCTION rater_slug_text(input TEXT)
RETURNS TEXT
LANGUAGE sql
IMMUTABLE
SET search_path = pg_catalog, pg_temp
AS $$
  SELECT trim(both '-' FROM
    regexp_replace(
      regexp_replace(
        replace(lower(normalize(coalesce(input, ''), NFKD)), '&', ' and '),
        '[.''’‘`\u0300-\u036f]', '', 'g'
      ),
      '[^a-z0-9]+', '-', 'g'
    )
  );
$$;

-- The slug a listing would like, before checking whether it is taken.
CREATE OR REPLACE FUNCTION rater_slug_base(business_name TEXT, cities TEXT[], counties TEXT[])
RETURNS TEXT
LANGUAGE sql
IMMUTABLE
SET search_path = pg_catalog, public, pg_temp
AS $$
  SELECT concat_ws('-',
    coalesce(nullif(rater_slug_text(business_name), ''), 'rater'),
    coalesce(
      (SELECT rater_slug_text(c) FROM unnest(cities) WITH ORDINALITY AS t(c, n)
        WHERE rater_slug_text(c) <> '' ORDER BY n LIMIT 1),
      (SELECT rater_slug_text(c) || '-county' FROM unnest(counties) WITH ORDINALITY AS t(c, n)
        WHERE rater_slug_text(c) <> '' ORDER BY n LIMIT 1)
    )
  );
$$;

-- The first of base, base-2, base-3, ... that no row holds. Each candidate is
-- looked up, so a business whose own name ends in "-2" cannot cause a clash.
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
  WHILE EXISTS (SELECT 1 FROM raters r WHERE r.slug = candidate) LOOP
    n := n + 1;
    candidate := base || '-' || n;
  END LOOP;
  RETURN candidate;
END;
$$;

CREATE OR REPLACE FUNCTION rater_slug_on_insert()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = pg_catalog, public, pg_temp
AS $$
BEGIN
  IF NEW.slug IS NULL OR btrim(NEW.slug) = '' THEN
    -- One slug is handed out at a time, or two simultaneous submissions could
    -- both be told the same one is free. Released when the insert commits.
    PERFORM pg_advisory_xact_lock(hashtext('raters.slug'));
    NEW.slug := rater_slug_next_free(
      rater_slug_base(NEW.business_name, NEW.cities_served, NEW.counties_served)
    );
  END IF;
  RETURN NEW;
END;
$$;

-- Functions in `public` are callable through the API by default. The site only
-- inserts as the service role, so nobody else needs these.
REVOKE ALL ON FUNCTION rater_slug_text(TEXT) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION rater_slug_base(TEXT, TEXT[], TEXT[]) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION rater_slug_next_free(TEXT) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION rater_slug_on_insert() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION rater_slug_text(TEXT) TO service_role;
GRANT EXECUTE ON FUNCTION rater_slug_base(TEXT, TEXT[], TEXT[]) TO service_role;
GRANT EXECUTE ON FUNCTION rater_slug_next_free(TEXT) TO service_role;
GRANT EXECUTE ON FUNCTION rater_slug_on_insert() TO service_role;

-- ---- 2. backfill -----------------------------------------------------------

-- One row at a time: each slug has to see the ones handed out before it.
DO $$
DECLARE
  r RECORD;
BEGIN
  FOR r IN
    SELECT id, business_name, cities_served, counties_served
      FROM raters
     WHERE slug IS NULL
     ORDER BY created_at, id
  LOOP
    UPDATE raters
       SET slug = rater_slug_next_free(rater_slug_base(r.business_name, r.cities_served, r.counties_served))
     WHERE id = r.id;
  END LOOP;
END;
$$;

-- ---- 3. constraints, trigger, access ---------------------------------------

CREATE UNIQUE INDEX IF NOT EXISTS raters_slug_key ON raters (slug);

ALTER TABLE raters ALTER COLUMN slug SET NOT NULL;

-- Guards hand edits: lowercase words joined by single hyphens, and never the
-- shape of a UUID, which the site would treat as an old link and look up by id.
ALTER TABLE raters DROP CONSTRAINT IF EXISTS raters_slug_format;
ALTER TABLE raters ADD CONSTRAINT raters_slug_format CHECK (
  slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'
  AND slug !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
);

DROP TRIGGER IF EXISTS raters_slug_on_insert ON raters;
CREATE TRIGGER raters_slug_on_insert
  BEFORE INSERT ON raters
  FOR EACH ROW EXECUTE FUNCTION rater_slug_on_insert();

-- The public pages read as anon. Row access is still decided by RLS.
GRANT SELECT (slug) ON raters TO anon, authenticated;

COMMIT;

-- verification ---------------------------------------------------------------
-- Expect: total = with_slug = distinct_slugs.
SELECT count(*) AS total, count(slug) AS with_slug, count(DISTINCT slug) AS distinct_slugs
  FROM raters;

-- Expect: exactly one row, raters_slug_on_insert / INSERT. An UPDATE row here
-- would mean slugs can change on their own.
SELECT trigger_name, event_manipulation
  FROM information_schema.triggers
 WHERE event_object_table = 'raters' AND trigger_name LIKE '%slug%';

-- Read through these once: every listing with its new URL.
SELECT business_name, '/directory/rater/' || slug AS url FROM raters ORDER BY slug;
