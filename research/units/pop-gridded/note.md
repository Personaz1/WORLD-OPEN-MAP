# pop-gridded — source inventory

Unit: `pop-gridded` (family People, domain gridded_population, era 4, min_sources 6). Produced 2026-12-05. Every URL below was opened and read on 2026-12-05; `verified: true` on every row means the page loaded and contained the described content.

## Coverage

Eight sources, all primary producers or IGO data services, spanning global 100 m/1 km modelled mosaics (WorldPop, GHS-POP, GPWv4), country-specific bespoke releases (WOPR, GRID3), a global ambient 1 km model with agreed access (LandScan), and two legacy Africa products (AfriPop, GRUMPv1).

| ID | Source | Type | Grade | Latest | Access |
|---|---|---|---|---|---|
| pop-gridded-001 | WorldPop Global2 2015-2030 (R2025A v1) | portal + bulk | B | 2030 series; 2025 release | GeoTIFF, REST API |
| pop-gridded-002 | WorldPop Open Population Repository (WOPR) | portal + bulk | B | Ongoing; COD v4.4 (2025) | GeoTIFF, SQL, tiles |
| pop-gridded-003 | GHS-POP R2023A (1975-2030) | portal + bulk | B | 2030 projection; 2023 release | GeoTIFF |
| pop-gridded-004 | GPWv4 Population Count R11 | portal + bulk | B | 2020 | GeoTIFF, WMS |
| pop-gridded-005 | GRUMPv1 Population Density Grid | portal + bulk | C | 2000 | GeoTIFF, subsets |
| pop-gridded-006 | LandScan Global 2024 | portal + bulk | C | 2024; Aug 2025 | Portal, bulk, map |
| pop-gridded-007 | GRID3 COD Gridded Population v4.4 | portal + bulk | C | v4.4 (2025) | GeoTIFF, ArcGIS Hub |
| pop-gridded-008 | AfriPop population distribution (2010/2015) | portal + bulk | D | 2015 | GHDx downloads |

## What is solid

- **The global mosaics state their mechanics.** WorldPop, GHS-POP and GPWv4 each name the disaggregation method, the input totals, the temporal spacing and the download format. That is enough to distinguish a modelled allocation from a census count.
- **There are genuine resolution differences, not just product differences.** WorldPop offers 100 m for individual countries and 1 km globally; GHS-POP offers 100 m Mollweide and 3 arc-second WGS84; GPWv4 and GRUMPv1 are 30 arc-second; GRID3 is 3 arc-second for DRC. A user can choose the coarsest common denominator rather than assume comparability.
- **The subnational rows are explicitly subnational.** WOPR is a collection of country-specific bespoke estimates; GRID3 v4.4 is a single-country release with uncertainty and a documented PDRS data gap. These are the rows that show what 100 m subnational work actually looks like when it exists.
- **Access mechanics are mixed and worth recording.** WorldPop, GHS-POP, GPWv4, GRUMPv1 and GRID3 are openly downloadable with attribution or equivalent terms. LandScan is free but requires a data-release agreement and is documented by a third party as academic/research/teaching-only. That is a real access constraint, not a formality.
- **Legacy rows are correctly labelled.** GRUMPv1 and AfriPop are historical; the note does not let them stand in for current data.

## What is thin or weak

- **No global 100 m subnational product.** Global 100 m exists only through modelled mosaics; country-specific 100 m releases are a subset of countries. There is no open, harmonized 100 m subnational product for every country.
- **Definitions differ more than vintages.** WorldPop has UN-adjusted and census-adjusted variants; GHS-POP inherits GPWv4.11 (UN WPP 2022); GPWv4 R11 matches the 2015 WPP; LandScan is an ambient 24-hour average; GRUMPv1 is 1990-2000. Cross-product totals are not directly comparable without a definitional note.
- **The products are models, not counts.** Fine-scale placement is an allocation result. It can be wrong even when national totals are right, and uncertainty is not always a per-cell interval.
- **Legacy and stale rows are material.** GRUMPv1 ends in 2000, AfriPop in 2015 and GPWv4 R11 in 2020. They remain useful for baselines, but they cannot describe current distribution.
- **LandScan's license/access is the weakest documented link.** The OSTI record confirms the 2024 release, but the portal itself did not load cleanly in this session. The 2022 NGA announcement says free without restrictions; the University of Waterloo records a data-release agreement and academic/research/teaching-only terms. Those need reconciling before commercial use.

## Verification notes

- Loaded and read: `hub.worldpop.org/project/list` and `wopr.worldpop.org` for WorldPop; `data.jrc.ec.europa.eu` catalogue for GHS-POP R2023A; Earthdata pages for GPWv4 R11 and GRUMPv1; OSTI record 2587445 for LandScan Global 2024; the GRID3 data-hub dataset page for COD v4.4; and the IHME GHDx AfriPop series page.
- WorldPop licence was checked on the project licence file and FAQ: CC BY 4.0, attribution required, commercial use permitted. The WOPR catalogue lists population records plus buildings, social-distancing and other layers; the population rows are a subset, not the whole repository.
- The GHS-POP JRC page is the R2023A record (1975-2030, five-year epochs, 100 m Mollweide and 3 arc-second WGS84, plus 1 km/30 arc-second). The European Commission reuse notice is the applicable licence statement; it is not a CC licence label.
- GPWv4 R11 and GRUMPv1 Earthdata pages both state that the datasets are openly shared without restriction under EOSDIS guidance. The GPWv4 documentation separately states CC BY 4.0. GRUMP-specific licence text was not separately confirmed, so the row hedges rather than asserting CC BY 4.0 for GRUMP alone.
- LandScan: the OSTI record confirms LandScan Global 2024 at 30 arc-second resolution, annual release, August 2025. The LandScan portal returned a privacy/error page in this session, so the OSTI record is the verified landing point; the portal's current terms still need a direct check. The NGA 2022 release and the University of Waterloo record give the access/licence picture, and they are not identical.
- GRID3 COD v4.4: the data-hub page confirms 3 arc-second cells, all 26 provinces, PDRS data from anti-malarial campaigns, settlement extents and covariates, a Bayesian hierarchical model, uncertainty estimates, per-province plus mastergrid layers, CC BY 4.0, and neighbouring-province substitution in six provinces where PDRS was absent.
- AfriPop: the GHDx series page describes satellite-derived settlement and land-cover reallocation of 1993-2010 census data, 2010 and 2015 products, and 60 dataset records. It does not state a licence, so the row says `unknown` rather than guessing one.

## Gaps and contradictions

Five gap rows: no open harmonized 100 m subnational product; geographic holes in remote/conflict/low-census areas; definitional drift across UN-adjusted, census-adjusted, ambient and historical products; systematic bias toward settled, built-up and POI-rich areas; and stale legacy series. Two contradiction strings: cross-product definition/period differences are not one true value, and GRUMPv1 versus GPWv4 2000 grids can differ because of urban-extent and allocation methods.

## What I would check next

Test the WorldPop REST API and WOPR download endpoints for rate limits and authentication; confirm whether a newer GHS-POP release and an official WMS exist; and read LandScan's current data-release-agreement text for commercial-use limits. Then put one global product and one country-specific product on the same definitional footing before comparing them at fine scales.