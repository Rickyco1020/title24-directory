-- title24directory.com — readable rater URLs (/directory/rater/<slug>)
--
-- 1. raters.slug — "<business name>-<home city>", e.g. ecc-guys-inc-burbank.
--    The home city is where the business is based: its office or mailing
--    address. It is NOT a city the business serves. Stored service-area lists
--    are mostly alphabetical, so their first entry says nothing about where a
--    firm is. A listing whose home city is not known uses the business name
--    alone. A county is never used. If the result is taken, -2, -3, ... is
--    appended.
--
-- 2. HOME CITIES. Section 2 holds the home city of each of the 113 listings
--    that were public on Dec 22, 2026. Each was looked up that day on the
--    firm's own website, its CSLB licence, or a business listing that carries
--    its phone number, and every city that differs from the listing's first
--    stored city was checked a second time. 101 are filled in. 12 could not be
--    tied to a city and are NULL, which gives a name-only slug. A firm with
--    several offices gets the office its listed phone number belongs to,
--    otherwise its California headquarters.
--
-- 3. BACKFILL. Every row without a slug gets one, oldest listing first, so when
--    two listings want the same slug the older one keeps the plain version. A
--    row that is not in section 2 (a pending submission) is treated as a new
--    row: see 4.
--
-- 4. INSERT TRIGGER. New rows get a slug however they arrive: the Get Listed
--    form, scripts/seed-raters.ts, or a row typed into the dashboard. It is the
--    name plus the first city the row lists, or the name alone when it lists
--    none. The Get Listed form keeps cities in the order the business typed
--    them, and shows the submitter this address and a badge that links to it
--    as soon as they submit.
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

-- The first city a listing names, skipping blanks. NULL when it names none.
CREATE OR REPLACE FUNCTION rater_first_city(cities TEXT[])
RETURNS TEXT
LANGUAGE sql
IMMUTABLE
SET search_path = pg_catalog, public, pg_temp
AS $$
  SELECT c FROM unnest(cities) WITH ORDINALITY AS t(c, n)
   WHERE rater_slug_text(c) <> '' ORDER BY n LIMIT 1;
$$;

-- The slug a listing would like, before checking whether it is taken: the name
-- and the city, or the name alone when the city is NULL or blank.
CREATE OR REPLACE FUNCTION rater_slug_base(business_name TEXT, city TEXT)
RETURNS TEXT
LANGUAGE sql
IMMUTABLE
SET search_path = pg_catalog, public, pg_temp
AS $$
  SELECT concat_ws('-',
    coalesce(nullif(rater_slug_text(business_name), ''), 'rater'),
    nullif(rater_slug_text(city), '')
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
      rater_slug_base(NEW.business_name, rater_first_city(NEW.cities_served))
    );
  END IF;
  RETURN NEW;
END;
$$;

-- Functions in `public` are callable through the API by default. The site only
-- inserts as the service role, so nobody else needs these.
REVOKE ALL ON FUNCTION rater_slug_text(TEXT) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION rater_first_city(TEXT[]) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION rater_slug_base(TEXT, TEXT) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION rater_slug_next_free(TEXT) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION rater_slug_on_insert() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION rater_slug_text(TEXT) TO service_role;
GRANT EXECUTE ON FUNCTION rater_first_city(TEXT[]) TO service_role;
GRANT EXECUTE ON FUNCTION rater_slug_base(TEXT, TEXT) TO service_role;
GRANT EXECUTE ON FUNCTION rater_slug_next_free(TEXT) TO service_role;
GRANT EXECUTE ON FUNCTION rater_slug_on_insert() TO service_role;

-- ---- 2. home cities --------------------------------------------------------

-- Listing id, home city. NULL = looked for and not found: name-only slug.
-- Only used by the backfill below; it is gone when this transaction commits.
CREATE TEMP TABLE rater_home_city (
  id UUID PRIMARY KEY,
  city TEXT
) ON COMMIT DROP;

