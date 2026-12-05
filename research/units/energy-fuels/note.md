# energy-fuels — research note

**Unit:** `energy-fuels` · **Family:** Material · **Domain:** `energy_fuels` · **Era:** 2
**Scope:** Oil, gas, coal, nuclear and renewables production, reserves and trade, global and country, annual to monthly.

## What I covered

Nine sources, each opened and checked on its own page:

1. **EIA International Energy Statistics** — the main international portal for production, consumption, trade, prices and reserves across fossil fuels and nuclear.
2. **EIA Open Data API v2** — the machine-readable route into EIA petroleum, natural gas, coal, nuclear and international series.
3. **JODI** — monthly oil and gas production, trade, consumption and inventories from reporting countries.
4. **IAEA PRIS** — the authoritative reactor-level source for capacity, generation and operating experience since 1969.
5. **IRENA Renewable Energy Statistics 2026** — capacity through 2025 and generation through 2024 for 150-plus countries.
6. **IRENASTAT / PxWeb** — the query API and database behind IRENA's renewable energy statistics.
7. **Energy Institute Statistical Review of World Energy 2026** — the widest annual cross-fuel picture, with Excel back to 1965.
8. **OPEC Annual Statistical Bulletin 2026** — reported oil and gas reserves, output, exports and refining, with an archive back to the late 1990s.
9. **IEA World Energy Statistics** — licensed original-unit balances for 69 products and 103 flows across 156 countries and 34 regions.

Together these cover all five fuel families. Oil and gas are the best served: EIA, JODI, OPEC and the EI review overlap heavily, which is useful for cross-checking. Coal is covered by EIA and the EI review but not by the more OPEC- and IEA-specific rows. Nuclear is covered at reactor and generation level by PRIS, but not for uranium supply or the fuel cycle. Renewables are covered for power capacity and generation by IRENA and IRENASTAT, but non-power renewables and off-grid use remain thinner.

## What is shaky

- **The two API rows are documented, not exercised.** I read the EIA API documentation and the IRENASTAT PxWeb landing page, but I did not run a query. Field names, response shapes, table codes and rate limits are unconfirmed.
- **OPEC's data vintage** is inferred from the 2026 edition and its launch date rather than from a full table; I did not audit the underlying national reports.
- **Definitional drift is the main analytical risk.** Reserves differ by category and reporting scope; production and trade differ by whether they are primary, product, gross, net or reported by origin or destination; and total energy supply uses different conversion conventions (the EI review moved to Physical Energy Content in 2025). The EI review and IEA balances are syntheses, so errors in source data propagate.
- **Renewable capacity and generation have different end years** (2025 vs 2024 in the IRENA 2026 edition), and IEA's final data stop at 2024. Any 2025 cross-source comparison mixes vintages.

## Gaps worth recording

No open source provides a single harmonized cross-fuel series with reserves, trade and production at the same detail; reserve definitions are not interchangeable; off-grid and non-power renewable data are weakest in low-income and conflict-affected countries; and no source in this set covers uranium mining, fuel fabrication or fuel-cycle costs.

## What I would check next

Execute one EIA API v2 query for a known international petroleum series and one IRENASTAT PxWeb query to confirm field names, row caps and rate limits. Then compare one country's 2024 crude oil production and reserves across EIA, JODI, OPEC and IEA to quantify definitional and revision differences, and decide whether the licensed IEA product is worth its cost for this map.