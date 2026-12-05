# water-access — research note

**Unit:** water-access (Family: Life; domain: water_access; era: 3)  
**Sources:** 10 verified entries in `sources.json`  
**Coverage:** household drinking water, sanitation and hygiene service ladders; WASH-attributable burden; WDI's WASH indicator set; primary household survey microdata (DHS, MICS); irrigation/water-use accounting (AQUASTAT); satellite-derived agricultural water productivity and evapotranspiration (WaPOR); country/provincial water stress and related risk (Aqueduct); and the full SDG 6 indicator set including wastewater and ambient water quality (UN-Water SDG 6 Data Portal).

## What I covered

- **JMP household database** — the canonical global series for the service ladders: drinking water (safely managed, basic, limited, unimproved, surface water), sanitation (safely managed, basic, limited, unimproved, open defecation) and hygiene (basic, limited, no facility). Country, residence and, where available, wealth-quintile estimates; subnational estimates where surveys support them. The database covers 2000 onward and is updated biennially.
- **JMP 2025 global report** — synthesis of 2000–2024 trends, inequalities by region/income/demographic group, and projections to 2030. It is a report, not a new data collection.
- **WHO Global Health Observatory (GHO)** — the WHO WASH theme and indicator index, with an OData API. It carries service-level indicators, handwashing, open defecation and WASH-attributable mortality/burden.
- **World Bank World Development Indicators (WDI)** — 18 WASH indicators, including safely managed drinking water (SDG 6.1.1), sanitation (SDG 6.2.1(a)) and basic handwashing (SDG 6.2.1(b)). It is a delivery/aggregation layer over JMP, not an independent measurement.
- **FAO AQUASTAT** — country water resources, water withdrawal by sector and source, irrigated area, irrigation water withdrawal, and SDG 6.4 water-stress/efficiency indicators. This is the main irrigation/water-use source in the batch.
- **DHS and MICS** — primary household survey microdata for water source, facility type, handwashing and optional water-quality testing. They measure WASH directly, but both are registration-gated, country-specific and not universal.
- **WRI Aqueduct 4.0 country rankings** — baseline and projected country- and provincial-level water stress and related water-risk indicators. The dataset has 13 baseline annual indicators, 3 baseline monthly indicators and 6 future projections; baseline targets 2019, with projections for 2030, 2050 and 2080 under three CMIP6 scenarios. It is a derived prioritization product, not a direct measurement.
- **FAO WaPOR** — satellite-derived agricultural water productivity, evapotranspiration, biomass, yield and green/blue water distinction at 300 m global, 100 m national/basin and 20 m selected irrigation-scheme resolution, from 2018. It is an agricultural monitoring service, not a household WASH statistics source.
- **UN-Water SDG 6 Data Portal** — the official IMI-SDG6 compilation of the 11 global SDG 6 indicators, including safely managed drinking water, sanitation and handwashing, safely treated domestic wastewater, ambient water quality, water-use efficiency, water stress, IWRM, transboundary cooperation, ecosystem water extent, ODA and community participation. It is a reporting/compilation layer with API and bulk access, not a new measurement.

## Source table

| ID | Source | Producer | Access | License | Grade |
|---|---|---|---|---|---|
| 001 | JMP household database | WHO/UNICEF JMP | portal, API, bulk | not stated on data page; JMP reports are CC BY-NC-SA 3.0 IGO | A |
| 002 | JMP 2025 global report | WHO/UNICEF JMP | portal, PDF | CC BY-NC-SA 3.0 IGO (JMP template) | A |
| 003 | WHO GHO WASH | WHO | portal, OData API | CC BY 4.0 + WHO terms | B |
| 004 | World Bank WDI | World Bank | portal, API, bulk | CC BY 4.0 | B |
| 005 | FAO AQUASTAT core database | FAO Land and Water Division | portal, bulk | CC BY-NC-SA 4.0 (catalog); verify export terms | B |
| 006 | DHS Program data | The DHS Program | portal, bulk microdata, registration | DHS Data User Agreement | B |
| 007 | UNICEF MICS | UNICEF / national partners | portal, bulk datasets, registration | MICS data use terms | B |
| 008 | Aqueduct 4.0 country rankings | WRI | bulk (CSV/GPKG), portal | CC BY 4.0 | B |
| 009 | WaPOR v3 | FAO | portal, bulk, API | CC BY 4.0 | B |
| 010 | UN-Water SDG 6 Data Portal | UN-Water / IMI-SDG6 | portal, API, bulk | provider-specific: CC BY-NC-SA 3.0 IGO for WHO/UNICEF/FAO; CC BY 4.0 World Bank; CC BY 3.0 IGO UNDP | B |

