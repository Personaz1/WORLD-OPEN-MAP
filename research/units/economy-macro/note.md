# economy-macro — GDP, growth, inflation, money, exchange rates, national accounts

**Unit:** economy-macro · **Family:** Economic · **Domain:** economy_macro · **Era:** 3 · **Sources:** 10 (all loaded and confirmed) · **Status:** complete

## What this unit covers

The supply side of macro-economic measurement: how GDP and growth are harmonised and forecast, how inflation is measured across producers, how monetary aggregates and exchange rates are compiled, and how national accounts are assembled at the international level. The unit deliberately mixes primary producers (World Bank, IMF, UN, BIS, ECB, OECD, Federal Reserve) with two delivery layers (FRED and the Penn World Table) so that the distinction between origin and access is explicit. PPP conversion is covered through the ICP and PWT; market-rate and price-adjusted conversion is covered through UNSAMA.

## Sources

| ID | Source | Publisher | Type | Coverage | Grade |
|---|---|---|---|---|---|
| economy-macro-001 | World Development Indicators (WDI) | World Bank | Portal (API, bulk) | 200+ economies, 1960–2025, annual | B |
| economy-macro-002 | World Economic Outlook Database | IMF Research Department | API (portal, bulk, vintages) | ~190 countries and aggregates, 1980–, annual, two editions a year | B |
| economy-macro-003 | National Accounts Main Aggregates (AMA) | UN Statistics Division | Portal (bulk, metadata) | 200+ countries/areas, 1970–, annual, updated each December | A |
| economy-macro-004 | BIS Data Portal | Bank for International Settlements | Portal (SDMX API, bulk) | Reporting central banks and global aggregates; mixed daily-to-annual frequency | A |
| economy-macro-005 | ECB Data Portal | European Central Bank | Portal (SDMX API, bulk) | Euro area and member states; monthly, quarterly, annual | A |
| economy-macro-006 | OECD Data Explorer | OECD | Portal (API, bulk, SDMX) | OECD members and partners; mixed monthly-to-annual | A |
| economy-macro-007 | FRED | Federal Reserve Bank of St. Louis | Portal (API, bulk, ALFRED vintages) | Global catalogue, US- and advanced-economy-heavy; mixed frequency | B |
| economy-macro-008 | Money Stock Measures (H.6) | Board of Governors of the Federal Reserve System | Report (data download, XML) | United States, monthly | A |
| economy-macro-009 | International Comparison Program (ICP) | World Bank, with UNSC and national agencies | Portal (Databank bulk, cycle reports) | Participating economies; benchmark cycles, irregular | B |
| economy-macro-010 | Penn World Table 11.0 | Groningen Growth and Development Centre, University of Groningen | Bulk (Dataverse DOI) | 185 countries, 1950–2023, annual | B |

All ten URLs were opened in this session and confirmed to be the source described. Licence is recorded only where the page states it: WDI is CC BY 4.0 and PWT 11.0 is CC BY 4.0. For IMF, UN, ECB, OECD, BIS, FRED and ICP the licence field is `unknown` or a terms pointer, not a guessed licence.

## What is strong

- **UNSAMA (003)** is the intergovernmental anchor: a documented questionnaire-based collection, an explicit December update, and per-country metadata that distinguishes reported from estimated values. Its methodology page also explains the exchange-rate conversions, which is exactly the part most users skip.
- **ICP (009)** is the only source here that defines the PPP construct rather than assuming it. It is explicit that PPPs are benchmark estimates and that later years are extrapolations, which is the honest framing for cross-country living-standard comparisons.
- **PWT (010)** is the cleanest long-run relative-measure panel: a fixed 1950–2023 window, a stated CC BY 4.0 licence, and a user guide that distinguishes expenditure-side, output-side and chained measures.
- **ECB (005)** and **H.6 (008)** are the strongest money-side rows: single-clear remit, documented release calendars, and primary production rather than aggregation.
- **BIS (004)** is the best exchange-rate and credit row because it is built from central bank submissions and publishes its effective-rate basket methodology.

## Where it breaks

1. **Subnational blindness.** Every source is national or global. There is no harmonised open subnational GDP or inflation dataset here; some statistical offices publish regional accounts, but definitions and coverage differ and none covers all countries.
2. **Three different "GDP in dollars".** UNSAMA uses market, UN operational or price-adjusted exchange rates; ICP and PWT use PPPs; WDI and WEO mix both depending on the series. These are not interchangeable, and the differences are methodological, not errors.
3. **Estimates mixed with observations.** UNSAMA, WDI and WEO all substitute estimates for missing official values, and WEO additionally projects. A row that looks like data may be a modelled or forecast value; the metadata or vintage is what tells you which.
4. **Frequency and vintage mismatch.** The BIS portal mixes daily exchange rates with quarterly credit; FRED mixes daily, monthly and annual series and carries edited values; WEO history is vintage-dependent. Time-series work needs a documented cutoff.
5. **Remit boundaries.** ECB is euro-area only; H.6 is US-only; BIS covers reporting central banks. None is a global macro dataset, and each is strong only inside its remit.
6. **Licence uncertainty.** Several portals state terms in prose rather than a machine-readable licence. That is a real constraint for redistribution, not just a paperwork issue.

## Contradictions recorded

- UNSAMA dollar conversion versus ICP/PWT PPP conversion: the same country's GDP in dollars can differ substantially depending on the conversion. These are different quantities.
- WEO historical figures versus later national-accounts releases: staff estimates and forecasts can diverge from final official data, so vintage must be stated.
- PWT's chained PPP GDP versus ICP's benchmark PPPs: different constructions, not the same series.

## Verification log

All ten URLs loaded and were confirmed: WDI indicator page (CC BY 4.0 stated), IMF WEO dataset page (October 2026 edition, API and bulk downloads, 1980–), UNSAMA landing page (1970+, 200+ countries, December update, conversion methodology), BIS portal (exchange rates, credit, liquidity, SDMX API, bulk downloads), ECB portal (HICP, M3, reference rates, national accounts, debt), OECD Data Explorer (national accounts, prices, external sector topics), FRED (series catalogue, API, ALFRED), Federal Reserve H.6 (monthly fourth-Tuesday release, data download and XML), ICP page (ICP 2021 cycle released May 2024, Databank access), and PWT 11.0 (185 countries, 1950–2023, CC BY 4.0, Dataverse DOI).

Not used: a separate IMF International Financial Statistics row. The dataset page could not be fetched during the session (an internal service error, not a 404), so monetary coverage rests on the ECB, BIS, H.6 and FRED rows instead. No source was marked `verified: false`.

## Files

- `sources.json` — 10 source rows, 5 structured gaps, 3 recorded contradictions, validation passed locally (all required fields, enums, IDs and era 3).