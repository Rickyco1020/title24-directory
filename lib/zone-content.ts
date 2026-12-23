/**
 * What each climate zone page says about its zone.
 *
 * Counties are not typed here. They come from countiesForZone, the CEC mapping
 * in lib/climate-zones.ts, so this file cannot disagree with the map or the
 * county pages.
 *
 * largestCities: the eight biggest cities CITY_ZONES places in the zone, by
 * U.S. Census Bureau population estimate for July 1, 2024 (sub-est2024_6.csv).
 * A city split between zones is ranked by its whole population.
 *
 * explainer: temperatures and heating degree-days are from the 2025 Reference
 * Joint Appendix JA2 (Tables 2-1 and 2-3); code requirements are from the 2025
 * Energy Code, Tables 150.1-A and 150.1-C and Section 150.2(b)1. Both change
 * with the code cycle, so recheck every number here when the 2028 code lands.
 *
 * lib/zone-content.test.ts checks the shape, the lengths and the city lists.
 */
import { countiesForZone, type ZoneCounties } from './climate-zones'
import { CZ_NUMBERS } from './zone-map'

/** Bump when the text below changes: the sitemap uses it as a lastmod. */
export const ZONE_CONTENT_UPDATED = '2026-12-22'

type ZoneCopy = {
  /** City slugs, largest first. */
  readonly largestCities: readonly string[]
  /** One string per paragraph, 150 to 250 words in all. */
  readonly explainer: readonly string[]
}

export type ZoneContent = ZoneCopy & {
  readonly zone: string
  readonly counties: ZoneCounties
}

