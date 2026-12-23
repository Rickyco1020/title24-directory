/**
 * What each category of business usually does, in plain language.
 *
 * A listing only stores its category, not the individual tests it offers, so
 * any page that prints these has to say they are the usual ones for the role.
 */
import { displayServices } from '@/lib/categories'

export type RaterService = { name: string; description: string }

const SERVICES_BY_CATEGORY: Record<string, readonly RaterService[]> = {
  hers: [
    {
      name: 'CF3R field verification',
      description:
        'An independent check of the energy measures installed at the job site. The rater tests or inspects them, then signs the CF3R certificate the building department needs to close the permit.',
    },
    {
      name: 'Duct leakage testing',
      description:
        'The rater pressurizes the ductwork with a calibrated fan and measures how much air leaks out before it reaches the rooms.',
    },
    {
      name: 'Refrigerant charge verification',
      description:
        'Confirms an air conditioner or heat pump holds the amount of refrigerant the manufacturer specifies. Too much or too little cuts capacity and efficiency.',
    },
    {
      name: 'Quality insulation installation (QII)',
      description:
        'A visual check that insulation went in without gaps, voids or excess compression and that air leaks in the framing are sealed. It takes more than one visit, mostly before drywall, so book early.',
    },
    {
      name: 'Airflow and fan watt draw',
      description:
        'On ducted systems, measures how much air moves across the indoor coil and how much power the fan uses to move it.',
    },
  ],
  acceptance_testing: [
    {
      name: 'Acceptance testing',
      description:
        'Functional tests that show systems in a non-residential building, such as HVAC controls, economizers and lighting controls, work correctly before the building is occupied. Results are recorded on NRCA certificates.',
    },
  ],
  commissioning: [
    {
      name: 'Commissioning',
      description:
        'Checks and documents that the HVAC and mechanical systems in a non-residential building were installed correctly and run the way the owner and designer intended.',
    },
  ],
  air_balancing: [
    {
      name: 'Air balancing',
      description:
        'Measures the airflow at the supply and return outlets of an HVAC system, then adjusts dampers and fan speed until each space gets the airflow the design calls for.',
    },
  ],
}

/** The usual services for a listing's stored categories, each one once. */
export function usualServices(stored: readonly string[] | null | undefined): RaterService[] {
  return displayServices(stored).flatMap(category => SERVICES_BY_CATEGORY[category] ?? [])
}
