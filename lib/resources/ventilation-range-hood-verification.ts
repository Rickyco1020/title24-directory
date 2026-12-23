import { CEC_ECC_PROVIDERS } from '@/lib/sources'
import type { Article } from './types'

const article: Article = {
  title: 'Whole-House Ventilation and Kitchen Range Hood Verification',
  seoTitle: 'Title 24 Ventilation and Range Hood Verification',
  description:
    'What the 2025 Energy Code requires for home ventilation and kitchen range hoods, what a rater field verifies, how airflow is measured and how to prepare.',
  tags: ['HERS', 'HVAC'],
  content: `If your compliance paperwork lists indoor air quality (IAQ), mechanical ventilation or kitchen range hood verification, the 2025 Energy Code is asking for two things. The system has to meet the ventilation rules, and certain parts of it have to be checked in the field.

New dwelling units need mechanical ventilation that meets ASHRAE Standard 62.2 as amended by Title 24. For single-family homes, those amendments are in Section 150.0(o). Opening windows is not a permissible way to provide the required whole-dwelling ventilation airflow.

## What Gets Field Verified

Section 150.0(o)2 lists three field verification items.

1. **Whole-dwelling unit ventilation airflow.** The installed system is measured to confirm it delivers the required airflow. Systems with multiple operating modes are tested in all modes designed to comply.
2. **Vented kitchen range hoods.** The installed model is checked against certified ratings for airflow or capture efficiency, and for sound.
3. **HRV and ERV fan efficacy.** A heat or energy recovery ventilator serving a single dwelling unit must have a fan efficacy of 1.0 W/cfm or less, confirmed by field verification.

The verification is done by a certified ECC rater, formerly called a HERS rater. The rater has to be independent of the builder and of the subcontractor who installed the work. See [what a HERS rater does](/resources/what-is-a-hers-rater).

## How Ventilation Airflow Is Measured

The required rate is based on the dwelling’s floor area and number of bedrooms. Detached homes, and attached units that do not share ceilings or floors with other units or certain other spaces, may reduce the mechanical rate with an infiltration credit. Vertically attached units may not.

The rater measures at the fan’s inlet or outlet grilles with a flow hood, flow grid or other airflow measuring device, following Reference Appendix RA3.7.

- **Supply or exhaust systems.** The measured airflow must be at least the rate required by the Standards or the Certificate of Compliance. If several fans are meant to run together to reach that rate, they are measured while all are running.
- **Balanced systems.** The supply and exhaust sides must run together from a shared control. Each side is measured. The two readings must be within 20 percent of each other, and their average must meet the required rate.

## What the Range Hood Verification Checks

This check is often misunderstood. Under RA3.7.4.3 it is a visual inspection of the installed hood against a certified product directory: the Home Ventilating Institute (HVI) directory, the Association of Home Appliance Manufacturers (AHAM) directory or another directory the Energy Commission approves. The rater records:

- The manufacturer and model number.
- That the model is listed in the directory.
- The rated airflow or rated capture efficiency.
- The sound rating.

The rated airflow or capture efficiency must meet or exceed the requirement, and the sound rating must be no louder than the maximum allowed. A hood that is not listed does not comply.

The requirement for a vented hood depends on floor area and range fuel. It can be met with either capture efficiency (CE) or airflow:

- **Over 1,500 square feet:** electric 50% CE or 110 cfm; natural gas 70% CE or 180 cfm.
- **Over 1,000 to 1,500 square feet:** electric 50% CE or 110 cfm; natural gas 80% CE or 250 cfm.
- **750 to 1,000 square feet:** electric 55% CE or 130 cfm; natural gas 85% CE or 280 cfm.
- **Under 750 square feet:** electric 65% CE or 160 cfm; natural gas 85% CE or 280 cfm.

Other kitchen exhaust fans, including downdraft units, have a separate demand-controlled rate of 300 cfm. Enclosed kitchens have the option of continuous exhaust instead.

## What Installers Often Miss

- **Installed airflow of local exhaust.** The installer has to verify kitchen and bath exhaust, either by measuring it or by using the prescriptive duct sizing table. The table route is limited to total duct length of 25 feet or less, no more than three elbows and a properly sized exterior termination. A listed hood alone does not satisfy this.
- **Switch label.** A manual on-off control for whole-dwelling ventilation needs a label with this text or equivalent: “This switch controls the indoor air quality ventilation for the home. Leave switch in the ‘on’ position at all times unless the outdoor air quality is very poor.”
- **Filtration.** Where the filtration rules apply, such as supply-only ventilation and the supply side of balanced systems bringing in outdoor air, filters must be MERV 13 or an equivalent particle size rating. Filters must be accessible and the filter location labeled.
- **Central fan integrated systems.** Running the air handler continuously is not allowed as the ventilation method. A motorized outdoor air damper and controls that track ventilation run time are required.

## Additions, Alterations and Multifamily

For single-family additions, whole-dwelling ventilation airflow is not required when the addition adds 1,000 square feet or less to an existing dwelling, or is a junior accessory dwelling unit. Over 1,000 square feet, it is required and is sized on the whole dwelling. A new dwelling unit added to an existing building is sized on its own floor area. Local exhaust rules still apply to additions.

An entirely new or complete replacement ventilation system must meet all applicable requirements of Section 150.0(o). When only the whole-dwelling fan is altered or replaced, the airflow must be met and field verified if an earlier permit required it. Kitchen fan replacements also depend on what the earlier permit required.

Multifamily dwelling units fall under Section 160.2(b)2, with airflow, hood and HRV/ERV verification using RA3.7 or NA2.2. In buildings with four or more habitable stories, a certified mechanical acceptance test technician may perform it instead of an ECC rater. All multifamily attached dwelling units also have ventilation system type and compartmentalization testing requirements.

## Paperwork and Common Problems

The installer documents the work on a Certificate of Installation (CF2R) and the rater’s results go on a Certificate of Verification (CF3R) registered with an approved ECC-Provider. As of December 2026 the CEC lists two for the 2025 code, CHEERS and Golden State Registry, each approved for a stated scope of work. Your rater can tell you which registry holds your documents. See [CF2R vs CF3R](/resources/cf2r-vs-cf3r) and [how to find your CF3R registry](/resources/how-to-find-cf3r-registry).

In practice, watch for a substituted hood model that is not listed or does not meet the rating, a long, crushed or undersized duct that leaves a fan short on airflow, unbalanced supply and exhaust sides and a missing switch label.

## How to Prepare and Find a Rater

1. Read the Certificate of Compliance for required airflow and any HRV or ERV performance values.
2. Check the hood model in the HVI or AHAM directory before ordering it.
3. Have fans, ducts, grilles, filters and controls installed and powered before the visit.
4. Keep model numbers and nameplates readable and grilles reachable.
5. Book the rater early enough to fix a failure before final.

You can [find an ECC rater in the directory](/directory?type=hers) and filter by location.`,
  faqs: [
    {
      q: 'Does the rater measure my kitchen range hood airflow?',
      a: 'The range hood verification is a visual check of the model against certified ratings in the HVI, AHAM or other approved directory. The installer separately has to verify installed exhaust airflow by measurement or by meeting the prescriptive duct sizing table.',
    },
    {
      q: 'Can opening windows satisfy the Title 24 ventilation requirement?',
      a: 'No. Window operation is not a permissible method of providing the required dwelling unit ventilation airflow.',
    },
    {
      q: 'What happens if my range hood is not listed by HVI or AHAM?',
      a: 'A hood that is not listed in the HVI, AHAM or another Energy Commission approved directory does not pass the verification. Check the model number before you buy.',
    },
    {
      q: 'Do I need whole-house ventilation for an addition?',
      a: 'For a single-family addition of 1,000 square feet or less to an existing dwelling, the whole-dwelling airflow requirement does not apply. Larger additions and new dwelling units other than junior accessory dwelling units do need it, and local exhaust rules still apply to additions.',
    },
    {
      q: 'How is a balanced ventilation system tested?',
      a: 'The rater measures both the supply and exhaust airflow. The two must be within 20 percent of each other, and their average must meet the required rate.',
    },
  ],
  related: ['what-is-a-hers-rater', 'cf2r-vs-cf3r', 'hvac-airflow-fan-efficacy-testing'],
  sources: [CEC_ECC_PROVIDERS],
}

export default article
