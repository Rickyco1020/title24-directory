import { CEC_ECC_PROVIDERS } from '@/lib/sources'
import type { Article } from './types'

const article: Article = {
  title: 'HVAC Airflow and Fan Efficacy Testing Under Title 24',
  seoTitle: 'Title 24 Airflow and Fan Watt Draw Test',
  description:
    'What the Title 24 airflow and fan watt draw test measures, the 2025 pass limits for new and altered ducted cooling systems, and how to get ready for the rater.',
  tags: ['HERS', 'HVAC'],
  content: `If your compliance paperwork lists airflow and fan efficacy verification, a rater has to measure how your ducted system performs after it is installed. HERS raters are called ECC raters under the 2025 Energy Code, and you will see both names.

The limits depend on the equipment and on whether the system is new, completely replaced or only altered. This guide covers the 2025 code, effective January 1, 2026.

## What the Two Measurements Are

**System airflow** is the amount of air the fan moves, in cubic feet per minute (cfm). It is divided by the nominal tons of cooling capacity, giving cfm per ton. A system that is short on airflow reads low.

**Fan efficacy** is the electrical power the air handler fan draws divided by the airflow it delivers, in watts per cfm (W/cfm). Lower is better. A fan that works hard against restrictive ducts or filters can use too many watts for the air it moves.

## When Single-Family Homes Need the Test

Section 150.0(m)13 is a mandatory requirement for space conditioning systems that use forced air ducts to supply cooling to an occupiable space. Airflow and fan efficacy must be confirmed by field verification and diagnostic testing using Reference Residential Appendix RA3.3.

The system also needs a hole for a static pressure probe, or a permanently installed probe, in the supply plenum downstream of the cooling coil. RA3.3.1.1 sets a 5/16 inch hole, its location and a Title 24 label. A system that cannot conform to the hole location in the appendix figure does not have to provide the hole shown there.

## Pass Limits for New Systems

- **Single zone central forced air:** at least 350 cfm per ton through the return grilles, in every control mode. Fan efficacy no higher than 0.45 W/cfm for gas furnace air handlers, or 0.58 W/cfm for other air handlers.
- **Zonally controlled central cooling:** at least 350 cfm per ton in every zonal control mode, with the same 0.45 and 0.58 W/cfm limits.
- **Small duct high velocity:** at least 250 cfm per ton in every control mode, and no more than 0.62 W/cfm.

The exceptions matter:

- A gas furnace air handler manufactured before July 3, 2019 is held to 0.58 W/cfm on single zone and zonal systems.
- Multispeed and variable speed compressor systems that are single zone or small duct high velocity are verified at maximum compressor speed and maximum fan speed.
- A zonal system with a multispeed or variable speed compressor, and controls that vary fan speed with the number of zones calling, may be tested with all zones calling at maximum compressor capacity. The installer certifies those controls.
- Standard ducted single zone and small duct high velocity systems without zoning dampers may instead meet the return duct sizing requirements in Table 150.0-B or 150.0-C. A rater still field verifies this.

## Replacements and Alterations

An **entirely new or complete replacement system** includes all of the system’s heating or cooling equipment plus an entirely new or replacement duct system. It has to meet Section 150.0(m)13, so the fan efficacy limits and 350 cfm per ton apply. A new or complete replacement duct system installed as part of an alteration also has to meet Section 150.0(m)13.

An **equipment changeout** that replaces refrigerant parts is treated differently under Section 150.2(b)1F. Those parts include the compressor, condensing coil, evaporator coil, metering device and refrigerant piping. The airflow check applies to air-cooled air conditioners in Climate Zones 2 and 8 through 15, and to air-source heat pumps in all climate zones. The minimum is 300 cfm per ton, or 250 cfm per ton for small duct high velocity systems. That subsection sets no fan efficacy limit. See [what a rater checks on an HVAC replacement](/resources/hvac-replacement-hers-rater).

If an altered system cannot reach the minimum, the installer works through the remedial steps in RA3.3.3.1.5. These include checking the filter, opening registers and dampers, checking the coil and fan speed, and fixing restricted or undersized return ducts where possible. If the airflow still falls short, the installer completes the charge verification at the highest airflow attainable and documents what was done. The ECC rater reviews it, and the thermostat must meet Section 110.12.

## Multifamily Dwelling Units

Section 160.3(b)5L applies the same airflow and fan efficacy limits to ducted cooling systems serving individual dwelling units. In buildings of four habitable stories or more, RA2 and RA3 field verification is not required, and the installer certifies the diagnostic testing instead. The section also lists an exception for those taller buildings in Climate Zone 1.

For altered dwelling unit systems, Section 180.2 sets the 300 and 250 cfm per ton minimums. There the check applies to air-cooled air conditioners and air-source heat pumps in Climate Zones 2 and 8 through 15.

## How the Rater Runs the Test

Airflow is measured with one of four setups:

1. A fan flowmeter, using plenum pressure matching.
2. A flow grid.
3. A powered flow capture hood at the return grilles.
4. A traditional flow capture hood at the return grilles.

Fan watt draw is measured with a portable watt meter, or with the utility meter while every other circuit breaker is off. Airflow and watts are measured at the same time, then watts are divided by cfm.

The installer is not off the hook. Under RA2.5.1, the builder or subcontractor performs the required testing and records it on the CF2R, and the rater verifies it. The results of that verification go on a CF3R registered with an approved ECC-Provider. As of December 2026 the CEC lists two for the 2025 code, CHEERS and Golden State Registry. Golden State Registry’s data registry approval is limited to prescriptive space conditioning replacements and alterations in single-family buildings. Your rater can tell you which registry holds your documents. See [how to find your CF3R registry](/resources/how-to-find-cf3r-registry).

## Why Systems Fail and How to Prepare

Airflow comes first for another reason. The standard [refrigerant charge verification](/resources/refrigerant-charge-verification) requires the minimum airflow at the time the charge is checked. It is also a separate test from [duct leakage testing](/resources/duct-leakage-testing).

In practice, the usual trouble is an undersized return, a restrictive or dirty filter, closed registers or dampers, crushed flex duct, a dirty coil or a fan left on the wrong speed tap. Before the test:

- Size the return and filter area at design, not after the rater arrives. New and completely replaced systems with more than 10 feet of duct need MERV 13 filters, or an equivalent particle size rating, which have to be allowed for.
- Install the specified filter, and make sure it is clean.
- Open every register and damper, and check for crushed or kinked ducts.
- Finish startup and set the fan speed for cooling.
- Drill and label the probe hole, and give access to the air handler, return grilles and electrical meter.
- Have your own airflow and watt readings recorded first.

Line up a rater before the equipment goes in. RA2.5.1 tells the builder to arrange for one before the measures are installed. You can [find a HERS or ECC rater](/directory?type=hers) in the directory and filter by location.`,
  faqs: [
    {
      q: 'What is the minimum airflow per ton under Title 24?',
      a: 'For new and complete replacement ducted cooling systems it is 350 cfm per ton, or 250 for small duct high velocity systems. For altered systems subject to the check it is 300, or 250 for small duct high velocity.',
    },
    {
      q: 'What fan watt draw passes?',
      a: 'For new single zone and zonal systems the limit is 0.45 W/cfm for gas furnace air handlers and 0.58 W/cfm for other air handlers. Small duct high velocity systems are held to 0.62 W/cfm, and gas furnace air handlers made before July 3, 2019 to 0.58.',
    },
    {
      q: 'I am only replacing my condenser. Do I need a fan efficacy test?',
      a: 'The 2025 changeout rule in Section 150.2(b)1F sets a minimum airflow for systems it covers but no fan efficacy limit. A complete system replacement or a complete duct system replacement does bring in fan efficacy.',
    },
    {
      q: 'What if my old ducts cannot reach the required airflow?',
      a: 'On an altered system, the installer must work through the remedial steps in RA3.3.3.1.5 and document them. If airflow is still short, charge verification is completed at the highest attainable airflow, subject to the rater’s review and a thermostat that meets Section 110.12.',
    },
    {
      q: 'Do mini-split or heating-only systems need this test?',
      a: 'Section 150.0(m)13 covers systems that use forced air ducts to supply cooling. A ductless or heating-only system does not fit that description, though other verifications may still apply to it.',
    },
  ],
  related: ['refrigerant-charge-verification', 'duct-leakage-testing', 'hvac-replacement-hers-rater'],
  sources: [CEC_ECC_PROVIDERS],
}

export default article
