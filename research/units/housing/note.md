# housing — research note

**Unit:** housing | **Family:** Built | **Domain:** housing | **Era:** 5 | **Batch:** b1 | **Date:** 2026-12-05

## What I covered

Eight open sources, one per distinct instrument rather than one per website: the UN-Habitat Urban Indicators Database tables for slums and informal settlements, the SDG 11.1.1 metadata that defines the indicator, UN-Habitat's compiled housing-data pages, the World Cities Report 2026 as the global synthesis, the OECD Affordable Housing Database for cross-country affordability, Eurostat for EU housing stock and cost data, the US American Housing Survey for detailed stock and condition data, and HUD's CHAS tables for small-area cost burden.

The unit's real question is not "how many homes are there" but "which population, defined how, counted by what". The sources separate into four instruments that answer different questions and are not interchangeable: administrative/survey stock and cost series (Eurostat, AHS, CHAS), harmonized cross-country affordability indicators (OECD), and compiled global estimates of deprivation and shortage (UN-Habitat, with the SDG metadata as the normative definition).

## Source map

| ID | Source | Producer | Level | Cadence | Grade | Access / licence |
|---|---|---|---|---|---|---|
| housing-001 | Urban Indicators Database — Housing, slums and informal settlements | UN-Habitat, Data and Analytics Section | country (with regional/global aggregates) | irregular; versions May 2024 and Sept 2026 | B | bulk spreadsheets; licence unknown |
| housing-002 | SDG indicator metadata 11.1.1 (updated 2021-12-20) | UN Statistics Division; custodian UN-Habitat | global (normative) | irregular (metadata review) | B | report/PDF; licence unknown |
| housing-003 | Housing Knowledge Platform — Housing data | UN-Habitat | global | irregular; 2026 page, indicators 2010-2024 | B | portal; licence unknown |
| housing-004 | OECD Affordable Housing Database | OECD | country (about 40 economies) | annual | A | portal + data explorer/SDMX; licence unknown |
| housing-005 | Eurostat — Housing statistics | Eurostat, European Commission | country (EU/EEA) | annual (some quarterly/monthly price series) | A | portal, dashboard, SDMX/API, bulk; EU Reuse Condition / CC BY 4.0 (verify per dataset) |
| housing-006 | American Housing Survey (AHS) | US Census Bureau with HUD | country (national and metro) | biennial (since 1973) | A | portal, PUF/microdata; US federal public domain (general rule) |
| housing-007 | Comprehensive Housing Affordability Strategy (CHAS) | HUD, Office of Policy Development and Research | country (tract and above) | irregular, per ACS 5-year release | B | portal of aggregate tables; licence unknown |
| housing-008 | World Cities Report 2026: The Global Housing Crisis | UN-Habitat | global | irregular (report edition) | B | report + statistical annex; licence unknown |

## The four questions, four instruments

**Stock and change.** Eurostat and the AHS are the only sources here that measure the stock and its flows from administrative records and a large sample: dwellings, permits, completions, rents, prices, physical conditions. Neither is a global stock measure. UN-Habitat's platform gives a global stock figure (about 1.82 billion units in 2010 to 2.24 billion in 2023, an addition of more than 420 million) but it is a compiled estimate, not a census or a register.

**Tenure.** Tenure is the weakest dimension in the global data. The platform states that about three quarters of occupied units worldwide are owner-occupied, but it does not publish a comparable tenure series; the AHS and CHAS give detailed tenure (owned with or without a mortgage, rented, other), and Eurostat harmonizes dwellings by tenure. The categories are not equivalent: "owner-occupied" in a survey may include a household that owns but cannot pay the mortgage, and it says nothing about secure customary or informal tenure. No open global series reports tenure at all.

**Affordability.** Three different thresholds are in play. UN-Habitat's inadequate-housing measure is net monthly housing expenditure above 30% of total monthly income; Eurostat and OECD cost overburden is more than 40% of disposable income; the OECD also reports price-to-income ratios, which the platform estimates globally (about 9.3 in 2010 to 11.2 in 2023). A 30% income-based measure and a 40% disposable-income-based measure answer different questions and cannot be placed in one series.

**Slums and informal settlements.** This is the one place with a genuine global series, and it rests on the 2002 five-deprivation definition. The operational UN-Habitat database applies four of the five — water, sanitation, living area and structure — and states that security of tenure is excluded because of data limitations. The SDG metadata, meanwhile, defines the indicator with all five. The platform reports 1.16 billion people in slums or informal settlements in 2024, with the urban share slipping from 25.3% in 2015 to 24.8% in 2024 as urban population growth offset improvement.

