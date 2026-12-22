import type { Article } from './types'

const article: Article = {
  title: 'Performance Path vs. Prescriptive Path: Title 24 Compliance Methods',
  seoTitle: 'Title 24 Performance vs Prescriptive',
  description:
    'California Title 24 offers two compliance approaches. Learn the difference between performance and prescriptive paths and which is right for your project.',
  tags: ['Compliance'],
  content: `## Two Ways to Show Compliance

California's Title 24 energy code offers two methods for demonstrating compliance: the prescriptive path and the performance path. Understanding the difference is important for builders, architects, and energy consultants because the choice affects design flexibility, cost, and the verification measures required.

## What Is the Prescriptive Path?

The prescriptive path is a checklist approach. It specifies exact minimum requirements for each building component: insulation R-values, window U-factors, HVAC efficiency ratings, lighting power density, and more. If every component meets or exceeds the prescribed value, the building complies. No energy modeling is required.

## What Is the Performance Path?

The performance path uses computer energy modeling to demonstrate that the proposed building design will use equal or less energy than a standard reference design. This approach allows trade-offs between building components. For example, a designer might use higher-performance windows to offset lower insulation values, as long as the total energy budget is met.

## Which Path Should You Choose?

The prescriptive path is simpler but less flexible. It works well for straightforward projects with standard designs. The performance path requires an energy consultant and modeling software but offers significantly more design freedom. Most custom homes and larger projects use the performance path because it allows optimization and often results in lower construction costs through strategic trade-offs.`,
  related: ['what-is-a-cf1r', 'title-24-compliance-guide', 'hers-vs-ecc-rater'],
}

export default article
