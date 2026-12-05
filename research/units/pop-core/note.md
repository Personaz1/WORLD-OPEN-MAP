# pop-core — population totals, age/sex, fertility, mortality, projections

**Unit:** pop-core · **Family:** People · **Domain:** population · **Era:** 1 · **Sources:** 8 (all loaded and confirmed) · **Status:** complete

## What this unit covers

Global and national population levels and structure, the vital-statistics and census record behind them, child mortality, detailed mortality and life expectancy, and the main harmonised series that feed maps and dashboards. Fertility is covered through the UN series and Eurostat/WDI indicators; cause-specific mortality is deliberately left to `health-mortality` and is included here only where the producer is the demographic source (IGME, HMD, WHO GHO).

## Sources

| ID | Source | Publisher | Type | Coverage | Grade |
|---|---|---|---|---|---|
| pop-core-001 | World Population Prospects 2024 | UN DESA, Population Division | Portal (bulk CSV, API) | 237 countries/areas, 1950–2100, annual, single-year age | A |
| pop-core-002 | UN Population Division Data Portal | UN DESA, Population Division | API / portal | Subset of WPP indicators, same revision | A |
| pop-core-003 | Demographic Yearbook / Population and Vital Statistics Report | UN Statistics Division | Portal | 230+ countries/areas, annual since 1948 | A |
| pop-core-004 | UN IGME child mortality estimates | UNICEF, WHO, UN DESA, World Bank | Portal | Country estimates, 1990–, published with 2025 report (July 2026) | A |
| pop-core-005 | Human Mortality Database | Berkeley / Max Planck consortium | Portal | Countries with long complete registration, period and cohort mortality | B |
| pop-core-006 | World Development Indicators | World Bank | Portal (API, bulk) | Countries and aggregates, 1960–, annual | B |
| pop-core-007 | Eurostat Database (demographics) | Eurostat / European Commission | Portal (bulk, SDMX) | EU-27 and neighbours, annual | B |
| pop-core-008 | WHO Global Health Observatory / Mortality Database | WHO | Portal (OData API) | 194 Member States, periodic model updates | B |

Access is open and free throughout; no login or payment was required for any row. Licence text is recorded only where it is well established (WPP terms, World Bank Open Data CC BY 4.0); it is `unknown` for the rest rather than guessed.

## What is strong

- **Totals and projections (001)** is the anchor: a single documented methodology, a full revision cycle, and an explicit distinction between estimates and probabilistic projections. It is the only source here that projects to 2100 with uncertainty.
- **Vital statistics (003)** is the *record* rather than an estimate. Its value is traceability to national reports and the two-weekly Population and Vital Statistics Report, not its timeliness.
- **Child mortality (004)** is an intergovernmental standard series with a published estimation model; it is the right cross-country comparator for under-five and neonatal trends.
- **Mortality detail (005)** is where the method is transparent and the precision is high, but only where registration is complete.

## Where it breaks

1. **Subnational blindness.** Every source in this unit is national or global. No open source here gives age/sex population for all countries below national level; that is the separate gridded/subnational work, with different modelling assumptions and licensing.
2. **Model vs observation.** In countries with incomplete registration, WPP, IGME and WHO GHE replace observed events with model output. Divergence between them is usually methodological, not evidence that one is "right".
3. **Definitional drift.** De facto vs de jure population, census-date vs mid-year reference, period vs cohort fertility, and registered vs estimated deaths all move between sources. Treat a WPP value and a national census count for the same year as different quantities until the definitions are checked.
4. **Coverage bias in the precision sources.** HMD covers countries with long, complete registration histories; its quality is highest exactly where the demographic data are weakest everywhere else. WDI and Eurostat inherit national definitions and impute missing values.
5. **Freshness vs depth.** The detailed series (005, 007) update irregularly and lag; WPP updates on a two-year revision cycle. There is no single source that is simultaneously current, global and subnational.

## Contradictions recorded

- WPP vs national census: de facto/de jure and reference-date differences; WPP interpolates between censuses, so a census count and the WPP value for the same year are not the same measurement.
- IGME/WHO GHE vs national survey or registry figures: modelled estimates need not match a point estimate; the gap is method and input coverage.

## Verification log

All eight URLs were opened and confirmed to be the source described. Two candidate sources were **not** used: the UN World Fertility Data page returned HTTP 403 to an automated fetch, and the US Census Bureau International Database page failed in the browser session. They are therefore absent rather than marked unverified. The Data Portal API documentation page timed out during extraction, so pop-core-002 is verified as a portal, not as a tested API.

## What I would check next

Exercise the Data Portal API on a small query (endpoints, required parameters, rate limits, terms of use), then confirm the Eurostat `demo_*` dataset codes and latest release before citing a specific series. A worthwhile addition is a fertility-specific primary producer (UN World Fertility Data, if reachable directly) so fertility is not inferred only from WPP harmonised tables.

## Files

- `sources.json` — 8 source rows, 3 structured gaps, 2 recorded contradictions.