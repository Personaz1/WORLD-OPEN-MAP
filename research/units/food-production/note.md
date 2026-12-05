# food-production — research note

**Unit:** food-production (family Life, domain food_production, era 2)
**Scope:** crop and livestock production, yields, harvested area, land use, capture fisheries and aquaculture.
**Result:** 10 sources, all URLs opened and checked on the day of research. Four grade A, six grade B.

## Source map

| ID | Source | Producer | What it gives | Access | Grade |
|---|---|---|---|---|---|
| 001 | FAOSTAT | FAO Statistics Division | Crop/livestock production, harvested area, yield, land use, 1961–; 245+ countries | portal, bulk, API | A |
| 002 | FAOSTAT API (OpenAPI 1.0.0) | FAO Statistics Division | Programmatic queries to the same domains; login/token and bulk endpoints | api | B |
| 003 | USDA FAS PS&D Online | USDA Foreign Agricultural Service | Production, supply, distribution balances, US + key countries, market-year, monthly | portal, API, bulk | B |
| 004 | NASS Quick Stats | USDA National Agricultural Statistics Service | US crop/livestock production, acreage, yields, inventories; national/state/county | portal, bulk, API | A |
| 005 | WCA 2030 | FAO Statistics Division | Decennial agricultural census concepts, definitions and country documentation | portal, report | B |
| 006 | SPAM / MapSPAM | IFPRI | Model-allocated gridded crop area, yield and production, 46 crops, 2020, ~10 km | bulk | B |
| 007 | Sea Around Us | UBC Institute for the Oceans and Fisheries | Reconstructed marine catch by EEZ/flag/sector, from 1950 | portal, bulk | B |
| 008 | OECD-FAO Agricultural Outlook | OECD + FAO | Ten-year projections for commodities and fish, national/regional/global | report | B |
| 009 | SOFIA 2026 | FAO | Biennial fisheries/aquaculture production, stocks, employment, trade, outlook | report | A |
| 010 | FRA 2025 | FAO | Forest area and change, 1990–2025, 194 countries; database and API | report, database, API | A |

## What the coverage shows

- **FAOSTAT is the backbone** for harmonised annual country data on production, area and yield. Its own landing page separates the production, land-use, trade, food-balance and fisheries domains, and the API exposes the same data programmatically. The API row is a delivery path, not a second measurement; it inherits every definitional caveat.
- **Two national statistical services** cover cases where definitions and denominators matter: USDA FAS PS&D (market-year supply/distribution balances, monthly, with an interagency review chain) and NASS Quick Stats (US surveys and census, with daily bulk files). They are not interchangeable with FAOSTAT on year basis or yield denominator.
- **WCA 2030** is the framework for census-level structural data — holdings, tenure, land use, labour, irrigation — rather than a production series. It is the place to look when the aggregate production number hides smallholder and subsistence activity.
- **SPAM** is the only gridded crop production/yield source in this set, but it is a model allocation constrained by national totals and is single-vintage (2020). It should be used for spatial patterns, not as independent yield measurements.
- **Sea Around Us** is a reconstruction, not a landing report. It exists precisely to estimate unreported and artisanal catch, so it will disagree with official landings by design.
- **SOFIA 2026** is the best single biennial reference for fisheries/aquaculture status, stocks, employment and trade; **FRA 2025** covers forest land, not agricultural land; the **Outlook** is a forecast, not an observation.

## Known gaps and biases

1. **Subnational crop-specific yield:** no open source covers all countries. SPAM is the only gridded option, and it is modelled and one year old relative to the 2026 release.
2. **Smallholders and subsistence:** national production estimates embed these activities; they are not separately observable in FAOSTAT or PS&D. Censuses and surveys (WCA, NASS) are the partial corrective.
3. **Year basis and yield denominators:** PS&D uses market years; FAOSTAT and NASS use calendar years. NASS yield may be per harvested or per sown acre. Comparisons need a single crop-country-year.
4. **Aquaculture harmonisation:** no open global source clearly matches capture-fisheries revision and reporting policy; FAOSTAT and SOFIA mix reported and estimated national submissions.
5. **Forest vs agricultural land:** FRA 2025 is in scope only for the land-use dimension; it does not measure cropland or livestock.

## Contradictions and definitional cautions

- PS&D market years versus FAOSTAT/NASS calendar years: do not sum or difference across bases without conversion. Differences may be timing and coverage, not error.
- FAOSTAT "production" is output; "supply" and "utilisation" include stocks, imports and beginning inventory. A supply series is not a production series.
- Sea Around Us and official landings are different products by construction; the reconstruction adjusts for underreporting and should not be treated as a corrected version of one dataset.

## Verification and limits

All ten rows are `verified: true` because each URL was loaded and its title/content matched the description. Two caveats on that claim: the FAOSTAT API row is the OpenAPI specification only — no query was executed, so parameter names, response shapes and rate limits are unconfirmed; and the Outlook landing page listed the 2025–2034 edition as latest, which is the edition recorded here.

No paywalls, logins or scrapes were used. Licenses are recorded as `unknown` where the page did not state a dataset-level license; this is deliberate rather than a claim that no license exists.

**What I would check next:** run one authenticated FAOSTAT API query and record field names, response shape and rate limits; then compare a single crop-country-year across FAOSTAT, PS&D and NASS to quantify market-year versus calendar-year and revision differences.