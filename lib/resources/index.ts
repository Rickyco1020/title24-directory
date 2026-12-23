import type { Article } from './types'
import whatIsAHersRater from './what-is-a-hers-rater'
import cf2rVsCf3r from './cf2r-vs-cf3r'
import title24ComplianceGuide from './title-24-compliance-guide'
import whatIsAcceptanceTesting from './what-is-acceptance-testing'
import hersVsEccRater from './hers-vs-ecc-rater'
import title24SolarRequirements from './title-24-solar-requirements'
import whatIsACf1r from './what-is-a-cf1r'
import ductLeakageTesting from './duct-leakage-testing'
import heatPumpWaterHeaterTitle24 from './heat-pump-water-heater-title-24'
import performancePathTitle24 from './performance-path-title-24'
import aduTitle24Requirements from './adu-title-24-requirements'
import hersTestCost from './hers-test-cost'
import energyCodeChanges from './2025-energy-code-changes'
import hvacReplacementHersRater from './hvac-replacement-hers-rater'
import refrigerantChargeVerification from './refrigerant-charge-verification'
import qualityInsulationInstallationQii from './quality-insulation-installation-qii'
import howToFindCf3rRegistry from './how-to-find-cf3r-registry'
import hvacChangeoutPermitCalifornia from './hvac-changeout-permit-california'
import title24CommissioningRequirements from './title-24-commissioning-requirements'
import airBalancingTitle24 from './air-balancing-title-24'
import hvacAirflowFanEfficacyTesting from './hvac-airflow-fan-efficacy-testing'
import ventilationRangeHoodVerification from './ventilation-range-hood-verification'
import mechanicalAcceptanceTesting from './mechanical-acceptance-testing'
import lightingControlsAcceptanceTesting from './lighting-controls-acceptance-testing'

/**
 * Every resource guide, keyed by its URL slug. One file per guide in this
 * folder. Adding one also needs a row in lib/resource-dates.ts, which supplies
 * the byline, the Article schema dates and the sitemap entry.
 */
export const ARTICLES: Record<string, Article> = {
  'what-is-a-hers-rater': whatIsAHersRater,
  'cf2r-vs-cf3r': cf2rVsCf3r,
  'title-24-compliance-guide': title24ComplianceGuide,
  'what-is-acceptance-testing': whatIsAcceptanceTesting,
  'hers-vs-ecc-rater': hersVsEccRater,
  'title-24-solar-requirements': title24SolarRequirements,
  'what-is-a-cf1r': whatIsACf1r,
  'duct-leakage-testing': ductLeakageTesting,
  'heat-pump-water-heater-title-24': heatPumpWaterHeaterTitle24,
  'performance-path-title-24': performancePathTitle24,
  'adu-title-24-requirements': aduTitle24Requirements,
  'hers-test-cost': hersTestCost,
  '2025-energy-code-changes': energyCodeChanges,
  'hvac-replacement-hers-rater': hvacReplacementHersRater,
  'refrigerant-charge-verification': refrigerantChargeVerification,
  'quality-insulation-installation-qii': qualityInsulationInstallationQii,
  'how-to-find-cf3r-registry': howToFindCf3rRegistry,
  'hvac-changeout-permit-california': hvacChangeoutPermitCalifornia,
  'title-24-commissioning-requirements': title24CommissioningRequirements,
  'air-balancing-title-24': airBalancingTitle24,
  'hvac-airflow-fan-efficacy-testing': hvacAirflowFanEfficacyTesting,
  'ventilation-range-hood-verification': ventilationRangeHoodVerification,
  'mechanical-acceptance-testing': mechanicalAcceptanceTesting,
  'lighting-controls-acceptance-testing': lightingControlsAcceptanceTesting,
}
