# health-systems — research note

**Unit:** `health-systems` · Family: Life · Domain: health_systems · Era: 3
**Sources:** 9 (4 A, 4 B, 1 C) · **Coverage:** health financing, health workforce, facilities, UHC, immunization
**Status:** complete for source inventory; facility-level coverage is the weakest area.

## What I covered

I mapped the open-data supply for health financing, workforce, facilities, UHC service coverage and immunization. The set leans on primary producers: WHO for expenditure, UHC, workforce, immunization and facility-survey standards; the World Bank for harmonized cross-country and household-survey indicators; and the OECD for comparable high-income/partner-country statistics. I did not attempt to produce estimates.

## Source inventory

| ID | Source | Indicator | Grade | Access |
|---|---|---|---|---|
| 001 | WHO Global Health Expenditure Database (GHED) | Health expenditure by source/function/geography, 2000–2023 | A | Portal; export terms to confirm |
| 002 | WHO Global Health Observatory (GHO) | UHC 3.8.1/3.8.2, workforce density, immunization coverage | A | Portal and downloads |
| 003 | WHO GHO OData API | Same GHO indicators, machine-readable | A | API |
| 004 | WHO/UNICEF WUENIC | Model-based national immunization coverage estimates (annual; antigen-dependent start) | A | Portal, country profiles/PDFs |
| 005 | WHO/UNICEF Immunization Data portal | JRF-reported coverage, programme indicators, vaccine introduction, schedules, VPD cases | B | Portal, downloads |
| 006 | World Bank HNP Statistics | Harmonized cross-country health/nutrition/population indicators | B | DataBank portal, API, extracts |
| 007 | World Bank HEFPI | Household-survey effective coverage and financial protection, 1982–2021 | B | Data Catalog, bulk/API |
| 008 | OECD Health Statistics | Expenditure, human resources, provider resources, utilization, quality, 2026 edition | B | OECD Data Explorer |
| 009 | WHO Harmonized Health Facility Assessment (HHFA) | Standardized facility availability/readiness/quality/management methodology and archive | C | Portal, guides, archive |

## What stands out

**Financing and UHC are the strongest areas.** GHED is the authoritative global expenditure series and the upstream source for World Bank WDI and GHO figures. GHO adds the two SDG 3.8 indicators: the service coverage index and financial hardship from out-of-pocket spending. HEFPI adds a different, survey-based view of effective coverage and catastrophic/impoverishing spending, disaggregated by urban/rural and subnational region where samples allow.

**Immunization has two distinct data streams.** WUENIC is model-adjusted and extrapolates for non-reporting countries; the Immunization Data portal carries JRF-reported country data and programme indicators. They answer different questions and should not be treated as interchangeable. The same applies to reported VPD cases, which are surveillance counts rather than incidence.

**Facilities are the clear weak spot.** HHFA is a standardized survey methodology and resource package (availability, readiness, quality, management/finance), building on SARA. It is the right tool for designing a facility survey and for harmonizing indicators, but it is not a global facility registry. The global archive currently holds survey reports; metadata and microdata are described as coming in the future where countries authorize them. There is no open, globally consistent facility-level dataset in this unit.

**Workforce is only partly covered.** GHO carries workforce density indicators and OECD Health Statistics carries detailed human-resource series for OECD/partner countries. Neither captures skill mix, licensure, actual presence or distribution consistently, and the occupation/activity definitions differ across sources.

## Gaps and caveats

- **No global open facility registry.** Facility analysis must rely on country surveys, master facility lists or non-open administrative data.
- **JRF reporting is voluntary and uneven.** Missing country data are not evidence of low coverage; WUENIC's extrapolations fill that gap by assumption.
- **Definitional drift is real.** Workforce density uses different activity/occupation definitions; SDG 3.8.2 was redefined in 2025 and the 2017-definition series is archived; HNP/HEFPI and GHO use overlapping inputs but different adjustments.
- **Freshness.** GHED's 2025 release carries 2023 spending; HEFPI ends in 2021; OECD and WUENIC lags are publication cycles. Reference years must be stated with any figure.
- **Compilation bias.** GHED, HNP, HEFPI and GHO all blend reported data with estimates or re-analysis. They are not independent measurements of the same thing.

## Verification

All nine landing pages or documentation pages were loaded during this unit. `verified` is `true` for each. I did not exercise GHED bulk/API endpoints, the World Bank API, OECD Data Explorer downloads, or the HHFA archive; those access paths should be tested before automation. No URLs were guessed, and no metadata was filled in from publisher claims alone.

## What I would check next

Test GHED's data-explorer export and API/licensing terms; confirm whether HEFPI has a post-2021 release; compare WUENIC and JRF coverage for non-reporting countries; and check whether any country-level facility microdata have appeared in the HHFA global archive.