INSERT INTO rater_home_city (id, city) VALUES
  ('63884b52-7523-419d-9801-a88005ed5868', 'Gardena'),             -- Absolute Efficiency Group, Inc.
  ('400fd31e-715e-423d-b76f-015453271c96', 'Santa Clara'),         -- Accel Air Systems, Inc.
  ('92ce5195-174e-4d34-9af3-2ade5e856a11', 'Pasadena'),            -- ACCO Engineered Systems
  ('b9d44730-1cea-4fd9-ad5b-e749c54dec98', 'Redlands'),            -- ACH Mechanical Contractors, Inc.
  ('e7cafbcf-f183-4e1f-b125-fb4328c3caf2', 'Palm Desert'),         -- AHP Testing
  ('083dc951-dfae-4ee0-b993-e28821a3807c', 'Covina'),              -- Air Balance Co., Inc.
  ('7079c33b-af87-4d12-b3fa-4b97ab60cc14', 'Fresno'),              -- Air Control Balancing, Inc.
  ('60cb0448-7905-468a-b26f-8c2ef491581a', 'Rancho Cucamonga'),    -- Air Management Industries
  ('e4a0b5d2-c57a-436f-be83-5a1256d6506c', 'Folsom'),              -- Air Systems Service and Construction
  ('9c3c691f-03f3-4213-98cf-3dd9e21ed7f1', 'Sacramento'),          -- Airco Mechanical
  ('73d8f131-50e7-4c46-931d-eb0e0b2f0e54', 'San Jose'),            -- All Temperature Service Air Conditioning, Inc.
  ('ffdc5e9d-3124-40aa-9a4e-57d02b5692e7', 'Benicia'),             -- Allied HERS Testing
  ('e4d6b825-2260-46f4-a0bc-3132464b54d6', 'Carmel'),              -- Alpha Air Balancing Agency, Inc.
  ('c5fcd433-8254-4d98-a83c-3194e5556565', 'Burbank'),             -- Alternative Energy Systems
  ('8fd31e19-2aee-4548-b622-9c89d1b269d0', 'Anaheim'),             -- American Air Balance Co., Inc.
  ('b547daf2-4273-40a8-a4cc-46bc3c3596c4', 'Vacaville'),           -- Archon Energy Solutions
  ('eab5afb7-a4b9-4e00-b1e6-c1f072507a53', 'Escondido'),           -- Associate MECH
  ('590f65ca-098d-4c88-bca1-da7798191554', 'Covina'),              -- Associated Air Balance
  ('037d945e-1f97-4c62-9798-1586ae32309c', 'San Jose'),            -- Associated Air Balance and Certification
  ('26eb258d-9235-4ca0-83fa-6ec7569fb865', 'San Jose'),            -- Automated Building Control Solutions
  ('fb881cdf-29ae-449d-ad88-0bed337ae915', 'San Jose'),            -- Automated Solutions Group
  ('07f473b1-f5f9-4696-ab0a-546332fb6a50', 'San Marcos'),          -- Balance America, Inc.
  ('7626d068-6b93-452d-ae7b-fded4185c6de', 'Santa Barbara'),       -- BarrierEnergy
  ('4a1b37dd-2a79-49d9-965f-c6b10b5b0ffe', 'Hollister'),           -- BR Energy Solutions
  ('3047f101-af8d-4087-ae28-008269957826', NULL),                  -- C.A.R.E.
  ('6b79e6f3-f768-4c18-a1d3-dd1967af20c8', 'Sacramento'),          -- CalHERS Energy
  ('5065173d-eaef-40ad-8b00-35f07de1f592', NULL),                  -- California Energy Code Compliance
  ('be10486c-48c6-43a1-8ae9-a808fe1a81d3', 'Paso Robles'),         -- California H.E.R.S Raters Group
  ('3cf0e4ba-654f-40cb-8262-6c1170210b35', 'San Ramon'),           -- CalRATERS Energy Solutions
  ('1df61ded-ae2e-4c66-89a8-a7fd243f64bb', 'Sacramento'),          -- Capital Rating & Documentation Services, Inc. (dba Highland Energy Solutions)
  ('5954c525-0c87-4425-b0b4-f3f73870e6fd', 'Bakersfield'),         -- Central Valley Raters, Inc.
  ('851a1966-84bb-49c9-9886-e23e77d7dc9c', NULL),                  -- Central Valley Title 24
  ('5d9d72ad-0721-4b74-9dad-810d9ecfa0b4', 'Santa Fe Springs'),    -- Certified Air Balance Co., Inc.
  ('ff66860c-4017-4570-b406-68bc8cc67d7c', 'Sacramento'),          -- Circo System Balance, Inc.
  ('d7afd572-69cd-4ec3-8806-b40f0f4794be', 'Hayward'),             -- Climate Pros, LLC
  ('fb8a504d-7d72-471d-8045-0374256933cf', NULL),                  -- Coachella Valley HERS Rater
  ('adefcd9c-def5-4cee-a66b-099b0ff2c008', 'Stockton'),            -- Cobros Energy Solution
  ('83d679ad-bc80-4129-9da3-5e0d8d1d1756', 'Stockton'),            -- Compliance Matters
  ('f98ec524-3e15-4b48-ae46-7b8236a3f5e2', 'Corona'),              -- Controlux Incorporated
  ('022544c4-85f3-4b2e-8bc1-74218b7e3587', 'San Francisco'),       -- CPG Consultants LLC
  ('6cfc6cbf-47e5-4081-a1f2-bba91c5c897a', 'Cotati'),              -- Delta T Energy Consulting
  ('78b16ea8-a309-4513-abd0-1661354f28a6', 'Vallejo'),             -- Dormatech Mechanical Systems, Inc.
  ('4ee835de-9566-4a06-b90d-fcb2b5b227ba', 'Burbank'),             -- ECC Guys Inc.
  ('c7083224-b767-480e-bf09-affdd9c63909', 'Irvine'),              -- ECO HERS LLC
  ('1677b079-e737-4bfc-8299-15ec65ac7eb4', 'Tustin'),              -- Electrical Lighting Professionals, LLC
  ('473025f6-894a-40cc-99a0-d89b536601a4', 'Irvine'),              -- Emcor Services Mesa Energy Systems
  ('702c41b4-4867-447c-9d6d-ec6f6d79ca05', NULL),                  -- Energy Compliance Services
  ('344cd84c-691f-4286-812b-843a53477dde', 'San Pedro'),           -- Energy Consult LLC
  ('f4dca1e4-d248-48c3-8837-95c7cce0d68b', NULL),                  -- Energy Index Group, Inc.
  ('2783197e-6905-4dba-a865-edc9c7ced625', 'San Dimas'),           -- Equal Air Balance Co.
  ('200558c7-728c-46c2-97bb-20c435a12262', 'Redondo Beach'),       -- ERE Inspections
  ('899984f7-75f7-4075-8063-356ad90ba708', 'North Highlands'),     -- Express Duct Test
  ('4137acbd-d077-4e38-8aed-ad34f9bc4cad', 'Los Gatos'),           -- Foothill Air Conditioning and Heating, Inc.
  ('b69eedc9-6aa5-42f2-a124-da82258a42b1', NULL),                  -- Golden State HERS
  ('8899fa54-adf1-428b-b70b-756d342262b7', NULL),                  -- greentech
  ('69641260-0a8f-41af-9584-13553c6f0a9c', 'San Diego'),           -- Grizzly HERS Testing
  ('d88ff356-5457-40e4-8f78-cb0b8d550cf2', 'Temecula'),            -- HERS RATERS SOCAL
  ('360d420d-6b60-425c-b224-eb7807004459', NULL),                  -- HERS Test Raters
  ('e345ceb5-97b2-4f77-a704-0dea4f03f762', 'Castro Valley'),       -- HIS & HERS - Title 24 Raters
  ('73807379-8e0c-4ec4-92b6-ba67dc25e42b', NULL),                  -- Home Energy Rating Service
  ('72590e50-bf29-436c-84c1-bde42f735644', 'Santa Rosa'),          -- Indoor Environmental Services
  ('c92b9251-728a-4e44-8698-63eab915ade9', 'San Dimas'),           -- Inland Air Balance, Inc.
  ('d86f5bc8-9591-4e22-a1d4-ab8e0a25fcc1', 'Roseville'),           -- Intech Mechanical
  ('ebf71bb8-e15f-45af-a9a2-055533287d64', 'Corona'),              -- Integrated Power & Lighting, Inc.
  ('4c4ba61a-7310-48f8-9c62-4f56fc34c76d', 'Westlake Village'),    -- iPermit
  ('71d857ad-39d3-4b1d-bb94-ad35c6a08210', 'Livermore'),           -- Kinetics Mechanical Service, Inc.
  ('89b6cee4-7933-40bb-9aeb-d52aa1559e82', 'Sacramento'),          -- Lawson Mechanical
  ('85fb41fc-731e-4947-89e8-20e678b0665d', 'Upland'),              -- Los Angeles Air Balance Co., Inc.
  ('9382c6b9-d931-4a4f-a9bd-52ec616b0079', 'Orangevale'),          -- M2 Mechanical
  ('d726d1d0-3bea-49a4-b140-ca0054b71f8c', 'Whittier'),            -- Matrix Air & Hydronic Balancing Co.
  ('c7eb4617-ea5c-4ced-beb9-27f1466c9668', 'Concord'),             -- Matrix HG, Inc.
  ('e6197538-feaf-4376-8631-7303c025c877', 'Costa Mesa'),          -- Maximum Performance Housing Inc.
  ('52ec9076-413d-4d58-b58c-1215b1d7fb51', 'San Diego'),           -- MBO Inc.
  ('d2d8d838-be56-4e42-94ca-b7b3a0ee32cb', 'Lake Forest'),         -- McClanahan Inc DBA Hartmanaire
  ('ebd83277-cc34-42c1-a97e-cc66994ba389', 'Santa Clara'),         -- MESA3
  ('995643c5-7087-4844-86e3-36a76cfd3c1b', 'Petaluma'),            -- MTB
  ('3f43597b-1bde-453f-9e18-68b61c3fb07f', 'Pleasanton'),          -- National Air Balance Company, Inc.
  ('253c4245-63b5-4c01-893a-4404fdf84e83', 'Fresno'),              -- New England Sheet Metal and Mechanical Co.
  ('94fb59c1-cf4b-462d-b07e-ac9724ab035e', NULL),                  -- NorCal HERS
  ('2a6764b9-6d59-46c0-be15-b597889618cb', 'Mather'),              -- Northern California Valley Sheet Metal Industry JATC
  ('e19e6c62-995a-4aa1-874d-4f8c97b3eebd', 'San Jose'),            -- OC McDonald Co.
  ('def12f61-5c2b-4b96-bc92-5af8384b73b9', 'Sunnyvale'),           -- Pacific Coast Trane
  ('5ff77adf-381d-4401-84c8-a83266ed2487', 'Irvine'),              -- Pan-Pacific Mechanical
  ('801449c0-8dae-445b-bcbd-3aff87151cbf', 'Fresno'),              -- Patton Air Conditioning
  ('79f06968-8ed6-49f0-ab87-73cd6fc4edc7', 'Cypress'),             -- Penn Air Control
  ('4a279dcc-243a-4e27-baaf-12945daa4d03', 'Sonoma'),              -- Peterson Mechanical, Inc.
  ('0d5e7cf1-a817-4012-96e5-aa249fd11616', 'Citrus Heights'),      -- Poppy Energy, LLC
  ('2e53a585-16a8-4df3-93bc-b268552a0d29', 'Anaheim'),             -- Precision Air Balance Co., Inc.
  ('c4fa867d-283e-4820-825b-9cf69e7c97b8', 'Santa Rosa'),          -- Rick's Energy Solutions, Inc.
  ('44c683b4-446e-4399-975c-7b8f047cdf77', 'Citrus Heights'),      -- Roo's Ratings
  ('fdb4537b-bfa5-4c73-a721-2d968339112d', 'Fairfield'),           -- RS Analysis
  ('51ee2576-f6c9-4784-8027-787dd9a844f6', 'El Dorado Hills'),     -- RSAnalysis
  ('91c3f5c7-7e63-44af-841b-6d28fa0735a0', 'Sacramento'),          -- Sacramento HERS Test & Title 24
  ('07a39f5e-3ddb-4815-b274-dd74f02fd3d6', 'Sacramento'),          -- Sacramento Home Energy Rating System
  ('f65ac610-d419-4b32-953f-d5dc0fbaae19', 'San Diego'),           -- San Diego HERS Rater
  ('c325a967-068d-4a23-8a2f-beff2a8b8d74', 'Sacramento'),          -- Schetter Electric
  ('a16f8dd3-1c12-47a6-b3e5-d8b10a7b1205', 'San Jose'),            -- Silicon Valley Mechanical, Inc.
  ('57966640-3c17-4b23-9f0c-94e15f6c2669', 'San Diego'),           -- So Cal HERS Raters
  ('ee08d45e-c8be-47f0-80d3-ae9689f04a91', 'San Diego'),           -- Southwest H.E.R.S Raters
  ('188ddfe7-a264-402c-993a-804b3cb5e948', 'Yucaipa'),             -- SS Energy
  ('9116d618-f4c6-4939-b89e-070bda4a41d7', 'Fresno'),              -- Strategic Mechanical, Inc.
  ('99adee9e-02f6-4ad2-a5e9-c86b1f2fb7df', 'Glendora'),            -- Superior Test & Balance
  ('16ad2f16-e1d5-4816-9d1a-12766e77412d', 'Temecula'),            -- The Energuy Inc.
  ('f09d7be5-9142-4668-9fec-a981af7456c8', 'San Jose'),            -- Therma Holdings LLC
  ('d1bccb6f-6d67-4016-84c4-2ccbed3a0941', 'Corona'),              -- Title 24 Calcs
  ('d1306cb0-9f47-4525-bab5-6e83a8586a74', NULL),                  -- Title 24 Energy Solutions
  ('0a82dee8-0b08-4191-be48-1563c373dd32', 'San Francisco'),       -- Title 24 HERS & ECC Raters
  ('ebc364fd-ee80-4101-bd4d-5b8fcf58cb0e', 'San Jose'),            -- United Mechanical, Inc.
  ('bf6ff4c7-d6ae-41b3-be9f-e7968336af10', 'Temecula'),            -- United Title 24
  ('7f845d8f-fa96-4f56-8be2-d0f303d1359d', 'El Cajon'),            -- University Mechanical & Engineering Contractors, Inc.
  ('74c8db77-d2d7-4880-a15c-b77ffa856dcb', 'Orange'),              -- VCA Green
  ('b67eb559-78ed-4235-9e78-d50c3fa841c4', 'Santa Fe Springs'),    -- Western Allied Corporation
  ('4f1a18ab-e864-4e0d-8f3d-b60b887ea177', 'Fremont')             -- Zenergy Consultants
;

-- ---- 3. backfill -----------------------------------------------------------

-- One row at a time: each slug has to see the ones handed out before it.
DO $$
DECLARE
  r RECORD;
BEGIN
  FOR r IN
    SELECT ra.id,
           ra.business_name,
           CASE WHEN h.id IS NOT NULL THEN h.city
                ELSE rater_first_city(ra.cities_served)
           END AS city
      FROM raters ra
      LEFT JOIN rater_home_city h ON h.id = ra.id
     WHERE ra.slug IS NULL
     ORDER BY ra.created_at, ra.id
  LOOP
    UPDATE raters
       SET slug = rater_slug_next_free(rater_slug_base(r.business_name, r.city))
     WHERE id = r.id;
  END LOOP;
END;
$$;

-- ---- 4. constraints, trigger, access ---------------------------------------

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
