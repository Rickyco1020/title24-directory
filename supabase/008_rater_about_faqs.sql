-- title24directory.com — "About" text and FAQs on rater pages
--
-- 1. raters.about — a longer description of the business, plain text. Blank
--    lines are kept as paragraph breaks. The short `description` blurb is
--    separate and stays at the top of the page.
--
-- 2. raters.faqs — a JSON array of {"q": "...", "a": "..."}, plain text. The
--    page shows these and builds its FAQPage schema from the same array. An
--    entry missing its question or answer is skipped.
--
-- Both are NULL until filled in, and a NULL section does not render at all.
--
-- THE TEXT MUST COME FROM THE BUSINESS: its own website, an email, a call.
-- Never write or generate it from the business name, and never guess an answer.
-- Leave the column NULL instead. Everything here is public once saved.
--
-- To fill one in (the $$ quotes mean apostrophes need no escaping):
--
--   UPDATE raters
--      SET about = $$First paragraph, from the business.
--
--   Second paragraph.$$,
--          faqs = jsonb_build_array(
--            jsonb_build_object('q', $$First question?$$,  'a', $$Their answer.$$),
--            jsonb_build_object('q', $$Second question?$$, 'a', $$Their answer.$$)
--          )
--    WHERE slug = 'the-listing-slug';
--
-- Rater pages are cached for a day, so an edit can take that long to show.
--
-- The page works before this runs: it reads both columns as missing and leaves
-- the two sections out. Safe to re-run; existing text is not touched.

BEGIN;

ALTER TABLE raters ADD COLUMN IF NOT EXISTS about TEXT;
ALTER TABLE raters ADD COLUMN IF NOT EXISTS faqs JSONB;

-- Guards hand edits: a single {q,a} object or a quoted string would be saved
-- without complaint and then never show up on the page.
ALTER TABLE raters DROP CONSTRAINT IF EXISTS raters_faqs_is_array;
ALTER TABLE raters ADD CONSTRAINT raters_faqs_is_array CHECK (
  faqs IS NULL OR jsonb_typeof(faqs) = 'array'
);

-- The public pages read as anon. Row access is still decided by RLS.
GRANT SELECT (about, faqs) ON raters TO anon, authenticated;

COMMIT;

-- verification ---------------------------------------------------------------
-- Expect: two rows, about / text / YES and faqs / jsonb / YES.
SELECT column_name, data_type, is_nullable
  FROM information_schema.columns
 WHERE table_schema = 'public' AND table_name = 'raters'
   AND column_name IN ('about', 'faqs')
 ORDER BY column_name;

-- Expect: one row, raters_faqs_is_array.
SELECT conname, pg_get_constraintdef(oid) AS definition
  FROM pg_constraint
 WHERE conrelid = 'public.raters'::regclass AND conname = 'raters_faqs_is_array';

-- Expect: four rows, both columns for both roles.
SELECT grantee, column_name
  FROM information_schema.column_privileges
 WHERE table_schema = 'public' AND table_name = 'raters'
   AND column_name IN ('about', 'faqs')
   AND privilege_type = 'SELECT' AND grantee IN ('anon', 'authenticated')
 ORDER BY grantee, column_name;

-- How many listings have each. Expect 0 and 0 on the first run.
SELECT count(about) AS with_about, count(faqs) AS with_faqs FROM raters;
