import type { Article } from './types'

const article: Article = {
  title: 'Performance vs. Prescriptive Path: Which Title 24 Compliance Method Fits Your Project?',
  seoTitle: 'Title 24 Performance vs Prescriptive',
  description:
    'California\'s Title 24 offers two ways to show compliance: a prescriptive checklist and a performance energy model. Here is how each works and how to choose.',
  tags: ['Compliance'],
  content: `## Two ways to prove the same thing

A permitted project that triggers the energy code has to show that it complies with Title 24, Part 6, the Building Energy Efficiency Standards. There are two ways to make that showing: the **prescriptive path** and the **performance path**. Both produce a CF1R certificate of compliance for your permit. They get there differently, and the choice affects your design flexibility, your construction cost and the work your energy consultant has to do.

Which code cycle applies is set by your permit application date. Applications on or after January 1, 2026 fall under the 2025 Energy Code. The requirements described here are the single-family ones.

Neither path lets you skip the mandatory requirements. Those apply to prescriptive and performance projects alike, even when an energy model would pass with less.

## What the prescriptive path is

The prescriptive path is a checklist. The code publishes requirements by climate zone for components such as wall and ceiling insulation, windows, space heating and water heating, and your design has to meet them. There is very little trading between components: a better water heater does not excuse a worse window.

No whole-building energy model is needed. The CF1R documents compliance component by component, which makes prescriptive the simpler and more predictable route. For a project built from standard assemblies and equipment, it is often all you need.

Its weakness is that the checklist does not look at the building as a whole. A design with one component that misses its prescriptive requirement does not comply this way, even if the building would use very little energy overall.

## What the performance path is

The performance path replaces the checklist with an energy model. Your proposed design is built in CEC-approved software such as CBECC or EnergyPro and compared against a standard design that applies the mandatory and prescriptive requirements to your building. If your design stays within the energy budget, it complies, even if individual components miss their prescriptive values, because other parts of the design make up the difference.

That trade-off ability is the point. Extra glass can be offset with better insulation or more efficient equipment. On a combined addition and alteration, the model can also credit upgrades you make to the existing house, which can help carry a weaker feature in the new space.

Performance is not a loophole. Any measure your CF1R lists for verification still has to be tested in the field by an independent HERS / ECC rater, who signs the CF3R. Solar PV is also still part of the energy budget for new homes and new detached ADUs.

## Gas equipment and the heat pump baseline

The path choice got sharper under the 2025 code. For new single-family homes, including new detached ADUs, the standard design now uses a heat pump for both space heating and water heating in every climate zone. Under the 2022 code it was one or the other, depending on climate zone.

Gas equipment is not banned. But a gas furnace or gas water heater generally puts your design behind the standard design, and you have to make up the difference with efficiency elsewhere. On a small building that can be hard to do. The performance path is what lets a design team test whether keeping gas is worth what it costs elsewhere. A gas furnace or gas water heater does not meet the prescriptive requirements for new construction.

Our guide to [heat pump water heaters under Title 24](/resources/heat-pump-water-heater-title-24) covers the water heating options.

## When prescriptive is the right call

Choose prescriptive when the project is standard and nothing in the design fights the checklist:

- A home or ADU with standard insulation, windows that meet the prescriptive values and heat pump equipment. A ductless mini-split also has no ducts to leakage-test.
- Repeat designs, where a builder runs the same plan set often and wants predictable paperwork.
- Small additions and alterations with a narrow scope, where a full model is unlikely to save enough in construction to pay for itself.

## When performance is worth it

Choose performance when there is a specific trade-off to win:

- **Large or unusual glazing**, such as walls of glass that cannot meet the prescriptive window limits.
- **Gas equipment** in new construction, for the reason above.
- **Unusual architecture** that the checklist was not written for.
- **Addition plus alteration projects**, where upgrades to the existing house can be credited.
- **A high-performance design** that goes well past the prescriptive values in one area and needs that credit somewhere else.

The cost of the flexibility is that performance requires full modeling, which is more work for your consultant. Use it when the trade-off is worth money.

## Who does what, whichever path you pick

Your energy consultant (the code calls this person the documentation author) usually prepares the CF1R and can advise on the path. Installing contractors sign CF2Rs stating what they installed, and an independent HERS / ECC rater verifies the required measures and signs the CF3R. The path changes how the CF1R is produced, not that chain.

For background, read [What is a CF1R?](/resources/what-is-a-cf1r) and [California Title 24 compliance: a builder's guide](/resources/title-24-compliance-guide). If you are not sure what to call your verifier, see [HERS rater vs. ECC rater](/resources/hers-vs-ecc-rater). You can also [find a HERS / ECC rater in the directory](/directory).`,
  faqs: [
    {
      q: 'Does the performance path produce a different form?',
      a: 'Both paths produce a CF1R certificate of compliance, but not the same version of it. A performance CF1R is generated by approved compliance software from the energy model, while prescriptive projects use prescriptive CF1R forms that document compliance component by component.',
    },
    {
      q: 'Is the performance path more expensive?',
      a: 'It takes more work, because a full energy model has to be built and run, so ask your consultant how they price each option. Whether it costs more overall depends on the project. If a trade-off avoids an expensive construction change, such as respecifying windows, it can save money in total.',
    },
    {
      q: 'Can I switch paths after plan check starts?',
      a: 'Plan on a revised CF1R, with plans that match it, and confirm the process with your building department. It is much cheaper to choose the path at the start of design than after a correction notice.',
    },
    {
      q: 'Does using the performance path change what gets field-verified?',
      a: 'It can change the list, because a performance design may take credit for measures that require verification. Either way, the rule is the same: whatever verified measures your CF1R lists, such as duct leakage, refrigerant charge or Quality Insulation Installation, have to be verified by an ECC-Rater who signs the CF3R.',
    },
    {
      q: 'My ADU design is standard. Do I need the performance path?',
      a: 'Not necessarily. If a new detached ADU meets every prescriptive requirement for its climate zone, including heat pump equipment and solar where required, the prescriptive path can work. Performance becomes useful when a feature such as large glass or gas equipment cannot meet a prescriptive requirement.',
    },
  ],
  related: ['what-is-a-cf1r', 'title-24-compliance-guide', 'hers-vs-ecc-rater'],
  reportFirst: 'end',
}

export default article
