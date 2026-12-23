import type { Article } from './types'

const article: Article = {
  title: 'Air Balancing and Title 24: What Test and Balance Covers',
  seoTitle: 'Air Balancing and Title 24 in California',
  description:
    'How test and balance relates to Title 24 in California: what a balancer measures, where the 2025 Energy Code touches airflow, and who to hire for each job.',
  tags: ['HVAC', 'Testing'],
  content: `Air balancing and Title 24 acceptance testing are not the same job. A balancer measures and adjusts airflow so the system delivers what the plans call for. An acceptance test checks specific systems against specific code test procedures and ends in a Certificate of Acceptance. The two overlap at a few points, especially outdoor air, and that is where confusion starts.

The 2025 Energy Code (Title 24, Part 6) does not contain a general rule that every air system must be balanced. It does set airflow results that have to be met and tested, and an unbalanced system can miss them.

## What Air Balancing Is

Air balancing is the air side of testing, adjusting and balancing, usually shortened to TAB. A balancer works through a system and compares measured airflow with design airflow at:

- Supply, return and exhaust fans.
- Outdoor air intakes.
- Terminals such as VAV boxes, diffusers, registers and grilles.

Where readings are off, the balancer adjusts dampers, fan speeds, sheaves or terminal settings and measures again. The product is a test and balance report that lists design values next to measured values and notes what could not be brought into range.

As general industry practice, not as an Energy Code rule, balancing firms may hold certification from organizations such as AABC, NEBB or TABB.

## Where the Energy Code Touches Airflow

For nonresidential buildings and hotels and motels, other than healthcare facilities, Section 120.1 sets the ventilation requirements. The required outdoor air rate has to be clearly identified on the plans. That gives the balancer a target.

Section 120.1(f) then says all mechanical ventilation and space conditioning systems shall be tested to confirm their ability to operate within 10 percent of the design minimum outside air rate. Variable air volume systems also need dynamic controls that can hold that tolerance at both full and reduced supply airflow. A fixed minimum damper position does not count as dynamic control.

A few other places are worth knowing:

- **Fan adjustment.** Under the prescriptive requirements of Section 140.4(c), HVAC fan motors from 1/12 hp to less than 1 hp must be electronically commutated or at least 70 percent efficient, and need a means to adjust speed for balancing or remote control. Belt drives may use sheave adjustments. There are exceptions, including motors in certified space conditioning equipment.
- **Dedicated outdoor air.** Section 140.4(p), also prescriptive, calls for DOAS supply and exhaust fans with at least three speeds to facilitate system balancing.
- **Lab exhaust.** For variable air volume lab exhaust with occupancy control, the NA7.16 construction inspection calls for a test and balance report confirming that measured values are within 10 percent of the design values on the plans and specifications.
- **Thermal storage.** For the NA7.5.14 acceptance test, the installing contractor certifies that system fluid test and balance has been completed. That is the water or fluid side, not air.
- **Owner information.** For nonresidential buildings, hotels and motels, the builder provides the owner with the outdoor and recirculated air quantities the ventilation systems are designed to deliver to each area.

The CALGreen Code (Title 24, Part 11) and the California Mechanical Code are separate from the Energy Code and may carry their own testing and balancing provisions. Ask the project’s mechanical engineer and building department what applies to your job.

Dwelling unit ventilation is handled separately. Its airflow is measured using the procedures in RA3.7.4 or NA2.2.4, covered in [ventilation and range hood verification](/resources/ventilation-range-hood-verification).

## TAB, Acceptance Testing and Commissioning

The acceptance appendix, NA7, says it directly: acceptance testing is not intended to take the place of commissioning or test and balance procedures that an owner might build into a project. It focuses only on showing compliance with the Energy Code.

- **Test and balance** sets and documents airflow and water flow across the system.
- **Acceptance testing** checks the listed systems for compliance before the occupancy permit. See [what acceptance testing is](/resources/what-is-acceptance-testing) and [mechanical acceptance testing](/resources/mechanical-acceptance-testing).
- **Commissioning** is the wider quality process, with owner requirements, design review and functional performance testing. See [Title 24 commissioning requirements](/resources/title-24-commissioning-requirements).

A balance report does not replace a Certificate of Acceptance. Mechanical acceptance tests must be performed by a certified mechanical acceptance test technician. A balancer can hold that certification. Part 1 names TAB certified technicians as one of the industry groups that must have reasonable access to it. A balancing certification alone is not the same credential, so ask for both if you want one firm to do both jobs.

## Why Outdoor Air and Economizer Tests Can Fail on Unbalanced Systems

The outdoor air acceptance test, NA7.5.1, measures outdoor airflow. The reading has to be within 10 percent of the total ventilation air on the Certificate of Compliance. Variable air volume systems are checked at design or full cooling airflow and again at a reduced airflow. Constant volume systems are checked at minimum damper position, and that position must already be marked on the damper.

In practice, a failed reading can trace back to a system nobody balanced. The outdoor air damper is still wherever it was left at startup. Fan speed was never set, so total airflow is off and outdoor air is off with it. An economizer test, NA7.5.4, can run into the same trouble, because fans and dampers have to work together to maintain building pressure while the dampers travel.

The technician can record the failure, but finding and correcting the cause takes time on site. Balancing first is cheaper in effort than testing twice.

## When to Schedule and What to Give the Balancer

Treat this as practical advice, not a code sequence.

1. Finish ductwork, terminals, filters and equipment startup.
2. Get controls powered and responding.
3. Give the balancer the mechanical plans, equipment submittals and design airflow schedules.
4. Keep ceilings, dampers and access panels reachable.
5. Balance before the outdoor air and economizer acceptance tests.
6. Send the report to the acceptance tester and the commissioning provider.

## Who to Hire

Owners and general contractors should check the specifications first. They often state who balances, what the report must include and which certification is expected. The mechanical contractor may carry TAB in its scope, or the owner may hire it separately.

The directory does not have a separate air balancing category. Firms that offer balancing say so in their listing description, so read the descriptions when you [search the directory](/directory). Ask whether the firm also holds mechanical acceptance test certification. Balancers can add the service to a listing at [get listed](/get-listed).`,
  faqs: [
    {
      q: 'Does Title 24 require air balancing?',
      a: 'The 2025 Energy Code has no general rule that every system be balanced. In nonresidential, hotel and motel buildings other than healthcare, it does require testing to confirm that ventilation systems can operate within 10 percent of the design minimum outdoor air rate, and other codes or the project specifications may require balancing.',
    },
    {
      q: 'Is test and balance the same as acceptance testing?',
      a: 'No. Test and balance adjusts and documents airflow to match the design. Acceptance testing checks specific systems against code test procedures and is documented on a Certificate of Acceptance.',
    },
    {
      q: 'Can my air balancer sign the acceptance tests?',
      a: 'Only with the right credential. Mechanical acceptance tests must be performed by a certified mechanical acceptance test technician, and a balancing certification alone is not that.',
    },
    {
      q: 'Should balancing happen before acceptance testing?',
      a: 'As a practical matter, yes. Outdoor air and economizer tests go more smoothly when fans, dampers and airflows have already been set.',
    },
    {
      q: 'How do I find an air balancing company in California?',
      a: 'Search the directory and read the listing descriptions, because there is no separate air balancing category. Firms that offer balancing say so there.',
    },
  ],
  related: [
    'mechanical-acceptance-testing',
    'what-is-acceptance-testing',
    'title-24-commissioning-requirements',
  ],
}

export default article
