import type { Article } from './types'

const article: Article = {
  title: 'Heat Pump Water Heaters and Title 24: When They\'re the Baseline, When They\'re Not',
  seoTitle: 'Heat Pump Water Heaters Under Title 24',
  description:
    'Heat pump water heaters are the 2025 Title 24 baseline for new California homes, but replacing a water heater does not require one. Here is where the line falls.',
  tags: ['Compliance', 'HERS'],
  content: `## What a heat pump water heater does differently

A conventional water heater makes heat, either by burning gas or by running electricity through a resistance element. A heat pump water heater (HPWH) moves heat instead. It uses a refrigeration cycle to pull heat from the surrounding air and put it into the water in the tank. That takes much less electricity than resistance heating. The CEC's compliance manual notes that even in cold Climate Zone 16, heat pump water heaters use only about half as much electricity as conventional electric resistance ones.

The same process affects installation. The unit needs air to draw heat from, puts out cooler air, and produces condensate that has to drain somewhere.

## How the HPWH became the baseline

Baseline is a specific idea. It does not mean other water heaters are prohibited. It means the energy budget your design is measured against already assumes a heat pump water heater, so a design with something else has to make up the difference.

Under the 2022 Energy Code, the baseline for new single-family homes used a heat pump for space heating or for water heating, depending on climate zone. Under the 2025 code, which applies to permit applications submitted on or after January 1, 2026, the baseline uses a heat pump for both space heating and water heating in every climate zone.

## New construction: your three options

For a new single-family home or new detached ADU under the 2025 code, Section 150.1(c)8 and the performance path give you three routes.

1. **Install a heat pump water heater prescriptively.** A single 240 volt HPWH with the tank in the garage or conditioned space, adding a compact hot water distribution system in Climate Zones 1 and 16 and a field-verified drain water heat recovery system in Climate Zone 16. Alternatively, a single 240 volt HPWH that meets NEEA Advanced Water Heater Specification Tier 3 or higher; in Climate Zone 16 that option also needs verified drain water heat recovery, with the tank in the garage or conditioned space.
2. **Install a solar water heating system with electric backup** that meets the appendix installation criteria and has a solar savings fraction of at least 0.7.
3. **Use the performance path.** An energy model can show that another water heater, including gas, still complies because the rest of the design makes up the difference. On a small building that can be hard to do.

Two exceptions help small units. A new dwelling unit of 500 square feet or less may use an electric water heater with point of use distribution, and a new dwelling unit with one bedroom or less may use a 120 volt HPWH in place of a 240 volt one. If you use a recirculation system, only demand recirculation with manual on/off control is allowed prescriptively.

If a new home does use a gas or propane water heater, the mandatory requirements also call for space and electrical provisions for a future heat pump water heater.

Decide early. The water heater is part of the CF1R submitted with the permit, so changing it later means revising the paperwork. Our guide to the [performance vs. prescriptive path](/resources/performance-path-title-24) explains how the trade-off works.

## Additions

When an addition includes an additional water heater, the 2025 code generally calls for a heat pump water heater: either one with the tank not located outdoors, on an R-10 rigid insulated surface and a demand response communication interface, or a NEEA Tier 3 or higher model. Additions of 500 square feet or less may instead use an electric water heater with point of use distribution. See [ADU Title 24 requirements](/resources/adu-title-24-requirements) for how ADUs are classified.

## Replacements are a different rule

You are not required to switch to a heat pump when you replace a water heater. The 2025 alteration rules allow:

- A natural gas or propane water heating system.
- A single heat pump water heater, with the tank not located outdoors, placed on a rigid insulated surface of at least R-10, and with a demand response communication interface.
- A single heat pump water heater that meets NEEA Tier 3 or higher.
- An electric resistance water heater, only if the existing water heater is electric resistance.
- Another system the CEC's Executive Director has determined uses no more energy than the alternatives the code names.

Accessible hot water piping also has to be insulated as the code specifies, and plumbing code requirements and appliance efficiency standards still apply.

A planned replacement is a good time to price a heat pump water heater. Check electrical capacity, air volume and a condensate route before you decide.

## What gets verified

A heat pump water heater does not automatically bring a rater visit. The code's water heating field verification procedures cover things such as hot water pipe insulation, compact distribution, recirculation controls and drain water heat recovery, not the heater itself.

So a rater is involved when your CF1R lists one of those measures, for example drain water heat recovery in Climate Zone 16 or a compliance credit for compact hot water distribution. The installer records the water heating system on the CF2R, and the rater signs a CF3R only for the verified measures. The installation itself, including ventilation and condensate, is still subject to building inspection.

The installed unit should match the CF1R. If a different model arrives from the supply house, tell your energy consultant before it goes in.

## Installation considerations that catch people out

- **Air volume.** The Energy Code has mandatory ventilation rules for integrated heat pump water heaters. Without ducts, the space generally needs at least 100 cubic feet per kBtu per hour of compressor capacity, or the manufacturer's minimum if that is larger. The alternative is permanent openings, such as a louvered door, to a larger space. Ducting, or a manufacturer's method that performs as well, are other options. A closet that suited a gas tank may not work.
- **Backup heat.** Where the inlet air is unconditioned, backup heat is generally required.
- **Cool exhaust air.** The unit puts out cooler air. Think about where it goes, especially for a small interior room in a cool climate.
- **Condensate.** A drain or condensate pump has to be part of the plan.
- **Electrical supply.** Confirm the circuit and panel capacity during design, especially when converting from gas.
- **Noise and access.** A unit with a compressor and fan makes some sound and needs service access, so settle the location on the plans.

For background on the paperwork, see [What is a CF1R?](/resources/what-is-a-cf1r). If your project needs verification, [find a HERS / ECC rater in the directory](/directory).`,
  faqs: [
    {
      q: 'Is a heat pump water heater required by Title 24?',
      a: 'Not strictly. For new single-family homes it is the baseline, and the prescriptive options are a heat pump water heater or solar water heating with electric backup, with a point of use electric exception for units of 500 square feet or less. Other water heaters are possible through the performance path. Replacing a gas water heater with another gas water heater is allowed.',
    },
    {
      q: 'Can I still install a gas water heater in a new home or ADU?',
      a: 'In a new home or new detached ADU, only through the performance path, where the design has to make up the difference elsewhere. You also have to leave provisions for a future heat pump water heater. Attached ADUs and conversions follow the addition and alteration rules instead.',
    },
    {
      q: 'Does a heat pump water heater need HERS / ECC verification?',
      a: 'Not by itself in most cases. A rater verifies water heating measures when the CF1R lists them, such as drain water heat recovery or compact hot water distribution credit. The installer still completes a CF2R and the installation is subject to inspection.',
    },
    {
      q: 'Why can\'t a heat pump water heater just go where the old gas tank was?',
      a: 'It might be able to. But a heat pump water heater needs enough air volume or ventilation openings, a condensate route and an electrical circuit, which a gas tank location may not have. Check all three before assuming the swap is simple.',
    },
    {
      q: 'What changed for heat pump water heaters in the 2025 code?',
      a: 'For new single-family homes, the baseline now uses a heat pump water heater in every climate zone. Under the 2022 code it depended on climate zone. The 2025 rules apply to permit applications submitted on or after January 1, 2026.',
    },
  ],
  related: ['performance-path-title-24', 'adu-title-24-requirements', 'what-is-a-cf1r'],
}

export default article
