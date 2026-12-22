import type { Article } from './types'

const article: Article = {
  title: 'What Is Acceptance Testing Under Title 24?',
  seoTitle: 'Title 24 Acceptance Testing Explained',
  description:
    'What Title 24 acceptance testing covers in nonresidential and multifamily buildings, who has to be certified to perform it and how it fits into project closeout.',
  tags: ['Compliance'],
  content: `Acceptance testing is the code’s functional check on specific building systems. It applies to nonresidential buildings, hotels and motels, and to certain systems in multifamily buildings. Before an occupancy permit is granted, the systems covered have to be tested using the procedures in Reference Nonresidential Appendix NA7, and a Certificate of Acceptance goes to the building department. The tests ask one question: does this system work the way the plans and the Energy Code require?

Teams that leave it to the end of a project tend to scramble. Teams that plan for it at design stage have far less trouble.

## Acceptance Testing vs. ECC Verification vs. Commissioning

These three are easy to confuse, and they are not interchangeable.

### Acceptance testing (NRCA)

Acceptance tests are code-required functional tests of specific systems, documented on NRCA forms. For lighting controls and mechanical systems, a certified acceptance test technician performs them. If your compliance documents call for acceptance tests, they have to be done before occupancy.

### ECC field verification (CF3R)

This is the residential program: an independent ECC rater (formerly HERS rater) tests measures such as duct leakage and refrigerant charge in dwellings and signs verification forms. It uses different forms and a different certification. See [HERS vs ECC raters explained](/resources/hers-vs-ecc-rater).

### Commissioning

Commissioning is a broader quality process tied to the owner’s project requirements, covering design review, a commissioning plan, functional performance testing and a report. The Energy Code requires it for nonresidential buildings with 10,000 square feet or more of conditioned space, and requires a design review for smaller ones. Acceptance testing checks specific systems against specific test procedures. A project can need both, and one does not replace the other. The directory also lists [commissioning agents](/directory?type=commissioning).

## Which Systems Commonly Require Acceptance Testing

The exact list comes from your project’s compliance documents. Common items include:

- **HVAC unit controls and economizers.** Testing confirms that controls, dampers and economizer operation respond as required.
- **Ventilation.** Outdoor air systems, and demand control ventilation where the code requires it.
- **Duct leakage** on duct systems that are subject to the code’s sealing and testing rules.
- **Lighting and receptacle controls.** Daylight responsive controls, automatic shut-off controls and demand responsive controls.
- **Outdoor lighting controls.**
- **Fault detection and diagnostics (FDD)** on equipment where it is required.

The mechanical and lighting lists are longer than this and include items such as variable flow controls, supply air temperature reset and thermal energy storage. Some other items, such as certain windows and refrigeration equipment, have their own acceptance procedures.

In multifamily buildings, mechanical acceptance testing covers common area systems and certain central ventilation systems serving dwelling units, and lighting control tests cover common use areas.

## Who Is Allowed to Perform It

Lighting control and mechanical acceptance tests must be performed by a **certified Acceptance Test Technician (ATT)**. A technician who works as an employee must be employed by a certified **Acceptance Test Employer (ATE)**. Certification is issued by Energy Commission approved certification providers, and the two tracks are separate:

- **Lighting controls** technicians, required since July 2014.
- **Mechanical** technicians. The requirement took effect April 14, 2021, and the Energy Commission expects building departments to enforce it on nonresidential permit applications submitted on or after October 1, 2021.

A technician may only perform the tests their certification covers. An installing contractor’s staff cannot do these tests on the strength of having installed the system; they need the certification. The technician who ran the tests signs the Certificate of Acceptance, and so does the person responsible for that scope of work.

## How the Process Works on a Real Project

1. **Design and permit.** The plans and compliance documents identify the acceptance requirements. Note them now, not at closeout.
2. **Installation and start-up.** The trades install and start the systems. Testing a system that has not been properly started up wastes the trip.
3. **Functional testing.** The technician runs the NA7 procedures system by system, operating controls, simulating conditions and recording results.
4. **Correction and retest.** The installing trade fixes anything that fails and the system is retested.
5. **Documentation to the building department.** The signed Certificates of Acceptance join the compliance paperwork reviewed before occupancy, and copies go to the building owner.

## Why Projects Fail or Stall

The problems are usually ordinary: a control that was specified but never configured, a sensor that was not calibrated, an economizer damper that does not move through its full range, or lighting controls that were wired but never programmed. Scheduling is another trap. If the tester arrives after ceilings are closed, a small fix can turn into demolition. Paperwork is the third: if nobody owns the list of required tests, a missed system may surface at inspection.

To avoid all three, pull the list of acceptance tests from the compliance documents at permit, confirm your tester early, finish start-up before test day and keep access open until testing passes.

## Who Hires the Acceptance Tester, and When

The general contractor, the building owner or the mechanical or electrical contractor usually engages the tester. Line one up once the permit documents show which tests are required, well before anyone wants occupancy, because calendars can be tight near project completion. You can [find an NRCA acceptance tester](/directory?type=acceptance_testing) in the directory and filter by location. Confirm that the technician’s certification covers your systems before you book. Testers can [get listed free as an acceptance tester](/get-listed).`,
  faqs: [
    {
      q: 'Is acceptance testing the same as HERS or ECC verification?',
      a: 'No. HERS or ECC verification is the residential field verification program. Acceptance testing covers specified systems in nonresidential, hotel and motel, and multifamily buildings, and is documented on a Certificate of Acceptance.',
    },
    {
      q: 'Is acceptance testing the same as commissioning?',
      a: 'No. Commissioning is a broader process tied to the owner’s project requirements. Acceptance testing is the code-required functional testing of specific systems. A project may need both.',
    },
    {
      q: 'Who can legally perform acceptance tests in California?',
      a: 'For lighting controls and mechanical systems, a certified Acceptance Test Technician whose certification covers that type of work. A technician working as an employee must be employed by a certified Acceptance Test Employer.',
    },
    {
      q: 'When should we schedule acceptance testing?',
      a: 'After the systems are installed, started up and configured, before ceilings and finishes close off access, and well before you need the occupancy permit.',
    },
    {
      q: 'What happens if a system fails its acceptance test?',
      a: 'The installing trade corrects the problem and the system is retested. It cannot be certified as meeting the acceptance requirements until it passes.',
    },
  ],
  related: ['hers-vs-ecc-rater', 'title-24-compliance-guide', 'cf2r-vs-cf3r'],
}

export default article
