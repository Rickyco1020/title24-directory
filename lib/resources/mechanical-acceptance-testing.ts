import { CEC_ATT_FAQ } from '@/lib/sources'
import type { Article } from './types'

const article: Article = {
  title: 'Mechanical Acceptance Testing: The Title 24 Test List',
  seoTitle: 'Title 24 Mechanical Acceptance Test List',
  description:
    'The 2025 Title 24 mechanical acceptance tests by NA7 number, who can perform them, who signs the Certificate of Acceptance and how to plan test day.',
  tags: ['HVAC', 'Testing'],
  content: `Mechanical acceptance tests are the code-required checks on HVAC equipment and controls, documented on NRCA forms. Under Section 120.5 of the 2025 Energy Code, the listed systems in nonresidential and hotel/motel buildings must be certified as meeting the acceptance requirements before an occupancy permit is granted. Systems serving healthcare facilities are excepted.

This guide is the test-by-test companion to [what acceptance testing is under Title 24](/resources/what-is-acceptance-testing). Your project only triggers the tests for systems it actually has and that the code covers. The Certificate of Compliance and the plans are where to start building your list.

## The Section 120.5(a) Test List

The list below follows the code’s order. Each procedure is found in Reference Nonresidential Appendix NA7.

### Ventilation and air systems

1. **Outdoor air ventilation (NA7.5.1).** Checks that the system delivers the required outdoor air.
2. **Constant volume, single zone air conditioner and heat pump controls (NA7.5.2).** Checks the thermostat, schedules and unit operation.
3. **Duct leakage (NA7.5.3).** Applies to duct systems subject to testing under Section 120.4(g)1 or the alteration rules in Section 141.0(b)2Di or 2Dii.
4. **Air economizers, DOAS, HRV and ERV systems (NA7.5.4).** Checks free cooling or heat recovery controls and dampers. DOAS means dedicated outdoor air system. HRV and ERV are heat and energy recovery ventilators.
5. **Demand control ventilation (NA7.5.5).** Applies where the code requires ventilation that responds to occupancy. This generally includes spaces designed for 25 or more people per 1,000 square feet served by a system with an air economizer, modulating outside air control or more than 3,000 cfm of design outdoor air. Exceptions apply.
6. **Supply fan variable flow controls (NA7.5.6).** Checks that the fan modulates airflow up and down as demand changes.

Factory calibrated and tested economizers installed by the HVAC manufacturer and certified to the Energy Commission are excused from the functional testing part of NA7.5.4. A second exception addresses certain DOAS, HRV and ERV units, so read it with your designer if you have one.

### Hydronic systems

7. **Hydronic variable flow controls (NA7.5.7 and NA7.5.9).** Checks valve leakage and how the water system controls flow.
8. **Boiler or chiller isolation controls (NA7.5.7).** Applies where Section 140.4(k)2 or 140.4(k)3 requires isolation.
9. **Supply water temperature reset (NA7.5.8).** Applies to hydronic systems that have these reset controls.

### Demand shed, fault detection and storage

10. **Automatic demand shed controls (NA7.5.10).** Checks that cooling setpoints rise in non-critical spaces on a shed signal and return afterward.
11. **Fault detection and diagnostics for packaged direct-expansion units (NA7.5.11).** Checks the FDD function on the unit.
12. **Fault detection and diagnostics for air handlers and zone terminal units (NA7.5.12).** Checks automatic fault detection on that equipment.
13. **Distributed energy storage DX AC systems (NA7.5.13).** Checks installation and operation of this type of storage-assisted cooling.
14. **Thermal energy storage (NA7.5.14).** Verifies the storage system’s design and its control and operation.

### Reset, energy management and other controls

15. **Supply air temperature reset (NA7.5.15).** Checks the reset control.
16. **Condenser water reset (NA7.5.16).** Applies to water-cooled chillers served by cooling towers with these controls.
17. **Energy management control systems.** When one is installed, it must functionally meet all applicable Part 6 requirements. The list gives no NA7 number for this item.
18. **Occupant sensing zone controls (NA7.5.17).** Checks how a zone behaves in occupied standby.
19. **Cooling tower conductivity controls and overflow alarms (NA7.5.18).** Applies to open and closed-circuit cooling towers.

## What a Test Involves

Acceptance requirements combine targeted inspection with functional and performance testing. Most procedures start with construction inspection and then move to functional testing.

For variable air volume outdoor air, the tester first verifies items such as sensor calibration and programmed pre-occupancy purge. Then airflow is measured at a high and a reduced supply airflow. Each reading must be within 10 percent of the total ventilation air in the Certificate of Compliance, and the damper position must stabilize within 5 minutes.

For an economizer, inspection covers items such as the high limit shutoff and a damper that moves freely. In functional testing, a simulated cooling call should drive the damper 100 percent open and the return damper 100 percent closed. With the unit off, the economizer damper should close completely.

## Duct Leakage in Nonresidential Buildings

Duct testing under Section 120.4(g)1 is narrow. A new duct system qualifies only when it serves a constant volume, single zone system, that system serves less than 5,000 square feet of conditioned floor area, and more than 25 percent of the duct surface area is outdoors or in unconditioned space. Healthcare facilities are excluded. Certain alterations to existing buildings also trigger testing. The test must happen before access to ducts and connections is blocked.

Dwelling unit duct testing by ECC raters is a different process and is not covered here. See [duct leakage testing](/resources/duct-leakage-testing).

## Multifamily Systems

Section 160.3(d) requires acceptance tests for multifamily common area systems, on a list much like the one above. For systems serving dwelling units, it covers leakage testing of certain central ventilation ducts (NA7.18.3). It also covers central heat or energy recovery ventilation in buildings with four or more habitable stories (NA7.18.4).

## Who Can Test and Who Signs

Section 120.5(b) says that when certification is required by Part 1, Section 10-103.2, a certified mechanical acceptance test technician (CMATT) must perform the tests. A CMATT working as an employee must be employed by a certified mechanical acceptance test employer. The technician is certified by an Energy Commission approved Acceptance Test Technician Certification Provider and puts a certification ID number on the certificate.

Section 10-103.2 made this requirement start once the Energy Commission found that enough technicians were certified and that the listed industry groups had reasonable access to certification. That has happened. The Energy Commission states that the mechanical requirement took effect April 14, 2021, and that it expects building departments to enforce it on nonresidential permit applications submitted on or after October 1, 2021. Ask any tester for their certification ID number.

The Certificate of Acceptance involves these roles:

- **Responsible person.** A licensed professional in charge of the testing for that scope, who signs to certify compliance.
- **Field technician.** Performs the tests, records results and signs that they are true and correct.
- **Documentation author.** If someone prepares the paperwork, they sign a declaration that it is accurate and complete.
- **Enforcement agency.** Receives the certificate, which is needed for the final Certificate of Occupancy.

The builder also includes a copy in the documents given to the building owner at occupancy. Lighting tests are separate work. See [lighting controls acceptance testing](/resources/lighting-controls-acceptance-testing).

## Scheduling and Finding a Tester

The appendix says acceptance testing does not replace commissioning or test and balance. Some procedures do depend on balancing. Thermal energy storage testing requires completed fluid test and balance, and the lab exhaust procedure relies on a test and balance report.

As practical advice, finish equipment start-up, controls programming and [air balancing](/resources/air-balancing-title-24) before the test visit. Keep roofs, ceilings, mechanical rooms and controls accessible. Have the controls contractor available to set overrides and fix sequences on the spot.

To hire, send your list of NA7 numbers and equipment to the tester and confirm their certification covers each one. You can [find an acceptance tester](/directory?type=acceptance_testing) in the directory.`,
  faqs: [
    {
      q: 'Which mechanical acceptance tests does my project need?',
      a: 'The ones that match the covered systems you are installing or altering. Start with the Certificate of Compliance and the plans, then check them against the list in Section 120.5(a), or Section 160.3(d) for multifamily.',
    },
    {
      q: 'Can the installing mechanical contractor do the acceptance tests?',
      a: 'Only with the right certification. The tests must be performed by a certified mechanical acceptance test technician, and an employee technician must work for a certified acceptance test employer. An installer’s staff would need those certifications.',
    },
    {
      q: 'Do all nonresidential duct systems need a leakage acceptance test?',
      a: 'No. The acceptance test applies to certain new systems that meet all the conditions in Section 120.4(g)1 and to certain alterations. Other new duct systems follow the California Mechanical Code leakage testing requirement.',
    },
    {
      q: 'Is air balancing the same as acceptance testing?',
      a: 'No. The appendix says acceptance testing does not take the place of test and balance or commissioning. Some procedures do rely on balancing results, so plan to balance first.',
    },
    {
      q: 'When should mechanical acceptance testing be scheduled?',
      a: 'Plan it after start-up, controls programming and balancing, and well before you need the occupancy permit. Duct leakage testing has to happen before access to the ductwork is blocked.',
    },
  ],
  related: ['what-is-acceptance-testing', 'air-balancing-title-24', 'lighting-controls-acceptance-testing'],
  sources: [CEC_ATT_FAQ],
}

export default article