## What the sources miss

- **Informal and self-built settlement.** Every global series is a household-survey or administrative construct. Settlements that are unregistered, unrecognized or outside the survey frame are under-enumerated, and the urban denominator is an administrative definition rather than a functional one. The bias is largest in the fastest-growing cities, which is exactly where the stock is changing fastest.
- **Tenure insecurity.** The fifth deprivation is the one that best captures informal and customary tenure, and it is the one dropped from the operational global series. A household can have a durable structure, water, sanitation and enough space and still be occupying without secure tenure.
- **Construction as a flow.** None of these sources is a construction-permit or starts series at global scale. Stock is a stock; the platforms' shortage figures are model estimates, and the report's deficit numbers are not reconciled to any open vintage.
- **Distribution within the stock.** Eurostat and the OECD measure cost burden for households in the survey frame; they do not tell you how many dwellings are new, substandard, overcrowded or economically obsolete without crossing into survey microdata. CHAS adds income/tenure cuts but is a derived tabulation, not a census of units.
- **Non-comparability of "slum".** The 11.1.1 metadata, the UN-Habitat operational dataset and the World Cities Report all use "slum" or "informal settlement" but not always the same four or five deprivations, reference years or denominators. A global total is a compilation of national estimates with model fills, not a harmonized measurement.

## Gaps (structured)

1. **Definitional drift (global).** The 11.1.1 metadata's five deprivations include security of tenure; the operational UN-Habitat series uses four and says so. The published indicator is not the indicator defined in its own metadata.
2. **Systematic bias (global).** Informal, self-built and unregistered settlement is under-enumerated by survey and administrative frames; the urban population denominator is administrative, not functional.
3. **Definitional drift (global, tenure).** Tenure categories differ across censuses and surveys and no open global series reports tenure; UN-Habitat's "about three quarters owner-occupied" is a compiled estimate, not a harmonized table.
4. **Not fresh (global).** The 2026 pages contain inputs of varying vintage; the slum series reaches 2024 but its components rest on older surveys, and the shortage figure is a model estimate updated with the report cycle.
5. **Geographic hole (global).** Detailed tenure, cost-burden and quality data require household surveys: the OECD database covers about 40 economies and Eurostat only the EU/EEA, while many fast-urbanizing low-income countries lack current comparable surveys.

## Contradictions observed

- **Housing deficit/shortage, 2010-2023.** UN-Habitat's Housing Knowledge Platform says the global housing shortage rose from about 201 million units in 2010 to 269 million in 2023. The World Cities Report 2026 says global housing deficits rose from 251 million units in 2010 to 288 million in 2023. Same concept, same period, different levels. I did not find which estimate is underlying.
- **Five deprivations versus four.** The SDG 11.1.1 metadata counts a household as slum-dwelling if it lacks any one of five deprivations, including security of tenure. The operational UN-Habitat dataset applies only four and explicitly excludes tenure. The published "slum" series is therefore narrower than the indicator it is said to monitor.
- **30% of income versus 40% of disposable income.** UN-Habitat's inadequate-housing measure uses net monthly housing expenditure above 30% of total monthly income; Eurostat and OECD overburden uses more than 40% of disposable income. Different thresholds and different income concepts; they are not comparable and should not be plotted on one axis.

## Verification status

All eight sources were loaded: the UN-Habitat dataset page and its two spreadsheet records, the SDG 11.1.1 metadata PDF, the Housing Knowledge Platform, the OECD AHD landing page, the Eurostat housing overview, the Census AHS page, the HUD CHAS landing page, and the WCR2026 publication page. The CHAS page returned only a JavaScript shell, so the product title and scope are confirmed but no table file or licence block was inspected. The World Bank WDI page and API were not usable for this unit (the origin returned HTTP 403 and the API query returned an "Invalid value" error), so WDI is deliberately not a source here; the UN-Habitat dataset is the primary path. No bulk file was downloaded and no API was exercised, so file-level licences, exact update lags and margin-of-error conventions are at publisher-description level.

## What I would check next

Query the Eurostat SDMX API for the housing cost overburden and dwelling-stock series to confirm frequency, reference year and the 40% threshold definition. Reconcile the 201/269 million platform figures with the 251/288 million report figures in the WCR2026 statistical annex, and check whether the difference is a definitional change (deficit versus shortage) or two vintages of the same model. Inspect a CHAS table file for its ACS vintage, licence and margin-of-error conventions. Finally, test whether the UN-Habitat Urban Indicators Database has a machine-readable API rather than only spreadsheet downloads, since that determines whether the four-deprivation series can be joined to tenure data at all.