import type { Article } from './types'

const article: Article = {
  title: "CF2R vs CF3R: What's the Difference?",
  seoTitle: 'CF2R vs CF3R Explained',
  description:
    'The CF2R is the installer’s certificate and the CF3R is the independent rater’s. Who signs each form, what it declares and what happens when a test fails.',
  tags: ['Forms'],
  content: `If you build or remodel a home in California, you will run into two form names: CF2R and CF3R. They sound alike and travel together, but different people sign them for different reasons, and one cannot substitute for the other.

The short version: the **CF2R is the installer’s certificate**. The person responsible for the construction or installation signs it to declare the work conforms to the code and the approved plans. The **CF3R is the verifier’s certificate**. An independent, certified HERS rater, called an ECC rater under the 2025 Energy Code, signs it after field verification or diagnostic testing. One form says the work was installed correctly. The other says someone independent checked, and it passed.

These are the residential form names. Nonresidential and multifamily projects use differently named certificates.

## Where Both Forms Sit in the Compliance Chain

Title 24 documentation moves through a project in a set order.

### Step 1: CF1R, at permit

The CF1R, the Certificate of Compliance, is prepared before construction, often by a Title 24 energy consultant. It records the energy features the project relies on to comply, whether that is shown with the prescriptive checklist or with approved performance software that models the design. It also lists which measures require field verification. That list is what creates CF3R work later. See [what is a CF1R?](/resources/what-is-a-cf1r)

### Step 2: CF2R, during construction

As the work is completed, the responsible installers sign the CF2R forms covering it: insulation, windows, HVAC, water heating and so on. The forms declare that what was installed conforms to the approved plans and the code.

### Step 3: CF3R, before final

For the measures flagged on the CF1R, a certified rater tests or inspects the work and then signs the CF3R. The building department needs the required CF2Rs and CF3Rs in order to close out the permit.

## The CF2R in Detail

### Who signs it

The responsible person: whoever is in charge of the construction or installation and is eligible under the Business and Professions Code to take responsibility for it, or their authorized representative under a written agreement. Usually each trade contractor signs for its own scope. The code also allows the person with chief responsibility for the construction, such as a general contractor, to sign for the whole project.

### What it actually declares

That the installed features, materials and equipment conform to the applicable codes and to the plans and specifications the building department approved. It is a signed declaration, so installers should read the CF1R before they install, not after.

### When it is filed

During and just after installation, trade by trade. A common practical mistake is leaving CF2Rs to the end of the job. Collect them as each trade finishes so you are not chasing a subcontractor for a signature the week of final inspection.

## The CF3R in Detail

### Who signs it

The certified HERS or ECC rater who performed the field verification and diagnostic testing. Under the 2025 Energy Code, which applies to permit applications submitted on or after January 1, 2026, the HERS program becomes the ECC (Energy Code Compliance) program. The job is the same: independent field verification and diagnostic testing. CHEERS is the approved 2025 ECC provider and registry.

### Why independence matters

A rater cannot have a financial interest in the builder, designer or subcontractor who signs for the work, and that includes being their employee. A rater also cannot do construction work on a project where they are expected to verify it. The verification program exists to protect owners from poor construction and installation, so the check has to come from someone with no stake in the result.

### What gets verified

Not everything on a project gets a CF3R. Only the measures flagged for field verification do. On a typical residential job that can include duct leakage testing, refrigerant charge verification, system airflow and fan efficacy, and quality insulation installation (QII). In some multiple-dwelling projects, such as production homes, the code allows a rater to test a sample of a group instead of every unit.

## What Happens When a CF3R Test Fails

The measure does not pass, and the failure is recorded in the registry. The job is not dead. The installer corrects the problem, for example by sealing duct leaks, correcting the refrigerant charge or fixing restricted airflow, and the rater retests. Only a passing result produces the CF3R you need for final. Leave room in the schedule for a possible retest and book the rater as soon as the system is ready, not the day before final inspection.

## A Practical Checklist for Builders and GCs

1. **Read the CF1R before rough-in.** It tells you which measures will need a rater.
2. **Brief every trade on their CF2R obligation** before they start, not after they leave.
3. **Book the rater early.** Some verifications happen before work is covered. QII, for example, has to be checked before drywall closes the walls.
4. **Collect CF2Rs as trades finish** and confirm they are registered.
5. **Have the system running and accessible** on rater day: equipment reachable and attic and crawl access clear.

## The Bottom Line

CF2R is the installer’s declaration for the work performed. CF3R is the independent rater’s result, only for the measures that need field verification. On a project that needs verification, both are registered and both are checked, so final depends on having the right ones signed by the right people. If you need copies later, see [how to find CF2R and CF3R documents](/resources/how-to-find-cf3r-registry). To line up a verifier, [find a certified HERS or ECC rater](/directory), and read [what is a HERS rater?](/resources/what-is-a-hers-rater) for more on the role. Raters can [get listed free](/get-listed).`,
  faqs: [
    {
      q: 'Can the installing contractor sign the CF3R if they are also a certified rater?',
      a: 'No. A rater cannot have a financial interest in the builder, designer or subcontractor who signs for the work, so a contractor cannot verify their own installation. Verification has to come from an independent rater.',
    },
    {
      q: 'Does every project need a CF3R?',
      a: 'No. Only projects with measures that require field verification need CF3Rs. Some simple alterations need CF2Rs only, and for work such as a water heater or window replacement the building department may choose not to require compliance documents. HVAC changeouts and new construction commonly trigger verification.',
    },
    {
      q: 'What changed under the 2025 Energy Code?',
      a: 'For permit applications submitted on or after January 1, 2026, the HERS rater role is renamed the ECC rater under the Energy Code Compliance program, with CHEERS as the approved provider and registry. The CF1R, CF2R and CF3R chain works the same way.',
    },
    {
      q: 'Can final inspection happen before the CF3R is registered?',
      a: 'Not when the project requires field verification. The building department has to confirm that the required Certificates of Installation and registered Certificates of Verification are available before final inspection is complete.',
    },
    {
      q: 'Who hires the rater?',
      a: 'Usually the builder, general contractor or homeowner arranges the rater, and on an HVAC changeout the installing contractor often schedules one. Whoever books the visit, the rater has to be independent of the people who did the work.',
    },
  ],
  related: ['what-is-a-cf1r', 'what-is-a-hers-rater', 'how-to-find-cf3r-registry'],
}

export default article
