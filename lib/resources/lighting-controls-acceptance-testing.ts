import { CEC_ATT_FAQ } from '@/lib/sources'
import type { Article } from './types'

const article: Article = {
  title: 'Lighting Controls Acceptance Testing Under Title 24',
  seoTitle: 'Title 24 Lighting Controls Acceptance Testing',
  description:
    'Which lighting control acceptance tests Title 24 requires in California, what the technician checks, who can run the tests and when alterations trigger them.',
  tags: ['Testing', 'Compliance'],
  content: `Lighting control acceptance testing is a functional check of the controls on your project, required before an occupancy permit is granted. Under the 2025 Energy Code, Section 130.4 covers nonresidential buildings and hotels and motels. Healthcare facilities follow OSHPD requirements instead. For the basics of the wider program, see [what acceptance testing is](/resources/what-is-acceptance-testing). This guide is for the electrical contractor, general contractor or owner who needs the lighting details.

## Which Lighting Tests Your Project Triggers

Section 130.4(a) applies to indoor and outdoor lighting and receptacle controls installed to comply with the sections it lists, including 130.1, 130.2, 130.5, 140.6 and 110.12. The tests are in Reference Nonresidential Appendix NA7:

- **Daylight responsive controls**, NA7.6.1.
- **Shut-off controls**, NA7.6.2.
- **Demand responsive lighting controls**, NA7.6.3.
- **Institutional tuning**, where the project claims that Power Adjustment Factor (PAF), NA7.6.4.
- **Demand responsive controlled receptacles**, NA7.6.5.
- **Outdoor lighting controls**, NA7.8.

The plans and the Certificate of Compliance are where to look for the list that applies to your job.

### Installation certificates are a separate item

Section 130.4(b) also calls for a Certificate of Installation, as applicable, for these items:

- **Lighting control system:** confirms it meets Section 110.9 and NA7.7.1.
- **Energy management control system (EMCS) used as a lighting control:** confirms it functionally meets the requirements for each use and NA7.7.2.
- **Interlocked lighting systems:** confirms they comply with Section 140.6(a)1 and NA7.7.4.
- **Lighting controls earning a PAF:** confirms they comply with Section 140.6(a)2 and NA7.7.5.
- **Added wattage for a videoconference studio:** confirms it complies with Section 140.6(c)2Gvii and NA7.7.6.

## What the Indoor Tests Check

**Daylight responsive controls.** The technician confirms the daylit zones are on the plans and separately controlled, then simulates or provides no daylight, bright daylight and partial daylight. A stepped system with no control step between on and off skips the partial daylight test. In the bright test, controlled lighting power must drop at least 90 percent, or 100 percent in parking garages.

**Occupancy sensing controls.** The technician simulates empty and occupied spaces. Lights must go off, or partially off where that is the control type, within 20 minutes of the space becoming unoccupied. Offices larger than 250 square feet with multi-zone sensing have their own procedure, which tests each zone’s response and size.

**Automatic time switches.** The technician checks the programmed weekday, weekend and holiday schedules, date, time and any battery backup. The functional test confirms the lights shut off and that the manual override limit is set correctly, generally no more than 2 hours.

**Demand responsive lighting.** The technician simulates a demand response event and measures the reduction by illuminance or electric current. The reduction must be at least 15 percent, and the test also checks behavior at minimum output.

**Institutional tuning.** The technician measures light output or power with and without the tuning limit. The tuned value must be 85 percent or less of the untuned value.

**Controlled receptacles.** A simulated demand response event must de-energize the controlled outlets, and they cannot be overridden back on during it.

### Sampling

Not every identical device has to be tested. In general, a project with up to five indoor daylight photocontrols, or up to seven occupant sensors, enclosed spaces or outdoor devices for a given test, has all of them tested. Above that, similar items can be sampled at set ratios. Photocontrols serving more than 5,000 square feet of daylit area must all be tested. If the sampled item fails, the rest of its sample group must be tested. For institutional tuning, another group of seven areas must be tested. Rules differ by test, so let the technician set the sample from the NA7 text.

## Outdoor Lighting Control Tests

For **motion sensors** (NA7.8.1), the technician checks placement and coverage, triggers the sensor and then leaves the area. Lights must turn on immediately. Within 15 minutes of the area emptying, they must turn off or drop by 50 to 90 percent.

For **photocontrols** (NA7.8.2), a simulated daytime must turn the controlled luminaires off and a simulated night must turn them on.

NA7.8 also includes **automatic scheduling controls** (NA7.8.5). The technician compares the programmed on and off schedules with the construction documents and tests day, occupied night and unoccupied night conditions.

## Inspection, Testing and Who Signs

Each test starts with a construction inspection: the controls are installed, match the plans and are set up as required. Functional testing follows, where the controls are operated and the results recorded.

The field technician performs the procedures and signs the Certificate of Acceptance. A Responsible Person also signs it. That person must be a licensed professional eligible to take responsibility for that scope of design, construction or installation. The same person may do both jobs if qualified.

Under Section 130.4(c), the testing must be done by a Certified Lighting Controls Acceptance Test Technician. A technician working as an employee must be employed by a Certified Lighting Controls Acceptance Test Employer, and the technician’s certification number goes on the certificate. Section 10-103.1 made the certification requirement start once the Energy Commission found that enough technicians were certified and that industry groups had reasonable access to certification. The Energy Commission states that it has applied to lighting controls acceptance tests since July 1, 2014.

## Multifamily Common Areas and Alterations

Multifamily common use areas have a parallel rule in Section 160.5(e), with the same NA7.6 and NA7.8 procedures for the controls that section covers.

For alterations in nonresidential and hotel or motel buildings, Section 141.0(b)2 includes these triggers:

- Lighting installed in a space for the first time must meet Section 130.4.
- Indoor alterations that include 10 percent or more of the luminaires serving an enclosed space must meet the alteration requirements, subject to exceptions.
- Section 130.4 acceptance testing is not required where lighting controls are added to control 20 or fewer luminaires.
- Alterations to covered outdoor lighting systems must meet the applicable requirements of Section 130.4, with the same 20 luminaire exception for added controls.

Other exceptions to the indoor rule include certain one-for-one replacements and alterations limited to adding controls or replacing lamps, ballasts or drivers. Check the full list against your scope.

## Getting Ready and Finding a Tester

These steps are practical advice, not code requirements:

1. Have the installer program and commission every control before test day.
2. Test daylight controls after furniture and finishes are in, because they can change the light a sensor and task area receive.
3. Give the technician plans, schedules, sensor locations and access to panels.
4. Book the visit early enough to fix and retest before you need occupancy.

Acceptance testing does not replace [building commissioning](/resources/title-24-commissioning-requirements), and HVAC has its own [mechanical acceptance tests](/resources/mechanical-acceptance-testing). You can [find an acceptance tester](/directory?type=acceptance_testing) in the directory. Ask for lighting controls certification specifically, and confirm who their certified employer is.`,
  faqs: [
    {
      q: 'Which lighting controls need acceptance testing under Title 24?',
      a: 'Daylight responsive, shut-off, demand responsive lighting and outdoor lighting controls installed to comply with the code, plus demand responsive controlled receptacles and lighting claiming the institutional tuning adjustment. Your plans and Certificate of Compliance are where to find the list for your project.',
    },
    {
      q: 'Can our electrician do the lighting acceptance tests?',
      a: 'Only if the electrician is a Certified Lighting Controls Acceptance Test Technician. A technician working as an employee must also be employed by a Certified Lighting Controls Acceptance Test Employer.',
    },
    {
      q: 'Does every sensor have to be tested?',
      a: 'Not always. NA7 allows sampling of similar sensors and spaces on larger projects, with ratios that differ by test. If the sampled item fails, the rest of its group must be tested.',
    },
    {
      q: 'Do lighting alterations trigger acceptance testing?',
      a: 'They can, depending on the scope. Testing under Section 130.4 is not required for alterations where lighting controls are added to control 20 or fewer luminaires, and other exceptions apply to the alteration rules themselves.',
    },
    {
      q: 'When should we schedule the lighting tester?',
      a: 'Contact one early, and set the test date for after the controls are installed, programmed and checked by the installer. Leave time for corrections and retesting before you need the occupancy permit.',
    },
  ],
  related: ['what-is-acceptance-testing', 'mechanical-acceptance-testing', 'title-24-commissioning-requirements'],
  sources: [CEC_ATT_FAQ],
}

export default article
