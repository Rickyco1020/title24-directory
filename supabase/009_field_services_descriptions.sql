-- title24directory.com — listing descriptions advertise field services only
--
-- The directory covers field verification (CF3R), acceptance testing (NRCA),
-- commissioning (NRCX) and air balancing. 21 descriptions that we wrote when
-- seeding listings also advertised CF1R reports, Title 24 calculations, reports
-- or documentation, load calculations or energy modeling. This takes those words
-- out and adds no claims.
--
-- Only seeded listings are touched: text a business submitted itself is theirs.
-- A row whose description no longer contains the old wording is skipped, so this
-- is safe to run twice, and safe if a listing has been edited since.
--
-- To undo, run the UPDATE again with old_text and new_text swapped in the
-- SET and WHERE lines.
--
-- Two more listings, Energy Consult LLC and Title 24 Calcs, are report and
-- calculation businesses: their own sites offer Title 24 reports, CF1R and
-- energy modeling, and no field testing. They come off the public directory
-- (status pending) instead of having their descriptions trimmed. Nothing is
-- deleted, and their descriptions are left as they were. Either can be
-- approved again in /admin if the firm shows it does field work.
--
-- Run it before deploying, or allow a day for cached pages to refresh.

BEGIN;

UPDATE raters AS r
   SET description = replace(r.description, e.old_text, e.new_text)
  FROM (VALUES
  -- Sacramento Home Energy Rating System
  ('07a39f5e-3ddb-4815-b274-dd74f02fd3d6',
   'refrigerant testing, along with Title 24 and Title 20 compliance documentation. The company states it completes the forms required to open and close building permits and also performs energy audits',
   'refrigerant testing. The company states it also performs energy audits'),
  -- Poppy Energy, LLC
  ('0d5e7cf1-a817-4012-96e5-aa249fd11616',
   'refrigerant charge testing, Title 24 compliance reporting and non-residential HERS rating',
   'refrigerant charge testing and non-residential HERS rating'),
  -- SS Energy
  ('188ddfe7-a264-402c-993a-804b3cb5e948',
   'testing and verification along with Title 24 calculations and CF1R creation, including',
   'testing and verification, including'),
  -- BR Energy Solutions
  ('4a1b37dd-2a79-49d9-965f-c6b10b5b0ffe',
   'providing Title 24 compliance documentation, HERS/ECC testing, Manual J/S/D HVAC design and CALGreen documentation',
   'providing HERS/ECC testing and CALGreen documentation'),
  -- ECC Guys Inc.
  ('4ee835de-9566-4a06-b90d-fcb2b5b227ba',
   'commercial air balancing, Title 24 consulting and calculations, lighting',
   'commercial air balancing, lighting'),
  -- So Cal HERS Raters
  ('57966640-3c17-4b23-9f0c-94e15f6c2669',
   'HERS rater verifications, Title 24 energy calculations, green building consulting (LEED for Homes, GreenPoint Rated), ENERGY STAR Multifamily New Construction certification, TCAC utility allowance calculations and 45L',
   'HERS rater verifications, green building consulting (LEED for Homes, GreenPoint Rated), ENERGY STAR Multifamily New Construction certification and 45L'),
  -- Delta T Energy Consulting
  ('6cfc6cbf-47e5-4081-a1f2-bba91c5c897a',
   'HERS testing, Title 24 documentation, CALGreen inspecting',
   'HERS testing, CALGreen inspecting'),
  -- VCA Green
  ('74c8db77-d2d7-4880-a15c-b77ffa856dcb',
   'Services include Title 24 energy modeling, plan review for energy compliance, HERS testing',
   'Services include HERS testing'),
  -- AHP Testing
  ('e7cafbcf-f183-4e1f-b125-fb4328c3caf2',
   'Additional services include Title 24 compliance reports, building commissioning',
   'Additional services include building commissioning'),
  -- Energy Compliance Services
  ('702c41b4-4867-447c-9d6d-ec6f6d79ca05',
   'Specializes in California Title 24 energy compliance reports and ECC/HERS testing for residential and nonresidential projects statewide. The company also provides building modeling, energy analysis, acceptance testing coordination, and green building consulting.',
   'Specializes in ECC/HERS testing for residential and nonresidential projects statewide. The company also provides acceptance testing coordination and green building consulting.'),
  -- Home Energy Rating Service
  ('73807379-8e0c-4ec4-92b6-ba67dc25e42b',
   'HERS testing and Title 24 consulting company serving Ventura, Los Angeles, San Bernardino and Orange County. Listed services include duct testing, refrigerant charge measurement, fan watt draw, airflow measurement, solar panel inspection, residential and commercial air balancing, Manual J & D, Title 24 calculations, lighting',
   'HERS testing company serving Ventura, Los Angeles, San Bernardino and Orange County. Listed services include duct testing, refrigerant charge measurement, fan watt draw, airflow measurement, solar panel inspection, residential and commercial air balancing, lighting'),
  -- Alternative Energy Systems
  ('c5fcd433-8254-4d98-a83c-3194e5556565',
   'A full service company handling residential and commercial Title 24 energy analysis, with more than 30 years',
   'A full service company with more than 30 years'),
  -- ECO HERS LLC
  ('c7083224-b767-480e-bf09-affdd9c63909',
   'Also prepares Title 24 reports, performs commercial air balancing',
   'Also performs commercial air balancing'),
  -- HERS RATERS SOCAL
  ('d88ff356-5457-40e4-8f78-cb0b8d550cf2',
   'commercial air balancing plus Title 24 consulting and calculations, operating',
   'commercial air balancing, operating'),
  -- NorCal HERS
  ('94fb59c1-cf4b-462d-b07e-ac9724ab035e',
   'air balancing, energy audits and Title 24 reporting',
   'air balancing and energy audits'),
  -- Golden State HERS
  ('b69eedc9-6aa5-42f2-a124-da82258a42b1',
   'HERS testing and Title 24 reports for residential',
   'HERS testing for residential'),
  -- Allied HERS Testing
  ('ffdc5e9d-3124-40aa-9a4e-57d02b5692e7',
   'also prepares CF1R, CF2R and CF3R compliance documentation',
   'also prepares CF2R and CF3R compliance documentation'),
  -- Grizzly HERS Testing
  ('69641260-0a8f-41af-9584-13553c6f0a9c',
   'residential HERS testing, along with Title 24 energy calculations.',
   'residential HERS testing.'),
  -- San Diego HERS Rater
  ('f65ac610-d419-4b32-953f-d5dc0fbaae19',
   'non-residential projects. Also prepares Title-24 calculations for single family, multifamily and non-residential projects through a CABEC Certified Energy Analyst.',
   'non-residential projects.'),
  -- Capital Rating & Documentation Services, Inc. (dba Highland Energy Solutions)
  ('1df61ded-ae2e-4c66-89a8-a7fd243f64bb',
   'mini-split heat pump verifications. The firm also handles Title 24 project management, documentation preparation and permitting for new construction, alterations, remodels and tenant improvements.',
   'mini-split heat pump verifications.'),
  -- Central Valley Raters, Inc.
  ('5954c525-0c87-4425-b0b4-f3f73870e6fd',
   'along with Title 24 inspections and reports. The company',
   'along with Title 24 inspections. The company')
  ) AS e (id, old_text, new_text)
 WHERE r.id = e.id::uuid
   AND r.source = 'seeded'
   AND position(e.old_text IN r.description) > 0;

-- Report and calculation businesses come off the public directory.
-- To undo, set status back to 'approved' for the same two ids.
UPDATE raters
   SET status = 'pending'
 WHERE id IN (
         '344cd84c-691f-4286-812b-843a53477dde',  -- Energy Consult LLC
         'd1bccb6f-6d67-4016-84c4-2ccbed3a0941'   -- Title 24 Calcs
       )
   AND source = 'seeded'
   AND status IN ('approved', 'featured');

COMMIT;

-- Should return no rows.
SELECT id, business_name, description
  FROM raters
 WHERE status IN ('approved', 'featured')
   AND description ~* 'CF-?1R|energy (modeling|analysis)|building modeling|manual j|title[ -]24 (and title 20 )?(energy )?(compliance )?(calculations|reports|documentation|reporting|analysis|consulting)|title[ -]24 inspections and reports|documentation preparation';
