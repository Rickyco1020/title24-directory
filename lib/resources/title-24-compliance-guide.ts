import { CEC_ECC_PROVIDERS, CEC_HERS_PROVIDERS } from '@/lib/sources'
import type { Article } from './types'

const article: Article = {
  title: "California Title 24 Compliance: A Builder's Guide",
  seoTitle: "Title 24 Compliance: Builder's Guide",
  description:
    'How California Title 24 compliance works for builders: which projects it covers, the CF1R, CF2R and CF3R chain, what changed in the 2025 code and how to stay on schedule.',
  tags: ['Compliance'],
  content: `Title 24 compliance is not a single permit form. It is a chain that runs from design, through installation, to independent field testing, and a break at any link can hold up final inspection. This guide follows the path in the order it happens, so a builder, GC or homeowner managing their own project can see where each document comes from, who is responsible for it and where jobs tend to stall.

## What Title 24 Actually Is

Title 24, Part 6 of the California Code of Regulations is the state’s Building Energy Efficiency Standards. It sets minimum efficiency requirements for the building envelope (insulation, windows, air leakage), heating and cooling, water heating, lighting and solar. The California Energy Commission updates the standards every three years, and cities and counties enforce them through the building permit process. When people in the trades say “Title 24,” they usually mean Part 6, the energy code.

Two points matter for planning. First, the code that applies to your project is set by the date your permit application is submitted, not when you designed or started the job. Applications submitted on or after January 1, 2026 fall under the 2025 Energy Code; earlier applications stay under the 2022 code. Second, many requirements vary by climate zone. California has 16 building climate zones, and values such as insulation levels, window performance, cool roof rules and solar sizing depend on the zone.

## Which Projects Need to Comply

As a working rule, Title 24 applies to permitted work that creates conditioned space or changes energy-using systems:

- **New construction.** New homes, detached ADUs and new nonresidential buildings meet the newly constructed building requirements, including solar PV where the code calls for it.
- **Additions.** New conditioned floor area must comply. On the performance path, the project can model the addition alone or together with the existing building and any alterations. Converting a garage or other unconditioned space into living space counts as an addition.
- **Alterations.** HVAC changeouts, window replacements, water heater replacements and conversions of space that is already conditioned (including a JADU carved out of existing living space) follow the alteration rules, not the new-construction rules.
- **Cosmetic work.** Paint, cabinets and similar finish work generally does not trigger the energy code.

Legalizing unpermitted work goes through a new permit, so it is checked against the code in effect on the date you apply.

## The Three Documents a Residential Project Runs On

Nonresidential and multifamily projects use differently named certificates, and nonresidential work adds [acceptance testing](/resources/what-is-acceptance-testing).

### CF1R: Certificate of Compliance, at permit

The CF1R, often just called the Title 24 report, goes in with the permit application and must be approved by the building department. A Title 24 energy consultant commonly prepares it in CEC-approved software such as CBECC or EnergyPro. It lists the features the design relies on, such as insulation values, window U-factors and solar heat gain, equipment efficiencies, duct requirements and solar size where required, plus the measures that will need field verification. Everything downstream is checked against it.

There are two ways to comply. The **prescriptive path** is a checklist: the building meets each prescriptive requirement for its climate zone. The **performance path** models the whole building against a standard design, so a stronger component can offset a weaker one. See [what is a CF1R?](/resources/what-is-a-cf1r)

### CF2R: Certificate of Installation, during construction

The people responsible for installation sign CF2Rs declaring that the work conforms to the code and the approved plans. Collect them trade by trade during construction. When a project needs field verification, they are registered with an ECC provider.

### CF3R: Certificate of Verification, before final

For measures that require field verification, a certified, independent rater tests or inspects the work and signs the CF3R. Under the 2025 code that is an **ECC rater** (the renamed HERS rater). CHEERS is the approved 2025 ECC provider and registry where the documents are registered. Without the passing CF3Rs your project needs, final inspection is not complete. See [CF2R vs CF3R: what’s the difference?](/resources/cf2r-vs-cf3r)

## What Changed Under the 2025 Energy Code

For permit applications on or after January 1, 2026:

- The HERS program is now the ECC program, with the same independent verification role.
- The baseline for new single-family homes uses a heat pump for both space heating and water heating in every climate zone. Gas equipment is still possible in many cases, but it generally has to be offset elsewhere in the design.
- Minimum wall insulation went up, to R-15 in 2x4 framing and R-21 in 2x6 framing.
- Maximum window U-factors tightened in several climate zones.

The document chain stays the same. See [what changed in the 2025 Energy Code](/resources/2025-energy-code-changes) for details.

## How to Keep a Project on Schedule

1. **Get the CF1R done from complete plans.** Missing window schedules or undecided equipment slow the report down.
2. **Go through the verification list with your subs.** Everyone should know at rough-in which measures a rater will test.
3. **Hire the rater early.** This matters most for insulation verification, which has to happen before drywall.
4. **Collect CF2Rs as trades finish.** Do not start collecting paperwork the week of final.
5. **Schedule testing with the system running** and access clear, and leave room for a retest if a duct or airflow number misses.

Also check battery-ready requirements on the plans. For one and two unit homes with electrical service over 125 amps, the code requires either battery-ready interconnection equipment or a dedicated raceway to a backup loads panel, along with four identified branch circuits, a 225 amp minimum main panel busbar and reserved space for transfer equipment. It does not require installing a battery.

## Who Does What at a Glance

- **Energy consultant:** prepares the CF1R, and registers it when field verification is required.
- **Installing trades:** build to the approved plans and sign CF2Rs.
- **HERS or ECC rater:** independently verifies flagged measures and signs CF3Rs.
- **Builder or GC:** coordinates the sequence, collects the paperwork and calls for final.
- **Building department:** approves the CF1R with the permit and checks the required CF2Rs and CF3Rs at final.

When you need a verifier, [find a certified HERS or ECC rater](/directory) or [find raters by climate zone](/directory/zone/9).`,
  faqs: [
    {
      q: 'Which code cycle applies to my project, 2022 or 2025?',
      a: 'The one in effect on the date your permit application is submitted. On or after January 1, 2026 means the 2025 Energy Code; before that, the 2022 code.',
    },
    {
      q: 'Do I need Title 24 compliance for a garage conversion or JADU?',
      a: 'Yes. Turning an unheated garage into living space counts as an addition, while a JADU made from already conditioned space is usually handled as an alteration. Neither is a newly constructed building, so the new-construction solar requirement generally does not apply.',
    },
    {
      q: 'What paperwork does the building department want at final inspection?',
      a: 'For a home, the approved CF1R, the CF2R forms from the installers and, when field verification is required, registered CF3R forms from the rater.',
    },
    {
      q: 'Can my HVAC contractor do the verification testing on their own install?',
      a: 'No. The rater must be independent, which rules out being an employee of, or having a financial interest in, the company that signs for the installation.',
    },
    {
      q: 'What commonly delays a final?',
      a: 'Paperwork and timing: a missing CF2R, a rater booked too late, or a failed field test with no room in the schedule for the fix and retest.',
    },
  ],
  related: ['what-is-a-cf1r', 'cf2r-vs-cf3r', '2025-energy-code-changes'],
  sources: [CEC_HERS_PROVIDERS, CEC_ECC_PROVIDERS],
  reportFirst: { afterHeading: 'The Three Documents a Residential Project Runs On' },
}

export default article
