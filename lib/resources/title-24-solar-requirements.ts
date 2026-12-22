import type { Article } from './types'

const article: Article = {
  title: 'Title 24 Solar Requirements for New Homes in California',
  seoTitle: 'Title 24 Solar Requirements',
  description:
    'Which new California homes need solar under Title 24, how the required system size is calculated, the exemptions and how compliance is documented.',
  tags: ['Solar', 'Compliance'],
  content: `California has required solar photovoltaic (PV) systems on most new homes since 2020, under the Title 24 Building Energy Efficiency Standards. If you are building a new home, assume solar is in your project until the compliance calculations show otherwise. This guide covers which buildings the requirement reaches, how the size is set, the exemptions, and how compliance is documented.

## Which Buildings the Solar Requirement Applies To

The PV requirement applies to **newly constructed** buildings. For homes, that means:

- **Single-family buildings** (Section 150.1(c)14), which include duplexes and townhouses. New detached ADUs are treated like new single-family construction and are generally subject to it.
- **Multifamily buildings** (Section 170.2). This is not limited to low-rise. Buildings up to three habitable stories and buildings over three stories each have their own sizing rules and exceptions, and most taller buildings that need PV also need battery storage.

Many new nonresidential buildings have their own PV requirements, which this guide does not cover.

Just as important is what it generally does **not** apply to:

- **Additions** to a single-family home. The code states that PV is not required for additions.
- **Attached ADUs** built as additions.
- **Garage conversions**, which count as additions because they turn unconditioned space into living space.
- **Alterations**, including interior conversions of space that is already conditioned, such as many JADUs.

Factory-built modular homes are covered by the energy code like other new construction. HUD-code manufactured homes follow different rules.

That classification is the biggest dividing line in residential solar. The same square footage can need an array or none at all depending on whether the permit treats it as a new building, an addition or an alteration.

## How the Required System Size Is Calculated

There is no statewide panel count. For single-family homes, the code’s **Equation 150.1-C** uses conditioned floor area, the number of dwelling units and two factors set for each climate zone. The requirement is the smaller of that result and what the roof’s solar access area can hold (18 watts per square foot on steep roofs, 14 on low-slope roofs). Multifamily buildings use their own equations.

The energy consultant runs the calculation as part of the CF1R, so you know the minimum before you get a solar quote, and your installer designs an array that meets or beats it. A size from another project or climate zone is not a reliable guide for yours. The same floor plan in Zone 6 and in Zone 15 gets different numbers.

## Exemptions and Reductions

Each of these has to be documented for the building department. The figures below are for single-family homes.

### Small calculated system size

If the Equation 150.1-C result is below **1.8 kWdc**, no PV system is required. The floor area where that happens varies widely. For a single dwelling unit, the calculation reaches 1.8 kWdc at about 210 square feet in Climate Zone 15 and about 1,260 square feet in Climate Zone 5, so a small ADU may be under the line in one zone and well over it in another.

### Limited roof area and shading

Roof area with less than 70 percent annual solar access does not count as solar access roof area, and on steep roofs neither do north-facing areas. For steep roofs, the shading counted is from existing permanent obstructions outside the house, such as trees, hills and neighboring structures. In practice, no array is required when a home has less than about 80 contiguous square feet of usable roof. Where the usable area is limited but above that, the requirement can be smaller than the equation result.

### Other exceptions

No PV is required where the building department determines that the roof cannot carry the system under snow load rules. There is also a provision for projects that local planning departments approved before 2020 with mandatory conditions. Separately, the required size may be reduced by 25 percent when the PV is installed with a qualifying battery of at least 7.5 kWh cycling capacity.

### Community solar

A community shared solar program approved by the Energy Commission can be used to meet some or all of the requirement instead of rooftop panels. Check whether an approved program actually serves your project.

### Existing solar and ADUs

The code calls for a newly installed PV system or newly installed PV modules, so panels already on the main house do not satisfy a new detached ADU’s requirement. Adding modules to the existing array can be a way to provide the capacity. Show it on the ADU’s permit application.

## Battery-Ready Wiring

New single-family homes are **not** required to install a battery. What the code requires, for one and two unit homes with electrical service over 125 amps, is battery-ready wiring: either battery-ready interconnection equipment or a dedicated raceway to a backup loads panel, at least four identified branch circuits, a main panel busbar rated at 225 amps or more and reserved space near the panel for transfer equipment. Battery-ready is a rough-in cost. A battery is a much larger purchase.

Some owners still choose storage, for example to use solar power in the evening. Storage requirements in the 2025 code apply to certain other buildings, such as many multifamily buildings over three stories and many nonresidential buildings.

## How Solar Compliance Is Documented and Verified

1. **At permit:** the required PV size is shown on the CF1R and the array appears on the permit plans.
2. **During construction:** the installed system has to match or exceed what the compliance documents require.
3. **After installation:** the PV installer completes the Certificate of Installation for the PV system (CF2R-PVB), with a solar assessment report showing the shading on the installed array.
4. **At final:** the building department checks that the certificate is complete and correct before closing the permit.

The CF1R, the solar plans and the installed array all have to agree, so the energy consultant and solar installer should coordinate early. A late redesign that drops below the documented size is a compliance problem, not just a change order.

## Planning Advice for Builders and Designers

Run the solar calculation before the roof design is final. Orientation, dormers, vents and rooftop equipment all compete for the same unshaded area. Keep the required kW number in the project file from the CF1R stage on, and document any exemption instead of assuming it. Settle the classification question first: if the project is an addition or conversion, there may be no PV requirement to plan around.

For more, see [what is a CF1R?](/resources/what-is-a-cf1r) and [Title 24 requirements for ADUs](/resources/adu-title-24-requirements). You can also [find a certified HERS or ECC rater](/directory) for the field verification your project needs, or browse [raters in Climate Zone 15](/directory/zone/15).`,
  faqs: [
    {
      q: 'Does an addition to my home trigger the solar requirement?',
      a: 'Generally no. The code states that the single-family PV requirement does not apply to additions, and a garage conversion counts as an addition. The requirement is aimed at newly constructed buildings.',
    },
    {
      q: 'Does a detached ADU need solar?',
      a: 'In most cases, yes, because a new detached ADU follows new-construction rules. Common exemptions are a calculated size under 1.8 kWdc and a roof with too little usable, unshaded area.',
    },
    {
      q: 'How big does my system have to be?',
      a: 'For a single-family home it comes from Equation 150.1-C, using conditioned floor area, number of dwelling units and climate zone factors, and can be lower if the usable roof area is limited. Your CF1R shows the number.',
    },
    {
      q: 'My main house already has solar. Does that cover my ADU?',
      a: 'Not by itself. The requirement is for a new system or newly installed modules. Adding modules to the existing array can be a way to provide the capacity.',
    },
    {
      q: 'Is a battery required with new-home solar?',
      a: 'Not for new single-family homes or ADUs. One and two unit homes with electrical service over 125 amps must be battery-ready, which means wiring and panel provisions, not the battery itself.',
    },
  ],
  related: ['what-is-a-cf1r', 'adu-title-24-requirements', 'performance-path-title-24'],
}

export default article
