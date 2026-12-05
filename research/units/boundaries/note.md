# boundaries — administrative boundaries, gazetteers and codes

**Unit:** boundaries · **Family:** Planet · **Era:** 1 · **Domain:** boundaries
**Batch:** b1 · **Sources recorded:** 11 · **Status:** complete (minimum 6)

## What the unit needs

Open vector and tabular material for administrative boundaries, maritime boundaries, disputed areas, place names and country codes: how many levels exist, how often they are revised, what they are licensed for, and where the political and definitional disputes sit. The contract asks for a supply map, not measurements: no geometry was downloaded and no area, population or unit count was computed.

## Sources at a glance

| ID | Source | Spatial coverage | Cadence | Licence | Grade | Verified |
|----|--------|-----------------|---------|---------|-------|----------|
| 001 | GADM 4.1 | Global, levels 0–4 | Irregular; v5 planned Jan 2027 | Non-commercial; commercial/redistribution by permission | B | Yes |
| 002 | geoBoundaries (gbOpen) | Global, ADM0–5 where available; ADM0–2 composites | Versioned releases; nightly builds | CC BY 4.0 / ODbL, plus per-layer source licences | B | Yes |
| 003 | Natural Earth 1:10m | Global, admin-0, admin-1, populated places | Irregular, cartographic cycle | Public domain | B | Yes |
| 004 | UN M49 | Countries/areas and UN regions | Irregular | No separate licence stated | A | Yes |
| 005 | GeoNames | Global place/feature points | Daily | CC BY 4.0; free web services with account (premium tier) | C | Yes |
| 006 | OCHA COD-AB | 115 countries/territories, ADM0–4 composite | Per-country, irregular | Varies by dataset; OCHA COD terms | B | Yes |
| 007 | Global P-code List | Global code/name tables, levels 1–2 named | Irregular | CC BY 4.0 (HDX site licence) | B | Yes |
| 008 | Wikidata | Global entities, many admin divisions | Continuous; weekly dumps | CC0 1.0 | C | Yes |
| 009 | LSIB 11.4 | Global, 395 line/composite features | As needed; v11.4 24 Feb 2025 | U.S. Government work; third-party content may be copyrighted | B | Yes |
| 010 | Marine Regions EEZ v12 | World oceans, EEZ/12/24 NM/internal/archipelagic/high seas/ECS | Versioned; v12 25 Oct 2023 | CC BY 4.0 | B | Yes |
| 011 | GTAmap v1.1 | Global, 243 entities + EU NUTS; ADM0–2 (ADM3 China), 2000–2026 | Irregular; 1–34 snapshots per country; v1.1 at 29 Sep 2026 gate | CC BY 4.0 placeholder; Apache-2.0 code; upstream GADM/OSM terms | C | Yes |

## What the field actually contains

Different things are often mixed together as "boundary data", and they should not be treated as substitutes:

1. **Compilations of polygons.** GADM, geoBoundaries, Natural Earth and OCHA COD all deliver administrative geometry, but at different scales, resolutions and levels. GADM goes to level 4; geoBoundaries advertises ADM0–5 where available; Natural Earth is deliberately generalised for small-scale mapping; OCHA COD is a humanitarian operational set, with a global composite covering 115 countries/territories.
2. **Coding and aggregation standards.** UN M49 supplies M49 and ISO alpha-3 codes plus regional groupings, but no geometry. It is the right anchor for joining datasets and the wrong source for drawing a border.
3. **Gazetteers and knowledge graphs.** GeoNames is a point-name gazetteer with administrative attributes; the OCHA p-code list is a flat code/name/parent table; Wikidata is a collaborative graph of entities and identifiers. All three are useful for names and joins, none is a boundary register.
4. **Maritime boundaries and a time axis.** LSIB is a line dataset of U.S.-approved international boundary lines, other lines of international separation and special lines, with rank/status and dispute notes. Marine Regions supplies EEZ, territorial-sea and other maritime-zone polygons, built from treaties and median-line defaults. GTAmap supplies multi-year administrative snapshots plus a split/merge event library. These answer questions the terrestrial compilations do not: what the U.S. government's line position is, what the maritime zones are, and what changed in which year.

The licence landscape is the practical constraint. GADM is free for academic and other non-commercial use, with redistribution and commercial use requiring prior permission — a materially different condition from geoBoundaries' CC BY 4.0/ODbL, Natural Earth's public domain, or the HDX datasets' per-dataset terms. GTAmap's own data licence is explicitly a placeholder pending formal release, with Apache-2.0 code and upstream GADM/OSM restrictions per feature. Any downstream product that might be commercial must be built on the latter or on a licensed source, not on GADM or on GTAmap's provisional terms by default.

