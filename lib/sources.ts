/**
 * Pages a resource guide cites. An article lists them in its `sources` array and
 * the Sources block renders from that, so an article without any gets no block.
 *
 * `note` says what the page supports, in one sentence. Every page was read on
 * 2026-12-22; keep a note to what its page actually says, and re-read the page
 * before changing one.
 */
export type Source = { title: string; url: string; note?: string }

export const CEC_HERS_PROVIDERS: Source = {
  title: 'California Energy Commission: Home Energy Rating System Providers',
  url: 'https://www.energy.ca.gov/programs-and-topics/programs/home-energy-rating-system-hers-program/home-energy-rating-system',
  note: 'States that the ECC Program, effective January 1, 2026 with the 2025 Energy Code, replaces the HERS program’s field verification and diagnostic testing for code compliance.',
}

export const CEC_ECC_PROVIDERS: Source = {
  title: 'California Energy Commission: ECC-Providers - Energy Code Compliance Program',
  url: 'https://www.energy.ca.gov/programs-and-topics/programs/energy-code-compliance-program/ecc-providers-energy-code-compliance',
  note: 'States that ECC-Providers must be approved by the CEC, and lists the approved ones with the scope of each approval.',
}

export const CEC_ATT_FAQ: Source = {
  title: 'California Energy Commission: Acceptance Test Technician Certification Provider Program, Frequently Asked Questions',
  url: 'https://www.energy.ca.gov/programs-and-topics/programs/acceptance-test-technician-certification-provider-program/acceptance-0',
  note: 'States that lighting controls acceptance tests have required a certified technician since July 1, 2014, and that the mechanical requirement took effect April 14, 2021, with enforcement expected on nonresidential permit applications submitted on or after October 1, 2021.',
}
