# pop-migration — source inventory

Unit: `pop-migration` (family People, domain migration, era 5, min_sources 6). Produced 2026-12-05. All URLs were opened and read on 2026-12-05; `verified: true` on every row means the page loaded and contained the described content.

## Coverage

Nine sources, all primary producers or IGO statistical services, spanning stock (UN DESA, UNHCR), annual forced-displacement reports (UNHCR Global Trends, IDMC GRID), operational displacement data (IOM DTM), a biennial synthesis (IOM World Migration Report), bilateral flows (World Bank DataBank) and EU asylum administration (Eurostat). No source is a pure aggregator: each is the producing agency's own portal or publication.

| ID | Source | Type | Grade | Latest | Access |
|---|---|---|---|---|---|
| pop-migration-001 | UN DESA International Migrant Stock 2024 | portal + bulk | A | 2024 | Excel workbooks, documentation |
| pop-migration-002 | UNHCR Refugee Data Portal — Data Finder | portal | A | Jun 2026 | CSV, open API |
| pop-migration-003 | UNHCR Global Trends 2025 | report | A | 2025 (Jun 2026) | report + annex data |
| pop-migration-004 | IDMC Global Report on Internal Displacement 2026 | report | B | 2025 (May 2026) | PDF + data database |
| pop-migration-005 | IOM Displacement Tracking Matrix | portal | B | ongoing | bulk, DTM API |
| pop-migration-006 | IOM World Migration Report 2024 | report | B | 2024 | online report + factsheet |
| pop-migration-007 | World Bank Global Bilateral Migration | portal | B | ~2020 | DataBank query, bulk, API |
| pop-migration-008 | Eurostat migration and asylum database | portal | A | 2026 (varies) | bulk, SDMX API |
| pop-migration-009 | UN DESA International Migration Flows (2015 revision) | portal | B | 2015 | Excel, documentation |

## What is solid

- **Stock versus flow is clean.** 001 and 002 are stocks at a reference date; 007 and 009 are flows. Keeping them separate prevents the common error of adding arrivals to a population count.
- **UNHCR's own page states the definitional composition** of its 41.6 million refugees (35.6m under its mandate, 6m UNRWA Palestine refugees, 7.2m other people in need of international protection). This is the single most useful caveat in the set.
- **IDMC distinguishes stock from movement explicitly** (82.2m IDPs at end-2025 versus 62.2m movements during 2025, with repeated displacements counted separately), which is exactly the distinction most secondary sources blur.
- **Eurostat's legal basis is stated** (Regulation (EC) 862/2007) with different frequencies for applications (monthly), first-instance decisions (quarterly) and final decisions (annual), so its procedural counts cannot be read as a refugee stock.

## What is thin or weak

- **No global subnational layer.** Every source is national or aggregate. The contract asked for origin/destination and country level; subnational refugee and IDP data exist nationally but are not aggregated here under open access.
- **Flow data are stale.** The UN DESA flows page is the 2015 revision for 45 countries, and the World Bank matrix ends around 2020. Neither can describe 2022–2025 movements.
- **IDMC and UNHCR disagree slightly on conflict displacement** (68.6m versus 68.7m at end-2025). This is a vintage/definition difference, not a contradiction, and is recorded as such rather than reconciled.
- **Licenses are mostly "unknown."** I did not verify the licence text on the UNHCR, IDMC, IOM or UN DESA 2024 file pages. I did not invent CC-BY terms for them. Only the World Bank and EU Open Data Portal licences are stated with a hedge.
- **Operational data are not harmonised.** DTM rounds are programming-driven; IOM's own report says it provides key data for GRID but the two products are not a single series.

## Verification notes

- `api.unhcr.org/popstats/` and `.../v1/population/` both redirected to the general UNHCR site rather than API documentation, so I did **not** list an API row on the strength of a guessed endpoint. The portal page does advertise an open API and CSV downloads, but the endpoint and rate limits need a direct test.
- The Eurostat asylum dataset viewer URL (`migr_asyapp`) returned 404; the asylum database landing page loaded and lists the `migr_asy` family, so that is the URL recorded.
- The World Bank DataBank page and the Eurostat landing page returned only navigation/generic content to the extractor; the underlying database is real and is the correct entry point, but I could not confirm dataset-level metadata from the page body. Confidence for those two rows is therefore `medium`.
- The UNHCR Global Trends media PDF URL redirected to the UNHCR homepage, so the report row points to the verified `/global-trends` page instead.

## Gaps and contradictions

Four gap rows: no open subnational registry, geographic holes in IDP coverage, definitional drift (refugee/IDP/application), and stale flow data. Two contradiction strings, both about definitions rather than numbers: UNHCR's refugee headline is a mixed category, and the IDMC/UNHCR conflict-displacement figures overlap but are not identical.

## What I would check next

Test the UNHCR Refugee Data Portal API and the Eurostat SDMX endpoints for field names, rate limits and reference dates; then put UN DESA 2024 stock and UNHCR 2025 refugee/IDP totals on one definition before any arithmetic. Also confirm the licence page for the 2024 UN DESA workbooks and whether IDMC database download requires registration.