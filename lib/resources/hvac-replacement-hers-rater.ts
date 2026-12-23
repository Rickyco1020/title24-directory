import type { Article } from './types'

const article: Article = {
  title: 'Do You Need a HERS / ECC Rater for an HVAC Replacement in California?',
  seoTitle: 'HERS Rater for HVAC Replacement',
  description:
    'Most permitted HVAC replacements in California need independent HERS / ECC verification. Here is what triggers it, what the rater checks, the paperwork and how to prepare.',
  tags: ['HERS', 'HVAC'],
  content: `## The short answer: usually yes

In most cases, yes. When you replace heating or cooling equipment in a California home, the work needs a permit, and most changeouts need field verification by an independent ECC-Rater (formerly HERS rater). The rater is not your installer, and the verification is a separate appointment and often a separate cost. Knowing what triggers it helps you schedule it so it does not delay your final.

This guide describes the 2025 Energy Code, which applies to permits applied for on or after January 1, 2026. Earlier applications follow the 2022 code. The permit side is covered in [do you need a permit to replace an AC or furnace in California?](/resources/hvac-changeout-permit-california)

## What triggers verification on a changeout

There are two separate triggers, and a job can hit one or both.

**Equipment connected to ducts.** Installing or replacing the air handler, the outdoor condensing unit of a split system, or a cooling or heating coil triggers duct sealing and leakage testing of the connected ducts. A furnace-only replacement can trigger it, with no refrigerant work at all. Exceptions include duct systems with less than 40 linear feet in total, ducts already documented as sealed and verified, and ducts containing asbestos.

**Refrigerant components.** Installing or replacing the compressor, condensing coil, evaporator coil, metering device or refrigerant piping on an air conditioner or heat pump triggers refrigerant charge and airflow verification for heat pumps in every climate zone, and for air conditioners in Climate Zones 2 and 8 through 15. The system's thermostats must also be setback thermostats. A like-for-like swap of the same size counts.

Check your CF1R for the measures on your job, because that is what the building department works from.

## What the rater checks

- **Duct leakage.** The limit for an altered system is 10 percent of system airflow in total, or 7 percent leakage to outside. If neither can be met, all accessible leaks are sealed and checked with a smoke test and visual inspection. See [Duct leakage testing: what it is and how to pass](/resources/duct-leakage-testing).
- **Refrigerant charge.** Where required, the rater verifies the charge. Factory-charged packaged units that are completely replaced are exempt from the charge test. See [refrigerant charge verification](/resources/refrigerant-charge-verification).
- **Airflow.** Alongside the charge check on ducted systems, airflow of at least **300 cfm per ton** of nominal cooling capacity (250 for small duct high velocity systems). There is an alternative procedure for altered systems that cannot reach it.
- **Fan efficacy.** This is not part of a routine changeout. It applies to an entirely new or complete replacement system, meaning the equipment and the duct system are both replaced. Those systems also follow new-construction rules for airflow, generally 350 cfm per ton, and a tighter duct leakage limit.

## The paperwork chain: CF1R, CF2R, CF3R

1. **CF1R, certificate of compliance.** It identifies the equipment scope and the measures that require verification. For a changeout it is commonly the CF1R-ALT-02, registered with an ECC-Provider (such as CHEERS for the 2025 code). Where the building department does not require plans, it may let you register it after the permit is issued, but it must be registered before final.
2. **CF2R, certificate of installation.** Completed by the installing contractor after the work is done, recording what was installed and the installer's own test results.
3. **CF3R, certificate of verification.** Signed by the rater after field testing, for the measures that require verification.

The building inspector checks these registered documents before closing the permit. For more on the last two, see [CF2R vs. CF3R: which certificate is which](/resources/cf2r-vs-cf3r).

## Why your installer cannot verify the work

The state's rules require ECC-Raters and rater companies to be independent. A rater may not have a financial interest in the builder, designer or subcontractor who is responsible for the work, and that includes an employer or employee relationship. The code has a narrow route for rater companies that offer other services and file a declaration showing those services are fully separated from their rating work. If an HVAC contractor offers to have their own employee verify their own installation, that is not independent verification.

## Cases where the job is lighter

**Ductless mini-split changeouts** have no ducts, so there is no duct leakage test. Refrigerant charge verification still applies to heat pumps in all climate zones and air conditioners in Climate Zones 2 and 8 through 15. Some mini-splits are verified by having the rater observe the refrigerant weigh-in, so involve the rater before installation day.

**Furnace-only replacements** can stay gas. The replacement has no refrigerant components, so charge verification is not triggered, but the duct test can be. The code does limit heating fuel in one direction: altered or replacement heating cannot use electric resistance as the primary heat source, except in limited cases where the existing heat is already electric resistance.

## Heat pumps at replacement time

The 2025 alteration rules do not require you to switch to a heat pump when you replace an air conditioner or gas furnace. Some California cities and counties adopt local rules that go beyond the state code, so ask your building department whether anything extra applies where you live.

## How to prepare

- **Pull the permit** before work starts and get the CF1R registered early. Some departments want it before they issue the permit.
- **Book the rater early.** Most tests need the system installed and running, but a weigh-in observation has to happen while the charge goes in.
- **Have the CF2R completed** before the rater's visit, since the rater cannot finish the CF3R without it.
- **Pre-check the basics:** sealed duct connections, correct charge and unobstructed returns.

If a measure fails, the contractor fixes it and the rater tests again. The CF3R is signed when the system passes. To line someone up, [find a HERS / ECC rater for your changeout](/directory), or browse raters by county, starting with [Los Angeles](/directory/county/los-angeles).`,
  faqs: [
    {
      q: 'Is HERS / ECC verification required on every HVAC replacement?',
      a: 'Not every one, but most permitted changeouts of ducted systems need at least a duct leakage test, and replacing refrigerant components adds charge and airflow verification for heat pumps in all climate zones and air conditioners in Climate Zones 2 and 8 through 15. Your CF1R lists the measures required.',
    },
    {
      q: 'Who hires and pays for the rater?',
      a: 'The homeowner can choose and hire the rater, and in practice the contractor often arranges it. Either way the rater must be independent of the business that did the work. Confirm who is scheduling and paying when the job is quoted.',
    },
    {
      q: 'What is the difference between a CF2R and a CF3R?',
      a: 'The CF2R is the installer\'s certificate recording what was installed and tested. The CF3R is the independent rater\'s certificate confirming, after field testing, that the measures requiring verification meet the standard.',
    },
    {
      q: 'Can the permit close if verification fails?',
      a: 'Not while a required measure is failing. The problem has to be corrected and retested, and the building department looks for the registered CF3R before closing out the permit.',
    },
    {
      q: 'Does a mini-split replacement need a rater too?',
      a: 'Often, yes. There is no duct leakage test without ducts, but refrigerant charge verification applies to heat pumps in all climate zones and to air conditioners in Climate Zones 2 and 8 through 15.',
    },
  ],
  related: ['duct-leakage-testing', 'cf2r-vs-cf3r', 'hvac-changeout-permit-california'],
  place: { kind: 'county', slug: 'los-angeles' },
}

export default article