## Where they diverge, and what that means

- **Country counts are not stable.** Natural Earth states that its point-of-view variants produce between 246 and 258 countries depending on whose de jure view is used, while its default is de facto. GADM and geoBoundaries have their own inclusion rules. A "country count" is therefore a property of the dataset and its disputed-area convention, not of the world.
- **Disputed and unresolved areas** are handled by explicit conventions in some products and silently in others. geoBoundaries documents a consistent treatment in its global composites; Natural Earth offers point-of-view variants; GADM and OCHA inherit their source position. LSIB goes further by encoding the U.S. Government's policy on alignment, recognition and dispute status, and says it does not necessarily reflect de facto limits. GTAmap uses a single gbOpen disputed-area view, with multi-view treatment only demonstrated for the Japan–Russia Northern Territories. Comparing them without recording the convention produces apparent border changes that are definitional, not factual.
- **Land and maritime are different products.** LSIB's lines are U.S.-approved international boundary lines and special lines, not EEZ or territorial-seas polygons. Marine Regions' EEZ and 12/24 NM zones are maritime polygons and lines built from treaties and median-line defaults, and its EEZ layer includes internal and archipelagic waters, a deliberate deviation from the UNCLOS EEZ definition. A LSIB line should not be read as a maritime delimitation, and a Marine Regions polygon should not be read as a land boundary.
- **Whose line?** LSIB encodes U.S. Government policy, not de facto control or a neutral legal judgment. GTAmap's global basemap follows the Chinese national cartographic standard for the China–India border areas and Diaoyu, while its country packages preserve each country's own official representation. A "disputed" flag is therefore dataset-specific, and the same feature can carry different geometry in a global package and a national one.
- **Administrative levels are not comparable.** OCHA's global composite includes health areas as ADM4 in some country datasets while explicitly stating that health areas are a reference layer used by health and nutrition clusters and are not official administrative units. A join that treats ADM4 as a legal unit will import that error.
- **Cadence is not freshness.** GADM 4.1 is the current release with version 5 planned for January 2027, so it is wide but potentially dated; Natural Earth updates on its own cartographic cycle; geoBoundaries and OCHA update as sources arrive. LSIB is "as needed" at 11.4; Marine Regions is a versioned 2023 product; GTAmap is a 2026 release with uneven country coverage. "Annual" is a safe assumption for none of them without checking the release page.
- **Completeness is biased by attention.** GeoNames and Wikidata are community/commercial or volunteer products; coverage and attribute quality track who is editing. Absence of a place or item is weak evidence of absence.
- **Time is not a balanced panel.** GTAmap is the only multi-year source here. Ninety entities have a single snapshot, 17 are back-filled from the 2026 baseline, 27 have grade-D geometry, and country packages carry between one and 34 snapshots. An event is a documentation event, not necessarily a legal effective date, especially for OSM-derived records. A change in one year can be a mapping date, a legal approval date, or a back-fill.

## Gaps recorded in `sources.json`

