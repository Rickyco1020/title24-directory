import type { Article } from './types'

const article: Article = {
  title: 'Duct Leakage Testing in California: How It Works, the Limits, and How to Pass',
  seoTitle: 'Duct Leakage Testing in California',
  description:
    'Duct leakage testing is one of the most common Title 24 field verifications. Here is how the test works, when it is required, what the 2025 limits are and how to pass.',
  tags: ['HERS', 'Testing'],
  content: `## What duct leakage testing measures

Duct leakage testing measures how much air escapes from your HVAC ductwork before it reaches a register. Joints, seams, boots and takeoffs can all leak, and air that leaks into an attic, crawlspace or wall cavity is air you paid to heat or cool and never got to use.

It is one of the most common field verifications under Title 24. Under the 2025 Energy Code it is verified by an ECC-Rater (formerly called a HERS rater) who is independent of the contractor that installed the work. The rater records the result on a CF3R certificate of verification, and the building department looks for it before closing out the permit.

This guide covers single-family homes and townhouses under the 2025 code. Permits applied for before January 1, 2026 follow the 2022 code.

## How the test is performed

The tester uses a calibrated fan and pressure gauge, often called a **duct blaster**. The supply and return openings are sealed, the fan pressurizes the duct system to 25 Pascals, and the airflow needed to hold that pressure is measured in cubic feet per minute, written CFM25. The more air the fan has to push in to hold pressure, the leakier the system.

The result is compared with a limit expressed as a percentage of the system's air handler airflow. Your CF1R certificate of compliance identifies duct testing as a required measure, and the installer records their own test on the CF2R before the rater verifies.

## What the leakage limits are

The limit depends on the scope of the work:

- **New duct systems**, in a new home or as an entirely new or complete replacement duct system in an existing one: total leakage of no more than **5 percent**. A replacement duct system counts as complete when at least 75 percent of it is new material.
- **Altered systems**, including extensions of existing ducts and equipment changeouts: total leakage of no more than **10 percent**, or leakage to outside of no more than **7 percent**.
- **Smoke test alternative**: if an altered system cannot meet either number, all accessible leaks are sealed and the rater verifies the sealing with a smoke test and visual inspection. It is a fallback, not a choice you can make up front to skip the leakage test.

Garages have an extra rule. When new or replacement ducts, air handlers, cooling or heating coils or plenums are located in a garage, the system must either measure 6 percent leakage or less, or have all accessible leaks in the garage space sealed and verified by the rater with a smoke test and visual inspection.

## When testing is required

In new construction, ducted space conditioning systems are sealed and tested. In an existing home, two things trigger the test:

- **New ductwork.** Installing more than 25 feet of new or replacement space conditioning duct.
- **Equipment replacement.** Installing or replacing equipment connected to the ducts, including the air handler, the outdoor condensing unit of a split system, or a cooling or heating coil. The connected ducts are tested even if you do not touch them.

The equipment replacement trigger has three exceptions: duct systems documented as already sealed and verified by an earlier field test, duct systems with less than 40 linear feet of duct in total, and existing ducts that are constructed, insulated or sealed with asbestos.

Note what the 40 foot figure is. It is an exception for very small duct systems, not the amount of new duct that triggers a test.

**Ductless mini-split systems have no ducts, so there is no duct leakage test.** That is one reason they are popular for ADUs, additions and changeouts. Ducted mini-splits are a different matter, because they do have ducts.

## Where ducts leak

Connections are the places to check. The rater's visual inspection for sealing accessible leaks looks at connections to plenums, coils and the air handler, penetrations into the unit, the air handler door panel, register boots, and the joints between duct lengths and at takeoffs, wyes and tees.

Seal with mastic or tapes and closures that meet the UL 181 standards. Cloth-back rubber adhesive duct tape may not be used to seal joints unless it is combined with mastic and drawbands. Flex duct should be mechanically fastened as well as sealed, and boots should be sealed to the surrounding drywall or floor.

## How to pass the first time

1. **Seal during installation.** Sealing is easiest while ducts are still open and reachable.
2. **Test before the rater arrives.** Finding a disconnected boot yourself costs much less than finding it through a failed verification.
3. **Check connections before drywall** wherever the project allows, so leaks can be fixed without opening finished work.
4. **Know your target.** Make sure the crew knows which limit applies to this job.

## What happens if the system fails

The failed result is recorded, the contractor finds and fixes the leaks, and the rater tests again. That can mean a return trip, so ask what a retest costs. The measure is not signed off on the CF3R until it passes, which can hold up final inspection.

For changeouts, see [Do you need a HERS rater for an HVAC replacement?](/resources/hvac-replacement-hers-rater). For the paperwork, see [CF2R vs. CF3R: which certificate is which](/resources/cf2r-vs-cf3r), and for the verifier's role, [What is a HERS rater?](/resources/what-is-a-hers-rater). When you are ready to schedule, [find a HERS / ECC rater near you](/directory).`,
  faqs: [
    {
      q: 'Who performs duct leakage testing?',
      a: 'The installer tests their own work and records it on the CF2R, and a certified ECC-Rater (formerly HERS rater) verifies it and signs the CF3R. The rater has to be independent: they cannot be an employee of, or have a financial interest in, the business responsible for the installation.',
    },
    {
      q: 'When should I schedule the duct test?',
      a: 'As soon as the system is installed, or at rough-in on new construction, while the ducts can still be reached. Book ahead so the rater visit does not hold up final inspection.',
    },
    {
      q: 'What does the 25 Pascals number mean?',
      a: 'It is the test pressure. The duct system is pressurized to 25 Pascals and the airflow needed to hold that pressure, in CFM25, is the leakage measurement. Testing at a standard pressure makes results comparable between systems.',
    },
    {
      q: 'My ducts are existing and untouched. Do they get tested?',
      a: 'They can. Replacing the air handler, outdoor condensing unit, or a cooling or heating coil triggers a test of the connected duct system even if the ducts are not modified, unless an exception applies, such as less than 40 linear feet of duct in total or a documented earlier verification.',
    },
    {
      q: 'Can a system that fails be fixed without tearing out drywall?',
      a: 'Often, if the leaks are at connections you can reach. For altered systems that still cannot meet the leakage limit, the code allows all accessible leaks to be sealed and verified with a smoke test and visual inspection.',
    },
  ],
  related: ['hvac-replacement-hers-rater', 'cf2r-vs-cf3r', 'what-is-a-hers-rater'],
}

export default article
