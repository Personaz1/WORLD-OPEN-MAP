# boundaries — administrative boundaries, gazetteers and codes

**Unit:** boundaries · **Family:** Planet · **Era:** 1 · **Domain:** boundaries
**Batch:** b1 · **Sources recorded:** 8 · **Status:** complete (minimum 6)

## What the unit needs

Open vector and tabular material for administrative boundaries, place names and country codes: how many levels exist, how often they are revised, what they are licensed for, and where the political and definitional disputes sit. The contract asks for a supply map, not measurements: no geometry was downloaded and no area, population or unit count was computed.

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

## What the field actually contains

Three different things are often mixed together as "boundary data", and they should not be treated as substitutes:

1. **Compilations of polygons.** GADM, geoBoundaries, Natural Earth and OCHA COD all deliver administrative geometry, but at different scales, resolutions and levels. GADM goes to level 4; geoBoundaries advertises ADM0–5 where available; Natural Earth is deliberately generalised for small-scale mapping; OCHA COD is a humanitarian operational set, with a global composite covering 115 countries/territories.
2. **Coding and aggregation standards.** UN M49 supplies M49 and ISO alpha-3 codes plus regional groupings, but no geometry. It is the right anchor for joining datasets and the wrong source for drawing a border.
3. **Gazetteers and knowledge graphs.** GeoNames is a point-name gazetteer with administrative attributes; the OCHA p-code list is a flat code/name/parent table; Wikidata is a collaborative graph of entities and identifiers. All three are useful for names and joins, none is a boundary register.

The licence landscape is the practical constraint. GADM is free for academic and other non-commercial use, with redistribution and commercial use requiring prior permission — a materially different condition from geoBoundaries' CC BY 4.0/ODbL, Natural Earth's public domain, or the HDX datasets' per-dataset terms. Any downstream product that might be commercial must be built on the latter or on a licensed source, not on GADM by default.

## Where they diverge, and what that means

- **Country counts are not stable.** Natural Earth states that its point-of-view variants produce between 246 and 258 countries depending on whose de jure view is used, while its default is de facto. GADM and geoBoundaries have their own inclusion rules. A "country count" is therefore a property of the dataset and its disputed-area convention, not of the world.
- **Disputed and unresolved areas** are handled by explicit conventions in some products and silently in others. geoBoundaries documents a consistent treatment in its global composites; Natural Earth offers point-of-view variants; GADM and OCHA inherit their source position. Comparing them without recording the convention produces apparent border changes that are definitional, not factual.
- **Administrative levels are not comparable.** OCHA's global composite includes health areas as ADM4 in some country datasets while explicitly stating that health areas are a reference layer used by health and nutrition clusters and are not official administrative units. A join that treats ADM4 as a legal unit will import that error.
- **Cadence is not freshness.** GADM 4.1 is the current release with version 5 planned for January 2027, so it is wide but potentially dated; Natural Earth updates on its own cartographic cycle; geoBoundaries and OCHA update as sources arrive. "Annual" is a safe assumption for none of them without checking the release page.
- **Completeness is biased by attention.** GeoNames and Wikidata are community/commercial or volunteer products; coverage and attribute quality track who is editing. Absence of a place or item is weak evidence of absence.

## Gaps recorded in `sources.json`

1. `no_open_access` — no single open, authoritative, continuously updated global register of legal boundaries; official state gazetteers and many commercial products are restricted.
2. `geographic_hole` — fine subnational levels are sparse (ADM3–5 only where available; OCHA's global composite covers 115 countries/territories).
3. `definitional_drift` — disputed territories, de jure/de facto status, and formal versus service/health units differ across datasets.
4. `not_fresh` — GADM 4.1 with v5 planned for 2027; Natural Earth on a cartographic cycle.
5. `systematic_bias` — community/name-based completeness correlates with contributor attention.

## Verification log

All eight landing pages were loaded during this batch. What each confirmed:

- **GADM** (`gadm.org/data.html`): current version 4.1; "delimits 400,276 administrative areas"; version 5 planned for January 2027; data freely available for academic and other non-commercial use, with redistribution and commercial use requiring prior permission.
- **geoBoundaries** (`geoboundaries.org` and `/api`): ADM0–5 where available, global composites, per-boundary source/licence/reference-year metadata, CC BY 4.0/ODbL for gbOpen, unauthenticated API with a documented endpoint pattern and example response fields (including `boundaryYearRepresented`, `boundarySource`, `boundaryLicense`, `boundaryISO`).
- **Natural Earth** (`naturalearthdata.com/downloads/10m-cultural-vectors/`): 1:10m cultural vectors; admin-0, admin-1 and populated places; de facto default with optional de jure point-of-view variants; 246–258 country counts depending on POV; ~100 disputed/breakaway features.
- **UN M49** (`unstats.un.org/unsd/methodology/m49`): the M49 three-digit codes, ISO alpha-3 codes, and the regional/subregional hierarchy, with the standard's disclaimer on legal status and boundary delimitation.
- **GeoNames** (`geonames.org`): free, CC BY 4.0, updated daily; complete worldwide and per-country downloads; JSON/XML web services free with an account; premium tier.
- **OCHA COD** (`data.humdata.org/cod`): CODs are authoritative reference datasets for humanitarian response; global ADM1–4 composite covers 115 countries/territories in edge-matched and original variants; global p-code list links to country and historic boundaries; health areas are described as a reference layer, not official administrative units; country examples carry reference dates into late 2026.
- **Global P-code List** (`data.humdata.org/dataset/global-pcodes`): CSVs with three-digit ISO code, admin level, p-code, name, parent p-code and date; HXL-tagged variants; p-code length reference; HDX site content under CC BY 4.0.
- **Wikidata** (`Wikidata:Database_download`): JSON/RDF dumps and truthy dumps, weekly creation, stable interfaces and dump formats. I verified the download/dump page, not a specific administrative entity, which is why confidence is medium rather than high.

Not done: no geometry or CSV was downloaded, no API endpoint was called, and no licence text was read from a country-specific COD dataset beyond the portal pages. The "varies by dataset" licence fields are therefore honest qualifiers, not claims that every COD file is identical.

## What I would check next

Test the geoBoundaries API for one country at ADM1 and confirm that the returned `boundaryYearRepresented` and `boundaryLicense` match the portal metadata; then run a three-way GADM / geoBoundaries / OCHA COD-AB comparison at ADM1–ADM2 for a sample of countries, recording unit counts, border shifts and disputed-area treatment. Separately, confirm whether GADM's non-commercial terms have any exception for academic redistribution through a data platform, and check whether a GADM 5.0 or newer geoBoundaries release has appeared since this batch.