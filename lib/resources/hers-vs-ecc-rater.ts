import { CEC_ECC_PROVIDERS, CEC_HERS_PROVIDERS } from '@/lib/sources'
import type { Article } from './types'

const article: Article = {
  title: 'HERS Rater vs. ECC Rater: Same Job, New Name Under the 2025 Energy Code',
  seoTitle: 'HERS Rater vs ECC Rater',
  description:
    'HERS and ECC raters are the same field verification role under two program names. Here is why the name changed, which term applies to your permit and the distinction that does matter.',
  tags: ['HERS', 'ECC'],
  content: `They are the same role under two names. If you search for a HERS rater and ignore ECC raters, or the other way around, you can miss people who do the work you need.

California's 2025 Energy Code, effective January 1, 2026, renamed the Home Energy Rating System (HERS) program to Energy Code Compliance (ECC). The name changed and the job is essentially the same: an independent, certified rater tests and verifies energy measures in the field. The rename does not approve anyone automatically, though. Raters are certified for a specific code cycle.

## Which term applies to your project

It follows the code cycle of your permit, which is set by the date the permit application was submitted:

- **Applications before January 1, 2026** stay on the 2022 Energy Code. Your paperwork says **HERS** verification.
- **Applications on or after January 1, 2026** fall under the 2025 Energy Code. Your paperwork says **ECC** verification, and the verifier is an ECC-Rater.

When you contact a rater, the useful question is not which name is on their website. It is whether they are certified for your project's code cycle. [2025 energy code changes](/resources/2025-energy-code-changes) covers the rest of what changed.

## What the rater actually does

The rater comes to the site and tests and inspects the energy measures that your CF1R, the certificate of compliance, lists for verification. Depending on the project, that can include:

- **Duct leakage testing** on new or altered duct systems.
- **Refrigerant charge verification** on new or replaced heat pumps and, in some climate zones, air conditioners.
- **Airflow and fan efficacy measurement**, confirming the system moves the required air at an acceptable electrical cost.
- **Quality Insulation Installation (QII)** inspections where the CF1R calls for them.
- **Ventilation verification**, including whole-dwelling ventilation airflow.

The rater records the results and signs the **CF3R**, the certificate of verification. The building department looks for that registered certificate before closing out the verified measures.

Independence is essential. A rater cannot be an employee of, or have a financial interest in, the builder, designer or subcontractor responsible for the work. The code has a narrow route for rater companies that file a declaration showing their other services are fully separated from their rating work.

## The certificates around the rater

- **CF1R, certificate of compliance.** Prepared for the permit and registered with an ECC-Provider (such as CHEERS for the 2025 code) when field verification is required. It states which measures are to be verified.
- **CF2R, certificate of installation.** Completed by the installing contractors, recording what was installed.
- **CF3R, certificate of verification.** Signed by the HERS / ECC rater after testing, for the measures that require verification.

The rater's part is verification, so test visits have to line up with the work: some inspections, such as QII, happen before drywall, while equipment tests need the system installed and running. More on the last two: [CF2R vs. CF3R: which certificate is which](/resources/cf2r-vs-cf3r).

## The distinction that matters: documentation author vs. rater

The confusing pair is not HERS versus ECC. It is the person who **prepares** the compliance documents versus the person who **verifies** the work in the field.

- The **documentation author**, usually called the Title 24 energy consultant, prepares the CF1R, using CEC-approved software such as CBECC or EnergyPro when the project is modeled. This happens at the design stage.
- The **HERS / ECC rater** tests and inspects what was built and signs the CF3R, during and at the end of construction.

These are two different roles at two different points in the project, and most projects with field verification need both. Hiring a rater does not by itself get you a design that complies, and hiring a consultant does not get your measures verified.

## Raters, acceptance testers and commissioning agents

On the nonresidential side there are separate roles. Residential field verification belongs to the HERS / ECC rater. Acceptance testing of nonresidential mechanical systems and lighting controls involves certified acceptance test technicians. Commissioning is a separate nonresidential scope. A residential rater certification does not cover acceptance testing. See [what an acceptance tester does](/resources/what-is-acceptance-testing).

## How to find and book one

Search under the combined **HERS / ECC Rater** category in the directory. Confirm three things: that the rater is certified for your project's code cycle, that they are independent of your installer, and that they are available when your job needs them. If QII or other construction-stage inspections are on the CF1R, book before framing and insulation are covered.

[Find a HERS / ECC rater in the directory](/directory), or read [What is a HERS rater?](/resources/what-is-a-hers-rater) If you are a certified rater, you can [get listed free](/get-listed).`,
  faqs: [
    {
      q: 'Are HERS raters and ECC raters the same thing?',
      a: 'They are the same role. The 2025 Energy Code renamed the HERS program to ECC, and the field verification job is essentially the same. Certification is tied to a code cycle, so confirm the rater is certified for yours.',
    },
    {
      q: 'My paperwork says ECC but I can only find HERS raters. What do I do?',
      a: 'Contact them and ask whether they are certified as an ECC-Rater for 2025 code work. A website or listing may still use the old name, but the certification has to cover your project\'s code cycle.',
    },
    {
      q: 'Can my HVAC contractor also be my rater?',
      a: 'Not for their own installation. A rater cannot be an employee of, or have a financial interest in, the business responsible for the work being verified.',
    },
    {
      q: 'Is a rater the same as a Title 24 consultant?',
      a: 'No. The consultant, called the documentation author in the code, prepares the CF1R compliance documents. The rater field-verifies the installed work and signs the CF3R. Many projects need both.',
    },
    {
      q: 'Do I need a rater, an acceptance tester or a commissioning agent?',
      a: 'It depends on the project. Residential field verification is the rater\'s scope. Nonresidential acceptance testing and commissioning are separate roles. Your compliance documents show what is required.',
    },
  ],
  related: ['what-is-a-hers-rater', 'cf2r-vs-cf3r', '2025-energy-code-changes'],
  sources: [CEC_HERS_PROVIDERS, CEC_ECC_PROVIDERS],
}

export default article
