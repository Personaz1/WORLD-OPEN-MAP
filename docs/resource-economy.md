# Resource economy and electricity mix

Implemented native World Command Resources mode with 15 selectable country-level map layers in the flat map and 3D globe. Six WDI natural resource rent metrics (total, oil, natural gas, coal, minerals, forest), and nine existing Ember electricity generation metrics (coal, gas, other fossil, nuclear, hydro, wind, solar, bioenergy, other renewables).

## Sources and admission
WDI source 2 release date reported by API 2026-11-11. Six complete API responses, 14,896 rows each (266 publisher areas × 56 annual slots, 1970–2025), 67,538 numeric values. No numeric values after 2021. All source observation flags blank. The builder scripts/build_resource_rents.py validates each raw SHA-256, full row coverage, exact keys, and the existing classified WDI trade roster SHA-256. It uses exact publisher two-character IDs, verifies nonblank ISO3 matches, and allows blank ISO3 only for already-classified aggregate rows. The compact archive retains nulls and source metadata. Browser validates its pinned SHA-256 and schema. WDI public data license: https://datacatalog.worldbank.org/public-licenses#cc-by; each indicator has its own metadata URL. Source values are staff estimates based on Changing Wealth of Nations; not physical production, reserves, stock, price or government revenue.

Ember fuel data reuses existing admitted ember-yearly.json with its original release metadata and same calendar-year matching. No new download or merge of incompatible revisions. Source: https://ember-energy.org/data/yearly-electricity-data/, CC BY 4.0. Generation TWh is not capacity GW. Missing values never imputed.

## Interaction
Select Resources on the command bar. Choose a resource/fuel map in Primary view, change world year, inspect selected territory and source, or select a territory from the top 12 among eligible map features. Ranked values are not a world total; aggregates and research-held codes (FRA, NOR, XKX) are excluded. Both maps use a fixed color scale per indicator, distinguish zero from missing/held; selection is highlighted. Strategy H3 and infrastructure remain separate geographic context, not a spatial allocation of national totals. Scenario map continues to take precedence.

## Limits
No mine coordinates, physical mineral output or reserves, facility-specific power generation, or production chains are implied by this layer. USGS MCS 2026 release (DOI 10.5066/P1WKQ63T, CC0) is a candidate for next physical commodity ingestion; heterogeneous units and source qualifiers must be preserved. No new inference requests or fees.