## Where it breaks

- **"Safely managed" is conditional.** It requires an improved source that is accessible on premises, available when needed and free from contamination. Countries missing one input are classified lower, so a data gap can look like a service gap.
- **JMP is modeled, not measured.** It harmonizes surveys, censuses and administrative reports and fits estimates. Informal, temporary and non-household populations are underrepresented.
- **Subnational coverage is survey-dependent.** Many countries have national estimates but no reliable subnational series; urban/rural splits can hide within-area inequality.
- **AQUASTAT mixes reported and estimated values.** Water-use variables are in 5-year periods; the symbol/flag matters. Irrigation withdrawal is not the same as agricultural withdrawal, groundwater abstraction is often unmeasured, and on-farm application or informal/urban agriculture is not captured.
- **Downstream databases are not independent.** WDI and GHO inherit JMP's inputs and may lag the latest JMP revision. Use them for convenient machine-readable access, not as a second opinion.
- **Survey microdata are registration-gated and partial.** DHS and MICS exclude non-household populations, WASH modules and water-quality testing vary by survey, and not every country has a recent round.
- **Aqueduct is a derived prioritization score.** WRI states that the composite/overall water-risk elements cannot be directly measured and are not validated. The country rankings cover only a subset of the 13 indicators, aggregation to country/province can mask subnational hotspots, and the baseline is 2019 rather than current. Do not read the overall score as a measured water-stress level.
- **WaPOR is agricultural, not household.** It does not measure drinking water, sanitation or hygiene. The 100 m and 20 m layers cover Africa and the Near East; the 20 m level-3 product is a selected list of schemes, not a global coverage. Satellite-derived evapotranspiration and productivity depend on input products, crop masks and atmospheric assumptions; cloud gaps and quality flags matter.
- **The SDG 6 portal is a compilation, not a measurement.** It inherits national and agency data gaps, some indicators lack enough country data for a global estimate, and provider licences and methods differ. The home-page headline values may be cached or rounded; use the API or download for the exact series.

## Gaps recorded

| Scope | Type | Why it matters | Closest source |
|---|---|---|---|
| global | no_data | No open global routine monitoring of household water quality at the point of use; "safely managed" quality data are sparse. | 001 |
| global | geographic_hole | Subnational WASH estimates exist only where surveys produce them. | 001 |
| global | not_fresh | AQUASTAT water-use variables are periodic and national, not annual or real-time. | 005 |
| global | no_open_access | No globally harmonized open utility-level service data (continuity, pressure, billing, compliance). | 001 |
| global | definitional_drift | JMP ladder and "safely managed" criteria changed across editions; comparisons need the methodology vintage. | 001 |

## Definitional conflicts

1. AQUASTAT's agricultural water withdrawal (code 4250) is broader than irrigation water withdrawal (code 4475); agricultural includes other agricultural uses, and irrigation includes modelled values where national data are absent. Keep the codes distinct.
2. JMP's "safely managed" is conditional on quality plus availability/accessibility data; a low level can reflect missing inputs rather than a real service gap.
3. WHO GHO and World Bank WDI both draw on JMP but publish on different release schedules; apparent differences are usually edition timing, not independent measurement.
4. Aqueduct's overall water-risk score is a composite of many indicators and is not a measured water-stress level; it should not be compared numerically with AQUASTAT's withdrawal-to-renewable-resources ratio (SDG 6.4.2) without stating that one is a prioritization score and the other is a withdrawal ratio.

## Verification

The seven pre-existing rows were loaded and verified in the prior batch; the three new rows were loaded and verified in this batch. All ten are marked `verified: true`. The new URLs were loaded in a browser: the WRI Aqueduct country-ranking page, the FAO WaPOR data page (with the v3 catalogue confirming CC BY 4.0), and the UN-Water SDG 6 portal (with its API and terms pages). The main residual uncertainty is the JMP data-file licence (the data page does not state one) and the exact AQUASTAT export licence. No paywalls, logins or access bypasses were used; DHS and MICS require registration by design.

## What I would check next

Test the JMP API endpoint for one country and compare its vintage with the 2025 report, and confirm the country-file licence before redistribution. Check whether the AQUASTAT dissemination platform exposes a stable API and the latest reference year for irrigation water withdrawal; for the new rows, confirm the Aqueduct download licence and file vintage, query the WaPOR API for a known dekadal layer, and compare the SDG 6 API's 6.4.2 vintage with AQUASTAT.