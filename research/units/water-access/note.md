# water-access — research note

**Unit:** water-access (Family: Life; domain: water_access; era: 3)  
**Sources:** 7 verified entries in `sources.json`  
**Coverage:** household drinking water, sanitation and hygiene service ladders; WASH-attributable burden; WDI's WASH indicator set; primary household survey microdata (DHS, MICS); and irrigation/water-use accounting (AQUASTAT).

## What I covered

- **JMP household database** — the canonical global series for the service ladders: drinking water (safely managed, basic, limited, unimproved, surface water), sanitation (safely managed, basic, limited, unimproved, open defecation) and hygiene (basic, limited, no facility). Country, residence and, where available, wealth-quintile estimates; subnational estimates where surveys support them. The database covers 2000 onward and is updated biennially.
- **JMP 2025 global report** — synthesis of 2000–2024 trends, inequalities by region/income/demographic group, and projections to 2030. It is a report, not a new data collection.
- **WHO Global Health Observatory (GHO)** — the WHO WASH theme and indicator index, with an OData API. It carries service-level indicators, handwashing, open defecation and WASH-attributable mortality/burden.
- **World Bank World Development Indicators (WDI)** — 18 WASH indicators, including safely managed drinking water (SDG 6.1.1), sanitation (SDG 6.2.1(a)) and basic handwashing (SDG 6.2.1(b)). It is a delivery/aggregation layer over JMP, not an independent measurement.
- **FAO AQUASTAT** — country water resources, water withdrawal by sector and source, irrigated area, irrigation water withdrawal, and SDG 6.4 water-stress/efficiency indicators. This is the main irrigation/water-use source in the batch.
- **DHS and MICS** — primary household survey microdata for water source, facility type, handwashing and optional water-quality testing. They measure WASH directly, but both are registration-gated, country-specific and not universal.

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

## Where it breaks

- **"Safely managed" is conditional.** It requires an improved source that is accessible on premises, available when needed and free from contamination. Countries missing one input are classified lower, so a data gap can look like a service gap.
- **JMP is modeled, not measured.** It harmonizes surveys, censuses and administrative reports and fits estimates. Informal, temporary and non-household populations are underrepresented.
- **Subnational coverage is survey-dependent.** Many countries have national estimates but no reliable subnational series; urban/rural splits can hide within-area inequality.
- **AQUASTAT mixes reported and estimated values.** Water-use variables are in 5-year periods; the symbol/flag matters. Irrigation withdrawal is not the same as agricultural withdrawal, groundwater abstraction is often unmeasured, and on-farm application or informal/urban agriculture is not captured.
- **Downstream databases are not independent.** WDI and GHO inherit JMP's inputs and may lag the latest JMP revision. Use them for convenient machine-readable access, not as a second opinion.
- **Survey microdata are registration-gated and partial.** DHS and MICS exclude non-household populations, WASH modules and water-quality testing vary by survey, and not every country has a recent round.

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

## Verification

All seven source URLs were loaded for this batch; row-level `verified` and `caveat` fields record the result. The main residual uncertainty is the JMP data-file licence (the data page does not state one) and the exact AQUASTAT export licence. No paywalls, logins or access bypasses were used; DHS and MICS require registration by design.

## What I would check next

Test the JMP API endpoint for one country and compare its vintage with the 2025 report, and confirm the country-file licence before redistribution. Check whether the AQUASTAT dissemination platform exposes a stable API and the latest reference year for irrigation water withdrawal.