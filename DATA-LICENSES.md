# Licenses and data terms

This project is a research artifact that links to and embeds data from many producers. The registry records each source's terms; it does not grant, waive or transfer them.

## Code

The code in this repository (HTML, CSS, JavaScript, Python build/validation scripts, documentation) is released under the MIT License. See `LICENSE`.

## Vendored software and assets

- **three.js** — MIT License. Vendored in `vendor/three.module.js`. Copyright three.js authors.
- **Earth texture** — `vendor/earth.jpg` is a public-domain Blue Marble-style equirectangular image (NASA Visible Earth / Blue Marble derivation, via the webgl-earth sample collection). NASA material is generally not copyrighted; check the originating source for the specific product. The previous texture is kept as `vendor/earth_atmos_backup.jpg` for reference.
- **Country boundaries** — `data/ne110.countries.json` is derived from Natural Earth 1:110m Admin 0, which is public domain.
- **Fonts** — system fonts only; no webfont is embedded.
- **H3 / h3-js 4.4.0** — Apache-2.0. Vendored browser ES module in vendor/h3-js.mjs; license and notice in vendor/h3-LICENSE and vendor/h3-NOTICE.
- **Strategy reference places** — Natural Earth v5.1.2 populated places, airports and ports, public domain; source pins and terms in the generated catalog and docs/strategy-world.md.
- **ETOPO1 relief** — NOAA NGDC/NCEI, ice-sheet-surface grid via CoastWatch ERDDAP; free reuse and redistribution, not intended for legal use (source terms linked in strategy-terrain.json). Subsampled at every 15th grid node; no averaging.
- **Matthews natural vegetation and cultivation** — NASA GISS, original 1983 publication, dataset DOI 10.5065/6RCB-YJ96; NCAR GDEX lists CC BY 4.0. Packed source values with separate ocean/mask and undefined codes; not modern land cover.

## Measurement data

- **World Bank World Development Indicators** — used via the World Bank API. The World Bank's terms of use apply; many WDI series are available under open licenses (often CC BY 4.0), but the specific terms and any attribution requirements should be checked for the exact series and extract. This repository does not claim a license for the underlying data.
- **Our World in Data / Global Carbon Project** — CO₂ per capita is fetched from the Our World in Data grapher CSV, which is sourced from the Global Carbon Project. Our World in Data's terms and the Global Carbon Project's licensing apply; check the specific dataset before redistribution.

## Registry sources

Each entry in `data/sources.json` records the license/terms as known (`"unknown"` where not known) and the access conditions. The registry is a bibliography and structured description; it is not a redistribution of the underlying data. If you reuse an entry, follow the source's own terms and attribution requirements. Do not assume that a public URL or an open API implies freedom to redistribute, scrape at scale, or reuse for commercial purposes.

## Opinions and judgments

Quality grades, confidence flags, family/domain assignments, era assignments and the `what_it_misses` notes are the research team's judgments, documented in `docs/quality-rubric.md` and the unit notes. They are not official statistics and not publisher endorsements.

## A note on "open"

"Open" in this project means publicly accessible with a described method and, where known, a license. It does not automatically mean free of restrictions, free of charge, or free to redistribute. The openness scale in `docs/theory.md` distinguishes these cases; the registry's `access`, `license`, `cost` and `auth_required` fields carry the specifics.
- **Natural resource rents** — World Bank WDI / Changing Wealth of Nations staff estimates, six pinned indicators, release 2026-11-11, public data license link https://datacatalog.worldbank.org/public-licenses#cc-by. Resource estimates as percent of GDP, not physical reserves or production. See docs/resource-economy.md.

- **Mineral Commodity Summaries 2026** — USGS National Minerals Information Center, DOI 10.5066/P1WKQ63T, CC0-1.0; source-native world production, reserves and capacity tables. See docs/mineral-economy.md.

- **Historical geology** — USGS OFR 2005-1294 Major mineral deposits of the world; source metadata currentness 2009, no access/use constraints stated. Attribution and bibliography retained; mirror ZIP checksum pinned. See docs/geology-world.md.

- **Sector final energy** — Eurostat complete energy balances (nrg_bal_c), DOI 10.2908/NRG_BAL_C, source release 2026-08-27, fixed EU27 selection and publisher aggregate. Two pinned JSON-stat responses; adaptation and attribution, source reuse terms https://ec.europa.eu/eurostat/help/copyright-notice. See docs/sector-energy.md.

- **Energy carriers and supply balances** — Eurostat nrg_bal_c, DOI 10.2908/NRG_BAL_C, source release 2026-08-27, fixed EU27 selection and publisher aggregate. See docs/carrier-energy.md and source reuse terms.

- **Economy-wide material flows** — Eurostat env_ac_mfa, 2026-07-02 release, fixed EU27 and published aggregate; source reuse terms and attribution retained. See docs/material-metabolism.md.

- **Industrial products** — Eurostat PRODCOM DS-059358 and DS-059359, release 2026-10-20, EU27 and published aggregate, selected 2023–2024 codes. Source attribution and reuse terms retained. Illustrative reference coefficients from JRC BREF 2013 (table 1.15, CEMBUREAU 1997) and IEA Cement 2023 (global 2022). See docs/industry-metabolism.md.

- **Physical Earth renderer** — CesiumJS 1.148.1 Apache-2.0 and third-party notices in vendor/cesium/LICENSE.md. Optional Re:Earth Terrain / Mapterhorn (CC BY 4.0), EGM2008 (public domain); NASA GIBS Blue Marble reference imagery; USGS earthquake public observation feed. External layers opt-in, no redistribution of fetched tiles or event snapshots. See docs/physical-earth.md.

- **Surface water and land cover** — Natural Earth v5.1.2 reference rivers/lake boundaries (public domain); ESA WorldCover 2021 v200 (CC BY 4.0), external WMS opt-in, full source attribution. See docs/water-and-land.md.

- **Freshwater statistics** — FAO AQUASTAT via World Bank WDI, six pinned indicator responses, release 2026-11-11; CC BY 4.0 subject to source-specific terms. See docs/freshwater-metabolism.md.

- **Agricultural land and cereal production** — FAO via World Bank WDI, six pinned indicator responses, release 2026-11-11, CC BY 4.0 subject to source-specific terms. See docs/food-metabolism.md.

- **FAOSTAT food balances** — FAO, Food Balances (2010–), release 2026-11-23, original public archive pinned. CC BY 4.0 plus FAO Statistical Database Terms of Use; source attribution and adaptation disclosure retained. See docs/food-balance.md.

- **Detailed Earth** — MapLibre GL JS 5.24.0 (BSD-3-Clause and bundled notices), VersaTiles satellite source mosaic and OSM vector tiles (ODbL attribution), external service opt-in. See docs/detailed-earth.md and https://versatiles.org/sources/.