const ZONE_COPY: Record<string, ZoneCopy> = {
  '1': {
    largestCities: ['eureka', 'arcata', 'fortuna', 'fort-bragg', 'crescent-city', 'rio-dell', 'ferndale', 'blue-lake'],
    explainer: [
      'Zone 1 is the far north coast. Eureka, Arcata, Fortuna and Ferndale are in it, along with Crescent City near the Oregon line, Fort Bragg on the Mendocino coast and part of Sonoma County. Cold ocean water and fog keep the gap between summer and winter small.',
      "Almost all of the load is heating. The summer design temperature is 68°F in Eureka, Arcata and Crescent City, and no other zone's reference city is below 82°F. Arcata logs 5,029 heating degree-days a year, second only to the mountain station that stands for Zone 16. Its coldest night in a typical year is only about 28°F.",
      'On the prescriptive path, a new home has no limit on solar heat gain through its windows, no cap on west-facing glass, and no cool roof or whole-house fan to install. The attic is stricter than on the rest of the coast, with R-38 at the ceiling where Zones 3 and 5 accept R-30. A basic 240-volt heat pump water heater needs a compact piping layout, with short runs from the tank to the fixtures, which only Zone 16 also requires. Models that meet the NEEA Tier 3 specification are excused from it.',
      'A rater verifies refrigerant charge on heat pumps, new or altered, and not on air conditioners.',
      'Mendocino and Sonoma counties are shared with Zone 2. Fort Bragg is in Zone 1, and Ukiah is in Zone 2. All of the Sonoma cities map to Zone 2, so look up rural addresses there.',
    ],
  },
  '2': {
    largestCities: ['santa-rosa', 'napa', 'san-rafael', 'petaluma', 'novato', 'rohnert-park', 'windsor', 'american-canyon'],
    explainer: [
      "Zone 2 is wine country and the warmer side of the North Bay. It covers Napa and Lake counties, inland Mendocino County around Ukiah and Willits, all of Sonoma County's cities, and Marin towns including San Rafael, Novato and Larkspur. The Coast Ranges hold back much of the ocean fog, though marine air still reaches Petaluma and the towns near the bay.",
      "Santa Rosa gets a real winter and a hot summer. At 2,980 heating degree-days a year it needs more heating than Sacramento, at 2,843, and its summer design temperature of 95°F is only three degrees lower. San Rafael is milder at 88°F. Lakeport, 1,347 feet up, logs 3,728 heating degree-days.",
      'Zone 2 treats air conditioners the way the Central Valley zones do. A rater has to verify the refrigerant charge on a new or altered one, while Zones 1 and 3 ask for that check on heat pumps only. On the prescriptive path, new homes here also have a solar heat gain coefficient limit of 0.23 on windows and a 5 percent of floor area cap on west-facing glass. Zones 1 and 3 have neither. Whole-house fans and cool roofs are left to Zone 12, to the east.',
      'Marin and Sonoma are the counties to check. Larkspur is in Zone 2, and Corte Madera, right beside it, is in Zone 3. Sonoma and Mendocino counties are shared with Zone 1.',
    ],
  },
  '3': {
    largestCities: ['san-francisco', 'oakland', 'fremont', 'salinas', 'hayward', 'vallejo', 'berkeley', 'richmond'],
    explainer: [
      'Zone 3 follows the shores of San Francisco Bay and Monterey Bay. San Francisco, Oakland, Berkeley, Fremont and Redwood City are in it, and so are Santa Cruz, Salinas and Monterey. Ocean air comes in through the Golden Gate and up the Salinas Valley, and summer stays cool wherever it reaches.',
      "The summer design temperature is 77°F in Pacifica, 82°F in Oakland and 86°F in Fremont. Heating is the larger load. San Francisco logs 3,080 heating degree-days a year and Monterey 3,556, both more than Sacramento's 2,843. Nights are milder, though: Oakland's coldest in a typical year is about 32°F, Sacramento's 26°F.",
      'New homes on the prescriptive path need windows that hold heat in, with a maximum U-factor of 0.27. The Southern California coast is allowed 0.30. There is no limit on solar heat gain and no cap on west-facing glass. If the ducts run through a vented attic, R-30 at the ceiling and a radiant barrier are enough, while Zone 4 asks for R-38 and another R-19 under the roof deck.',
      'Other zones start close by. Concord, Walnut Creek and Livermore are in Zone 12, San Jose is in Zone 4, San Rafael is in Zone 2, and Vallejo is split between 3 and 12. On an air conditioner replacement, a rater has to verify the refrigerant charge in Zones 2 and 12, while in Zones 3 and 4 that check covers heat pumps only.',
    ],
  },
  '4': {
    largestCities: ['san-jose', 'sunnyvale', 'santa-clara', 'mountain-view', 'milpitas', 'palo-alto', 'gilroy', 'cupertino'],
    explainer: [
      'San Jose is the reference city for Zone 4, but the zone runs a long way south of it. Most of its cities are in Santa Clara County, from Palo Alto to Gilroy. It also takes in Hollister, the Salinas Valley at Greenfield and King City, and Paso Robles and Atascadero. The Santa Cruz Mountains and the Santa Lucia Range stand between these valleys and the ocean.',
      'San Jose leans toward heating, with 2,438 heating degree-days a year and a summer design temperature of 84°F. Paso Robles is harder on equipment in both seasons: 96°F in summer, and 19°F on the coldest night of a typical year.',
      "The attic is where Zone 4 differs most from the coast. On the prescriptive path, a new home with ducts in a vented attic needs R-19 insulation below the roof deck as well as R-38 at the ceiling. Zones 3 and 5 require no below-deck insulation. Moving the ducts into conditioned space removes that layer and leaves an R-30 ceiling with a radiant barrier. The rater's refrigerant charge check covers heat pumps only.",
      "Five of the zone's seven counties are shared with other zones. Palo Alto is in Zone 4 and Menlo Park in Zone 3. Greenfield is in Zone 4, and Soledad, the next town north, is in Zone 3. Atascadero is in Zone 4, the city of San Luis Obispo in Zone 5.",
    ],
  },
  '5': {
    largestCities: ['santa-maria', 'san-luis-obispo', 'lompoc', 'arroyo-grande', 'grover-beach', 'morro-bay', 'pismo-beach', 'solvang'],
    explainer: [
      'Zone 5 is a short stretch of the Central Coast, from Morro Bay and San Luis Obispo through Pismo Beach and Arroyo Grande to Santa Maria, Lompoc and Solvang. Its main valleys open west to the Pacific, so marine air travels well inland.',
      "Heating is the load to design for. Santa Maria has 3,053 heating degree-days a year, more than Oakland's 2,909 and far more than Torrance's 1,859, and its coldest night in a typical year is about 25°F. Summer design temperatures run from 76°F in Lompoc to 85°F in San Luis Obispo.",
      'On the prescriptive path, a new home needs a maximum U-factor of 0.27, with no limit on solar heat gain. Zone 6 allows 0.30 but caps the solar heat gain coefficient at 0.23, so a window that passes in Santa Barbara can fail in Santa Maria, and the reverse. New units of 500 square feet or less may use 0.30, an exception written for Zone 5 alone.',
      'The solar requirement is the smallest in the state for a 2,000 square foot home, at 2.23 kW. A single new home under about 1,260 square feet falls below the 1.8 kW cutoff and needs no panels.',
      'Santa Barbara County is split three ways: Santa Maria in Zone 5, Goleta and the city of Santa Barbara in Zone 6, and another part in Zone 4. In San Luis Obispo County, Paso Robles and Atascadero are in Zone 4.',
    ],
  },
  '6': {
    largestCities: ['los-angeles', 'long-beach', 'irvine', 'oxnard', 'huntington-beach', 'garden-grove', 'torrance', 'thousand-oaks'],
    explainer: [
      'Zone 6 is the Southern California beach strip: Goleta and Santa Barbara, Ventura and Oxnard, Malibu and Santa Monica, then Huntington Beach, Newport Beach and San Clemente. The marine layer and the afternoon sea breeze set the temperature on most summer days.',
      "Both loads are small. The summer design temperature is 76°F in Santa Monica and 81°F in Huntington Beach, compared with 92°F inland at Fullerton. Santa Monica's coldest night in a typical year is about 39°F. The Santa Barbara airport is colder in winter, at 29°F and 2,487 heating degree-days a year to Santa Monica's 1,873.",
      'The prescriptive package for new homes is correspondingly light. Zones 6 and 7 are the only two that allow framed walls at a maximum U-factor of 0.065 instead of 0.048. No whole-house fan, cool roof or insulation below the roof deck is required. Sun control still applies: windows need a solar heat gain coefficient of 0.23 or lower, and west-facing glass is held to 5 percent of floor area.',
      'A rater verifies refrigerant charge on heat pumps, new or altered. In Zones 8 and 9 the check covers air conditioners too, which makes the inland boundary worth looking up. Los Angeles is divided among Zones 6, 8 and 9. Long Beach, Torrance, Carson, Irvine and Garden Grove are each split between 6 and 8. In Ventura County, Oxnard and Camarillo are in Zone 6 and Simi Valley in Zone 9. Thousand Oaks is split, with Newbury Park on the Zone 6 side.',
    ],
  },
  '7': {
    largestCities: ['san-diego', 'chula-vista', 'oceanside', 'carlsbad', 'vista', 'encinitas', 'la-mesa', 'national-city'],
    explainer: [
      'Zone 7 lies entirely in San Diego County. Oceanside, Carlsbad, Encinitas, Del Mar, Coronado, National City and Imperial Beach are on or near the water. Vista, La Mesa and Lemon Grove are a few miles inland.',
      "No reference city in the state has a warmer coldest night. At the San Diego airport it is about 38°F in a typical year, and heating degree-days come to 1,507. Summer depends on distance from the beach. The summer design temperature is 78°F in Oceanside and 82°F at the airport, then 87°F in La Mesa and 89°F in Vista, where cooling is a real load.",
      'For new homes, the prescriptive envelope rules match Zone 6: framed walls at a maximum U-factor of 0.065, R-30 ceilings with a radiant barrier, windows with a solar heat gain coefficient of 0.23 or lower, and no cool roof or whole-house fan. Solar is worth checking on an ADU. A new 1,000 square foot detached ADU works out to 1.72 kW here, under the 1.8 kW cutoff, so no panels are required. In Zone 10 the same unit works out to 2.04 kW and needs them.',
      'San Diego and Chula Vista are each split between Zones 7 and 10. El Cajon, San Marcos, Escondido and Poway are in Zone 10, and parts of the county are in Zones 14 and 15. A rater verifies refrigerant charge on air conditioners as well as heat pumps in Zone 10, and on heat pumps only in Zone 7.',
    ],
  },
  '8': {
    largestCities: ['los-angeles', 'long-beach', 'anaheim', 'irvine', 'santa-ana', 'garden-grove', 'fullerton', 'torrance'],
    explainer: [
      'Between the beach cities and the inland valleys, Zone 8 covers the broad plain of Los Angeles and Orange counties, including Inglewood, Compton, Downey, Anaheim, Santa Ana and Fullerton. It also reaches south to Lake Forest and Mission Viejo. The sea breeze weakens as it crosses this ground. Summer design temperatures climb from 84°F in Hawthorne to 88°F in Downey and 92°F in Fullerton.',
      "Winter asks little of a heating system. Santa Ana's 1,430 heating degree-days a year are fewer than the San Diego airport's 1,507, and Fullerton's coldest night of a typical year is about 30°F.",
      'Coming inland from Zone 6, the rules tighten. A new or altered air conditioner needs its refrigerant charge verified by a rater, a check Zone 6 reserves for heat pumps. On the prescriptive path, new homes over 500 square feet need a whole-house fan, and framed walls go from a maximum U-factor of 0.065 to 0.048. If the ducts run through a vented attic, the roof deck needs R-19 insulation below it, which Zone 6 does not ask for. All of these requirements carry over unchanged into Zone 9.',
      'The Zone 6 line passes through Long Beach, Torrance, Carson, Irvine and Garden Grove, and Los Angeles is divided among Zones 6, 8 and 9. Replacing an air conditioner in Torrance calls for the charge check only on the Zone 8 side.',
    ],
  },
  '9': {
    largestCities: ['los-angeles', 'santa-clarita', 'glendale', 'pomona', 'pasadena', 'simi-valley', 'thousand-oaks', 'west-covina'],
    explainer: [
      "Zone 9 is the valley side of greater Los Angeles. It takes in the San Fernando and San Gabriel valleys, Glendale, Pasadena and Pomona, then runs into Ventura County through Thousand Oaks, Simi Valley and Ojai. Hills separate most of it from the ocean, and the state's design tables show the difference: a summer design temperature of 94°F in Burbank, against 84°F in Torrance on the coast.",
      "That makes cooling the bigger load. Heating is light. On the coldest night of a typical year Burbank drops to about 29°F, but its 1,701 heating degree-days a year are fewer than Torrance's.",
      'Title 24 follows the heat. On the prescriptive path, a new home here needs windows with a solar heat gain coefficient of 0.23 or lower, west-facing glass held to 5 percent of floor area, and a whole-house fan unless the home is 500 square feet or smaller. A rater also has to verify the refrigerant charge on a new or altered air conditioner. In Zone 6, along the beach, that check applies to heat pumps only.',
      'Zone lines cut through cities here. Los Angeles falls in Zones 6, 8 and 9, and Santa Clarita in 9 and 16, so look up the project address before anyone sizes equipment or orders windows.',
    ],
  },
  '10': {
    largestCities: ['san-diego', 'riverside', 'chula-vista', 'san-bernardino', 'fontana', 'moreno-valley', 'ontario', 'rancho-cucamonga'],
    explainer: [
      "The Inland Empire and inland San Diego County share Zone 10. Riverside, Ontario, Fontana, Corona, Hemet and Temecula are in it, and so are Escondido, San Marcos, Poway and El Cajon. Hills and distance take away most of the ocean's cooling.",
      "Summer sets the equipment size in most of the zone. The summer design temperature is 99°F in Riverside and 104°F in San Jacinto. The San Diego side is easier, with 88°F in Escondido and 90°F in El Cajon. Riverside's 1,818 heating degree-days a year are modest, but its coldest night of a typical year still drops to about 27°F.",
      "Heading east from Los Angeles or San Diego, this is the first zone where a new home needs a cool roof. On the prescriptive path, a steep-slope roof has to have an aged solar reflectance of at least 0.20, which Zones 7, 8 and 9 do not require. The jump from Zone 7 is the larger one. Zone 10 adds a whole-house fan in new homes over 500 square feet, and a rater's refrigerant charge check on new and altered air conditioners.",
      'San Diego and Chula Vista are each split between Zones 7 and 10, and the city of San Bernardino between 10 and 16. Elsewhere in San Diego County, Vista and La Mesa are in Zone 7, while their neighbors San Marcos and El Cajon are in Zone 10.',
    ],
  },
  '11': {
    largestCities: ['roseville', 'chico', 'redding', 'rocklin', 'yuba-city', 'lincoln', 'oroville', 'red-bluff'],
    explainer: [
      'Zone 11 is the north end of the Central Valley plus the foothills on its Sierra side. Redding, Red Bluff, Chico and Yuba City are down in the valley. Auburn, Grass Valley and Nevada City are up the hill. Mountains close the valley off above Redding, and the Delta breeze that cools Sacramento on summer evenings rarely gets that far.',
      "Red Bluff, the state's reference station here, has a summer design temperature of 102°F, four degrees above Sacramento's, and a coldest night of about 24°F in a typical year. Elevation shifts the balance. In Nevada City, at 2,600 feet, the same two figures are 92°F and 14°F, so heating matters more in a foothill house than in a Redding one.",
      'Window, wall, attic and cool roof rules for a new home on the prescriptive path match Zone 12 next door. Solar is the main difference. A 2,000 square foot home works out to 3.11 kW of panels in Zone 11 and 2.63 kW in Zone 12. That gap falls between neighboring suburbs: Roseville and Rocklin are in Zone 11, Citrus Heights and Folsom in Zone 12.',
      'Butte, Nevada, Placer, Shasta, Tehama and Yuba counties are each split with Zone 16, which drops the cool roof, the whole-house fan and the limit on solar heat gain through windows. In Nevada County, Grass Valley is Zone 11 and Truckee is Zone 16.',
    ],
  },
  '12': {
    largestCities: ['sacramento', 'stockton', 'modesto', 'elk-grove', 'concord', 'vallejo', 'fairfield', 'antioch'],
    explainer: [
      'Sacramento, Stockton, Modesto and Merced are in Zone 12, and so are Concord, Walnut Creek, Dublin, Pleasanton and Livermore. Those last five count as Bay Area on most maps, but hills stand between them and the water, and the energy code groups them with the Central Valley.',
      'Summer is what separates the two sides of the hills. The summer design temperature is 82°F in Oakland, 93°F in Livermore and 98°F in Sacramento, where the Delta breeze takes the edge off the evenings. Heating differs far less: 2,909 heating degree-days a year in Oakland and 2,843 in Sacramento.',
      'Alameda, Contra Costa and Solano counties are each split between Zones 3 and 12, and so is the city of Vallejo. On the prescriptive path, a new home in Zone 12 needs windows with a solar heat gain coefficient of 0.23 or lower, a cool roof product on a steep-slope roof, and a whole-house fan if it is over 500 square feet. Zone 3 asks for none of those. A rater also has to verify refrigerant charge on a new or altered air conditioner in Zone 12, while in Zone 3 that check covers heat pumps only.',
      'Solar is lighter here than in the rest of the Central Valley. A 2,000 square foot home works out to 2.63 kW, compared with 3.11 kW in Zone 11 and 3.30 kW in Zone 13. Yolo County is split with Zone 11, but Davis and Woodland are both Zone 12.',
    ],
  },
  '13': {
    largestCities: ['fresno', 'bakersfield', 'visalia', 'clovis', 'tulare', 'madera', 'porterville', 'hanford'],
    explainer: [
      'Fresno, Bakersfield, Visalia and the farm towns around them make up Zone 13, the southern end of the Central Valley. The Sierra Nevada, the Coast Ranges and the Tehachapi Mountains close it in on three sides, and summer heat sits on the valley floor.',
      'There is little relief from one town to the next. The summer design temperature is 100°F in Fresno, 101°F in Bakersfield and 97°F in Coalinga, over by the Coast Ranges. Cooling is the bigger job, but tule fog season still needs a working heater: heating degree-days come to 2,650 a year in Fresno and 2,185 in Bakersfield.',
      'For new homes on the prescriptive path, the main differences from Zone 12 to the north are the roof and the solar. A low-slope roof needs an aged solar reflectance of at least 0.63, a rule found elsewhere only in Zone 15, the low desert. Solar is also larger. A 2,000 square foot home works out to 3.30 kW, compared with 2.63 kW in Zone 12, and a single new unit falls under the 1.8 kW cutoff only if it is smaller than about 324 square feet.',
      'Merced County is entirely in Zone 12, and Madera County, southeast of it, starts in Zone 13. Madera, Fresno and Tulare counties change to Zone 16 toward the Sierra. Kern County has three zones: Bakersfield is in 13, Ridgecrest in 14 and Tehachapi in 16.',
    ],
  },
  '14': {
    largestCities: ['lancaster', 'palmdale', 'victorville', 'hesperia', 'apple-valley', 'adelanto', 'ridgecrest', 'twentynine-palms'],
    explainer: [
      'Zone 14 is the high desert: Palmdale and Lancaster in the Antelope Valley, Victorville, Hesperia and Apple Valley above the Cajon Pass, then Barstow, Ridgecrest and Twentynine Palms. Most of these towns sit between 2,000 and 3,200 feet, behind mountains that keep ocean air out.',
      "Equipment here has to handle both ends of the thermometer. Palmdale's summer design temperature is 102°F, and its coldest night in a typical year is about 12°F. Burbank, across the San Gabriel Mountains, gets down to 29°F. Palmdale's 2,929 heating degree-days a year top Sacramento's 2,843, so a heat pump picked for July afternoons also needs enough capacity for January mornings.",
      'Crews who usually work in Zone 9 or 10 will find the window spec tighter. On the prescriptive path for a new home, the maximum U-factor, which measures how fast a window loses heat, is 0.27 here and 0.30 in both of those zones. The same home needs a cool roof if the slope is steep, which Zone 9 does not ask for. The low desert, Zone 15, caps solar heat gain at 0.20 instead of 0.23 and drops the whole-house fan that Zone 14 requires in homes over 500 square feet.',
      'Los Angeles County spans five zones, with Palmdale and Lancaster in this one. San Bernardino County spans four: Fontana is in 10, Victorville in 14 and Big Bear Lake in 16, with other parts in 15.',
    ],
  },
  '15': {
    largestCities: ['indio', 'palm-desert', 'cathedral-city', 'palm-springs', 'coachella', 'el-centro', 'la-quinta', 'calexico'],
    explainer: [
      'Several Zone 15 cities are below sea level: El Centro by 30 feet, Brawley by 100. This is the low desert, made up of the Coachella Valley, all of Imperial County, and Blythe on the Colorado River. Mountains to the west cut it off from the ocean.',
      'The summer design temperature in Palm Springs is 112°F, ten degrees above the reference station of any other zone. Blythe is at 111°F and El Centro at 110°F. Palm Springs logs 1,109 heating degree-days a year, fewer than San Diego, though a typical winter still has a night near 26°F.',
      "Check the windows first. On the prescriptive path, a new home here needs a solar heat gain coefficient of 0.20 or lower. Every other zone with a limit uses 0.23, so glass ordered at Riverside's limit will miss it. Solar comes to 4.59 kW on a 2,000 square foot home. The next highest zone, 13, comes to 3.30 kW. A new home with a low-slope roof needs an aged solar reflectance of at least 0.63, a rule shared only with Zone 13. The whole-house fan required in Zones 8 through 14 is not required here.",
      'Riverside County is split among Zones 10, 15 and 16, and one line falls in the San Gorgonio Pass: Beaumont is Zone 10, and Banning, the next city east, is Zone 15. Banning is 2,349 feet up, with a summer design temperature of 99°F. Parts of San Bernardino and San Diego counties are also in Zone 15.',
    ],
  },
  '16': {
    largestCities: ['santa-clarita', 'san-bernardino', 'south-lake-tahoe', 'truckee', 'susanville', 'tehachapi', 'yreka', 'mammoth-lakes'],
    explainer: [
      'Zone 16 is the mountains. It covers the Sierra Nevada from Portola and Truckee down past Mammoth Lakes, the volcanic country around Mount Shasta and Alturas, Tehachapi, and Big Bear Lake. Many of its counties are only partly in it. Placer, El Dorado, Fresno and Tulare counties all start in the valley or the foothills in another zone and climb into Zone 16 to the east.',
      "Heating sets the design. The state's reference station at Blue Canyon, 5,280 feet up, logs 5,704 heating degree-days a year, about twice Sacramento's 2,843. Truckee logs 8,230, and its coldest night in a typical year is 10 below zero. Summers vary more: the summer design temperature is 79°F in South Lake Tahoe and 94°F in Susanville.",
      'The prescriptive package changes to match. Zone 16 is the only zone that calls for slab-edge insulation (R-7) on a new home. It sets no limit on solar heat gain through windows and asks for neither a whole-house fan nor a cool roof. A heat pump water heater on the prescriptive path has to be paired with a drain water heat recovery system, which a rater verifies in the field.',
      "Solar is still required on new homes, with an exception where the building department finds the roof can't carry panels under the snow-load rules.",
    ],
  },
}

/** A zone with no entry still renders: it gets its counties and nothing else. */
export function zoneContent(zone: string): ZoneContent {
  const copy = ZONE_COPY[zone]
  return {
    zone,
    counties: countiesForZone(zone),
    largestCities: copy?.largestCities ?? [],
    explainer: copy?.explainer ?? [],
  }
}

/** Zones whose explainer is missing or blank. Printed as a warning at build time. */
export function zonesMissingExplainer(): string[] {
  return CZ_NUMBERS.filter(zone => !zoneContent(zone).explainer.some(p => p.trim()))
}
