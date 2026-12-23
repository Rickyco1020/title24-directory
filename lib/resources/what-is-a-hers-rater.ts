import { CEC_ECC_PROVIDERS, CEC_HERS_PROVIDERS } from '@/lib/sources'
import type { Article } from './types'

const article: Article = {
  title: 'What is a HERS Rater? (And When Do You Need One)',
  seoTitle: 'What Is a HERS Rater in California',
  description:
    'What a HERS rater, now called an ECC rater, does in California, which tests they run and when your project needs one.',
  tags: ['HERS'],
  content: `A HERS rater is the independent verifier of the energy code world. Much as a building inspector checks that framing matches the plans, a rater checks that certain energy features of a home, such as ductwork, HVAC performance and insulation, were installed and perform the way the Title 24 compliance documents say. The rater does not install the work being checked. They test and inspect it and sign the Certificate of Verification, the CF3R.

Under the 2025 Energy Code, the role has a new name: **ECC rater**. The job is essentially the same, while the program name and provider approvals are new. If your project is under the 2025 code, you hire an ECC rater. If it was applied for under an earlier code, you will still see the HERS name. This article uses both, because California projects under way now use both.

## The Job in Plain Terms

HERS stands for Home Energy Rating System. A rater is certified by an approved provider to perform field verification and diagnostic testing for Title 24 compliance. For the 2025 code, CHEERS is the approved ECC provider and registry.

Three features define the role:

- **Independence.** The rater cannot be an employee of, or have a financial interest in, the builder, designer or subcontractor who signs for the work being verified.
- **Testing.** Much of the work is measurement: pressurizing duct systems, measuring airflow and checking refrigerant charge. Other items are visual inspections against set criteria.
- **A registry record.** The rater’s signed CF3Rs are registered with the provider, and the building department relies on that record to close out the permit.

## What a Rater Actually Tests

Not every energy measure needs a rater. The CF1R for your project lists which measures require field verification. On typical residential work, these are the common ones.

### Duct leakage testing

Using a duct pressurization fan, often called a duct blaster, the rater measures how much air the duct system leaks and compares it with the code’s limit. Loose boots, plenum connections and poorly sealed joints are typical places to look.

### Airflow and fan efficacy

The rater measures the air the system moves and, where required, the fan’s power draw per unit of airflow. Undersized returns and restrictive filters can keep a system from meeting the airflow target.

### Refrigerant charge verification

On air conditioners in Climate Zones 2 and 8 through 15, and on heat pumps in all zones, the 2025 prescriptive rules call for the refrigerant charge to be verified. The rater follows the procedures in the code’s Reference Residential Appendices. See [refrigerant charge verification](/resources/refrigerant-charge-verification).

### Quality insulation installation (QII)

The rater checks that insulation and air sealing were installed properly, without gaps, voids or excess compression. QII is part of the prescriptive requirements for new single-family homes and for additions over 700 square feet, and can also be claimed in an energy model. It has to be inspected at framing and again before drywall.

### Other measures

Depending on the CF1R, verification can also cover items such as whole-house ventilation airflow, kitchen range hood ventilation and blower door testing. The CF1R is the source of truth for what your project needs.

## When Do You Need a Rater?

You need a HERS or ECC rater when your project has measures that require field verification. That commonly includes:

- **New residential construction.** New homes and detached ADUs typically have several verified measures, such as ducts, airflow, ventilation and insulation.
- **HVAC changeouts.** Replacing the air handler, outdoor unit or coil, or installing more than 25 feet of new or replacement duct, generally triggers a duct leakage test. Replacing refrigerant-containing parts can add charge and airflow verification.
- **Additions** where the HVAC system is extended or new ducts are run, or where QII or other measures apply.
- **Remodels** with HVAC or envelope work that the compliance documents flag.

A ductless mini-split has no ducts to leakage-test, though it may still need other verification such as refrigerant charge. A simple project with no flagged measures may need no rater at all. When in doubt, look for the list of required field verification measures on your CF1R.

## HERS vs. ECC: What Changed With the 2025 Code

For permit applications submitted on or after January 1, 2026, the 2025 Energy Code replaces the HERS program with the ECC (Energy Code Compliance) program. In practice:

- The rater’s field role, independent testing and CF3R sign-off, is essentially the same.
- Raters are certified for a specific code cycle, so a HERS certification does not carry over automatically. CHEERS is the approved ECC provider and registry.
- Projects applied for under earlier codes continue under those rules and that terminology.

So on a 2025-code project, ask for an ECC rater and expect the paperwork to be registered through the ECC program. More detail is in [HERS vs ECC raters explained](/resources/hers-vs-ecc-rater).

## How to Hire Well

Book early. Some inspections, QII especially, have a narrow window before walls close. Confirm the rater is certified for your project’s code cycle. Make sure the system will be running and charged on test day, with attic, crawl space and equipment access clear. Choose a rater who lists your city or county in their service area, because long travel affects scheduling. You can [find a certified HERS or ECC rater](/directory) or start with [raters in Los Angeles County](/directory/county/los-angeles). For pricing, see [what a HERS test costs](/resources/hers-test-cost).

If a test fails, the contractor fixes the problem and the rater retests. The passing, registered CF3R is what the building department needs at final. Raters who want to be listed can [get listed free as a rater](/get-listed).`,
  faqs: [
    {
      q: 'Is an ECC rater different from a HERS rater?',
      a: 'It is the same independent field verification role under a new program name. The 2025 Energy Code, for permit applications on or after January 1, 2026, renames HERS to ECC, with CHEERS as the approved provider and registry. Raters must be certified for the code cycle of your project.',
    },
    {
      q: 'Can my HVAC contractor perform the verification on their own install?',
      a: 'No. The rater cannot be an employee of, or have a financial interest in, the company that signs for the installation.',
    },
    {
      q: 'How do I know if my project needs a rater?',
      a: 'Check your CF1R. It lists the measures that require field verification. If measures are listed, you need a rater; if none are, you generally do not.',
    },
    {
      q: 'When should I schedule the rater?',
      a: 'Book as early as you can. Insulation verification has to happen before drywall, and equipment testing happens once the system is installed and running.',
    },
    {
      q: 'What happens if my project fails a test?',
      a: 'The failure is recorded, your contractor corrects the problem and the rater retests. A passing CF3R is needed before final inspection is complete.',
    },
  ],
  related: ['hers-vs-ecc-rater', 'hers-test-cost', 'cf2r-vs-cf3r'],
  place: { kind: 'county', slug: 'los-angeles' },
  sources: [CEC_HERS_PROVIDERS, CEC_ECC_PROVIDERS],
  reportFirst: 'end',
}

export default article