1. `no_open_access` — no single open, authoritative, continuously updated global register of legal boundaries; official state gazetteers and many commercial products are restricted.
2. `geographic_hole` — fine subnational levels are sparse (ADM3–5 only where available; OCHA's global composite covers 115 countries/territories).
3. `definitional_drift` — disputed territories, de jure/de facto status, and formal versus service/health units differ across datasets; LSIB encodes U.S. policy rather than a neutral view, GTAmap uses a single disputed-area view, and Marine Regions uses median-line defaults where treaties are absent.
4. `not_fresh` — GADM 4.1 with v5 planned for 2027; Natural Earth on a cartographic cycle; LSIB 11.4 from February 2025; Marine Regions v12 from 2023; GTAmap v1.1 from September 2026.
5. `systematic_bias` — community/name-based completeness correlates with contributor attention, and GTAmap's event counts reflect documentation coverage rather than the rate of boundary change.

The three additions do not close these gaps: LSIB is U.S.-policy-specific, Marine Regions is a static versioned compilation, and GTAmap has a provisional licence and DOI, uneven temporal coverage, and a single disputed-area view. They add dimensions, not one authoritative register.

## Verification log

All eight original landing pages were loaded during the original batch; the three new pages were loaded in this pass.

- **GADM** (`gadm.org/data.html`): current version 4.1; "delimits 400,276 administrative areas"; version 5 planned for January 2027; data freely available for academic and other non-commercial use, with redistribution and commercial use requiring prior permission.
- **geoBoundaries** (`geoboundaries.org` and `/api`): ADM0–5 where available, global composites, per-boundary source/licence/reference-year metadata, CC BY 4.0/ODbL for gbOpen, unauthenticated API with a documented endpoint pattern and example response fields (including `boundaryYearRepresented`, `boundarySource`, `boundaryLicense`, `boundaryISO`).
- **Natural Earth** (`naturalearthdata.com/downloads/10m-cultural-vectors/`): 1:10m cultural vectors; admin-0, admin-1 and populated places; de facto default with optional de jure point-of-view variants; 246–258 country counts depending on POV; ~100 disputed/breakaway features.
- **UN M49** (`unstats.un.org/unsd/methodology/m49`): the M49 three-digit codes, ISO alpha-3 codes, and the regional/subregional hierarchy, with the standard's disclaimer on legal status and boundary delimitation.
- **GeoNames** (`geonames.org`): free, CC BY 4.0, updated daily; complete worldwide and per-country downloads; JSON/XML web services free with an account; premium tier.
- **OCHA COD** (`data.humdata.org/cod`): CODs are authoritative reference datasets for humanitarian response; global ADM1–4 composite covers 115 countries/territories in edge-matched and original variants; global p-code list links to country and historic boundaries; health areas are described as a reference layer, not official administrative units; country examples carry reference dates into late 2026.
- **Global P-code List** (`data.humdata.org/dataset/global-pcodes`): CSVs with three-digit ISO code, admin level, p-code, name, parent p-code and date; HXL-tagged variants; p-code length reference; HDX site content under CC BY 4.0.
- **Wikidata** (`Wikidata:Database_download`): JSON/RDF dumps and truthy dumps, weekly creation, stable interfaces and dump formats. I verified the download/dump page, not a specific administrative entity, which is why confidence is medium rather than high.

### Deepening pass (5 December 2026)

- **LSIB** (`geodata.state.gov` Geonetwork record): loaded the record for v11.4, published 24 February 2025; 395 line/composite features; 66.4 MB GeoPackage or 118 MB ZIP; metadata lists EPSG:900913, EPSG:4326 and EPSG:3857; maintenance "as needed"; attributes encode U.S. policy rank/status. The `LSIB.gpkg` endpoint returned HTTP 200 (69,734,400 bytes) and `LSIB.zip` returned HTTP 200 (124,239,650 bytes). No geometry was downloaded.
- **Marine Regions** (`/sources.php` and `/downloads.php`): loaded both pages; version 12 EEZ released 25 October 2023 (122 MB); CC BY 4.0; the dataset includes treaties, joint regimes and disputed boundaries, with median-line defaults where treaties are absent; versions 11 and earlier are archived. No geometry was downloaded.
- **GTAmap** (home, About, Docs, Download): loaded all four pages; v1.1 current at the 29 September 2026 acceptance gate (v1.0 on 26 September 2026); 244 country/territory packages, 511,244 time-series rows, 20,006 events across 177 event datasets, about 43.01 GB; 2025 anchor has 243 ADM0, 3,492 ADM1 and 55,075 ADM2 units. `events_summary.csv` returned HTTP 200 (1,677 bytes) and lists per-country event counts. The data licence is explicitly a placeholder pending formal release and a Zenodo DOI is pending; no full release was downloaded.

Not done in the original batch: no geometry or CSV was downloaded, no API endpoint was called, and no licence text was read from a country-specific COD dataset beyond the portal pages. The "varies by dataset" licence fields are therefore honest qualifiers, not claims that every COD file is identical. The deepening pass also loaded only metadata pages and data-endpoint responses; it did not download LSIB or GTAmap geometry, and it did not read GTAmap's per-feature `src_license` values.

## What I would check next

Run a three-way comparison of GADM 4.1, current geoBoundaries and the latest OCHA COD-AB for a sample of countries at ADM1 and ADM2, recording unit counts, border shifts and disputed-area treatment; then test LSIB 11.4's RANK/STATUS/NOTES for the same disputed pairs against geoBoundaries' CGAZ composites and Marine Regions' treaty/joint-regime attributes. Keep the earlier geoBoundaries API check for one country at ADM1 (`boundaryYearRepresented` and `boundaryLicense` against the portal metadata) and the question of whether GADM's non-commercial terms permit academic redistribution through a data platform. For GTAmap, resolve the placeholder data licence and pending DOI, compare its 2025 ADM0/ADM1 with a current geoBoundaries/OCHA snapshot, and check whether its event dates align with the cited legal instruments. Separately, confirm whether a newer Marine Regions version, LSIB release or GTAmap release has appeared since this batch.