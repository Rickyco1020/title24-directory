-- title24directory.com — "certified" only beside a certification number
--
-- The site checks nobody's credentials, so a listing is described as certified
-- only where it shows a certification number a visitor can look up. 45 of the
-- 113 listings show one. 24 of the other 68 were called "certified" by the
-- descriptions we wrote when seeding them. This takes that word out of those 24
-- and adds no claims. Where the old sentence named the certifying body, the
-- name stays, so a visitor still knows who to check with.
--
-- Only seeded listings are touched: text a business submitted itself is theirs.
-- A row is skipped if its description no longer contains the old wording, or if
-- it has gained a certification number since, so this is safe to run twice and
-- safe if a listing has been edited.
--
-- Independent of 009 (the two never touch the same words), but the check at the
-- bottom only comes back empty once 009 has run too.
--
-- To undo, run each UPDATE again with the old and new text swapped in the SET
-- and WHERE lines.
--
-- Run it before deploying, or allow a day for cached pages to refresh.

BEGIN;

-- 13 mechanical acceptance test employers seeded with the same sentence.
UPDATE raters AS r
   SET description = replace(
         r.description,
         ', certified as a Mechanical Acceptance Test Employer (ATE) under the California Energy Commission''s ATTCP program by the California State Pipe Trades Council (CSPTC/NITC).',
         ' and Mechanical Acceptance Test Employer (ATE) in the California Energy Commission''s ATTCP program, through the California State Pipe Trades Council (CSPTC/NITC).')
 WHERE r.id IN (
         '400fd31e-715e-423d-b76f-015453271c96',  -- Accel Air Systems, Inc.
         '9c3c691f-03f3-4213-98cf-3dd9e21ed7f1',  -- Airco Mechanical
         '73d8f131-50e7-4c46-931d-eb0e0b2f0e54',  -- All Temperature Service Air Conditioning, Inc.
         '26eb258d-9235-4ca0-83fa-6ec7569fb865',  -- Automated Building Control Solutions
         'd7afd572-69cd-4ec3-8806-b40f0f4794be',  -- Climate Pros, LLC
         '78b16ea8-a309-4513-abd0-1661354f28a6',  -- Dormatech Mechanical Systems, Inc.
         '89b6cee4-7933-40bb-9aeb-d52aa1559e82',  -- Lawson Mechanical
         'c7eb4617-ea5c-4ced-beb9-27f1466c9668',  -- Matrix HG, Inc.
         'def12f61-5c2b-4b96-bc92-5af8384b73b9',  -- Pacific Coast Trane
         '5ff77adf-381d-4401-84c8-a83266ed2487',  -- Pan-Pacific Mechanical
         '801449c0-8dae-445b-bcbd-3aff87151cbf',  -- Patton Air Conditioning
         '9116d618-f4c6-4939-b89e-070bda4a41d7',  -- Strategic Mechanical, Inc.
         'f09d7be5-9142-4668-9fec-a981af7456c8'   -- Therma Holdings LLC
       )
   AND r.source = 'seeded'
   AND coalesce(btrim(r.license_number), '') = ''
   AND position(', certified as a Mechanical Acceptance Test Employer (ATE) under the California Energy Commission''s ATTCP program by the California State Pipe Trades Council (CSPTC/NITC).' IN r.description) > 0;

-- The other 11, one wording each.
UPDATE raters AS r
   SET description = replace(r.description, e.old_text, e.new_text)
  FROM (VALUES
  -- Electrical Lighting Professionals, LLC
  ('1677b079-e737-4bfc-8299-15ec65ac7eb4',
   'An NLCAA-certified Lighting Acceptance Test Employer',
   'An NLCAA Lighting Acceptance Test Employer'),
  -- Roo's Ratings
  ('44c683b4-446e-4399-975c-7b8f047cdf77',
   'is a CHEERS-certified ECC and HERS energy compliance specialist',
   'is an ECC and HERS energy compliance specialist'),
  -- BR Energy Solutions
  ('4a1b37dd-2a79-49d9-965f-c6b10b5b0ffe',
   'run by CABEC Certified Energy Analyst Brandon Rianda,',
   'run by Brandon Rianda,'),
  -- Grizzly HERS Testing
  ('69641260-0a8f-41af-9584-13553c6f0a9c',
   'A California Certified HERS Rater offering',
   'A California HERS rater offering'),
  -- CalHERS Energy
  ('6b79e6f3-f768-4c18-a1d3-dd1967af20c8',
   'as Northern California certified HERS raters and TAB technicians',
   'as Northern California HERS raters and TAB technicians'),
  -- Sacramento HERS Test & Title 24
  ('91c3f5c7-7e63-44af-841b-6d28fa0735a0',
   'indoor air quality testing. The company states it is certified through CalCERTS and CHEERS.',
   'indoor air quality testing.'),
  -- Golden State HERS
  ('b69eedc9-6aa5-42f2-a124-da82258a42b1',
   'The company states it is CalCERTS certified and assists customers',
   'The company states it assists customers'),
  -- Schetter Electric
  ('c325a967-068d-4a23-8a2f-beff2a8b8d74',
   'whose staff includes certified Acceptance Test Technicians',
   'whose staff includes Acceptance Test Technicians'),
  -- Rick's Energy Solutions, Inc.
  ('c4fa867d-283e-4820-825b-9cf69e7c97b8',
   'Certified HERS raters providing California Title 24',
   'HERS raters providing California Title 24'),
  -- Sacramento Home Energy Rating System
  ('07a39f5e-3ddb-4815-b274-dd74f02fd3d6',
   'provides certified HERS testing',
   'provides HERS testing'),
  -- Integrated Power & Lighting, Inc.
  ('ebf71bb8-e15f-45af-a9a2-055533287d64',
   'A CALCTP certified contractor performing',
   'A CALCTP contractor performing')
  ) AS e (id, old_text, new_text)
 WHERE r.id = e.id::uuid
   AND r.source = 'seeded'
   AND coalesce(btrim(r.license_number), '') = ''
   AND position(e.old_text IN r.description) > 0;

COMMIT;

-- Should return no rows: every live listing that still says "certified" shows a number.
SELECT id, business_name, source, description
  FROM raters
 WHERE status IN ('approved', 'featured')
   AND coalesce(btrim(license_number), '') = ''
   AND description ~* '\mcertified\M';
