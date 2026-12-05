# pop-urban — research note

**Unit:** pop-urban | **Family:** People | **Domain:** urbanization | **Era:** 4 | **Batch:** b1 | **Date:** 2026-12-05

## What I covered

Eight verified open sources covering four layers of the urban data problem: country urban/rural population (UN DESA WUP 2025); the UN-recommended Degree of Urbanisation at grid, country and city-centre scale (JRC GHSL GHS-SMOD R2023A, GHS-COUNTRY-STATS R2024A and GHS-UCDB R2024A); city and functional urban area statistics (Eurostat Urban Audit, OECD cities/FUAs); and built-up extent (DLR/ESA WSF Tracker, CIESIN GRUMPv1).

The unit's core question is not "how many people live in cities" but "what counts as urban". These sources answer that with four different operational rules: national administrative definitions, density/contiguity thresholds on grids or settlement entities, commuting-based functional areas, and contiguous built-up footprints. The inventory therefore maps definitions as much as datasets.

## Source map

| ID | Source | Producer | Level | Cadence | Grade | Access / licence |
|---|---|---|---|---|---|---|
| pop-urban-001 | World Urbanization Prospects 2025 | UN DESA, Population Division | country | annual series, periodic revision (2018, 2025) | A | portal/CSV/API; UN open terms, attribution |
| pop-urban-002 | GHS-SMOD R2023A (DEGURBA stage I) | European Commission, JRC | grid (1 km) | 5-year epochs 1975-2030, R2023A | A | bulk/API mirrors; CC BY 4.0 |
| pop-urban-003 | GHS-COUNTRY-STATS R2024A | European Commission, JRC | country | 5-year epochs 1975-2030, R2024A | A | bulk ZIP/XLSX; EC reuse notice / CC BY 4.0 |
| pop-urban-004 | City statistics (urb) / Urban Audit | Eurostat | city (and FUA) | annual; reference 2024 | A | portal/SDMX/GISCO; licence unknown |
| pop-urban-005 | OECD Definition of Cities and Functional Urban Areas | OECD with European Commission | city (and FUA) | periodic; 2024 database vintage | B | portal/boundaries/SDMX; licence unknown |
| pop-urban-006 | World Settlement Footprint Tracker 2016-2026 | DLR Earth Observation Center with ESA/Google Earth Engine | grid (10 m) | biannual, 2016-2026 | A | bulk/STAC/WMS; CC BY 4.0 |
| pop-urban-007 | GRUMPv1 Urban Extents Grid | CIESIN, Columbia University with IFPRI, World Bank, CIAT | grid (about 1 km) | static 1995; population grids 1990/1995/2000 | B | bulk/WMS; licence unknown |
| pop-urban-008 | GHS-UCDB R2024A (Urban Centre Database 2025) | European Commission, JRC | city | irregular; R2024A, 1975-2030 | A | bulk ZIP/XLSX/CSV/GPKG; CC BY 4.0 |

## The definitional landscape

**Administrative / national.** WUP uses each country's urban definition, harmonized into a common series. Eurostat's city is an administrative core city; OECD's city is a DEGURBA urban centre mapped to local administrative units. These are the easiest to compare across years within a country, but they inherit national policy choices about where the urban boundary sits.

**Functional / commuting.** OECD FUAs and Eurostat FUAs add a commuting zone (in the OECD method, at least 15% of employed residents working in the city). They measure the labor market around a city, not its administrative footprint. This is the right unit for commuting, housing markets and regional economics; it is the wrong unit for service delivery within a municipal boundary.

**Density / contiguity.** GHS-SMOD applies DEGURBA stage I to 1 km cells: urban centre, urban cluster, or rural grid cell, with a finer level-2 split. GHS-COUNTRY-STATS aggregates those classes to GADM units. GHS-UCDB then delineates urban centre entities from the same classification and attaches thematic attributes to them. WSF Tracker and GRUMPv1 map built-up structure or extents rather than classifying cells by density. These are the best sources for physical extent and spatial analysis, but they are model products and their "urban" is a surface or a settlement entity, not a jurisdiction.

The practical consequence: a country's urban share can move substantially when the definition changes, even if the built-up surface does not. WUP and GHSL are not two measurements of the same quantity; they are two operationalizations. Any aggregation across them needs an explicit crosswalk, and the crosswalk itself is a research product.

## What the sources miss

- **Informal and low-rise settlement.** Nighttime lights saturate in bright cores and can miss low-power areas; built-up masks can miss low-rise or dense informal fabric. Gridded population is calibrated to national totals, so allocation error concentrates where data are sparse.
- **Sub-city geography.** UCDB gives city centres, not neighbourhood blocks; WUP gives country and agglomeration aggregates; Eurostat gives European cities. None of the global sources provides consistent block- or neighbourhood-level population and urban extent for every country. Administrative units, 1 km grids and city polygons stop at different resolutions; finer open data are patchy.
- **Geographic coverage.** Eurostat is Europe-only. WUP and the GHSL products are global but country/GADM/grid/city-centre level, not sub-city. Small island states and low-capacity countries often rest on estimates rather than recent census or vital registration.
- **Temporal holes.** GRUMPv1 is a static 1995/2000 vintage and WSF Evolution ends in 2015. Only WSF Tracker (to 2026) and GHSL (to 2030) provide recent coverage, and even those are model/interpolated between epochs.
- **Non-comparability of counts.** WUP lists agglomerations/core cities; UCDB counts delineated urban centres; OECD counts FUAs; Eurostat reports cities and FUAs. The inventories differ in boundaries and counts, so summing them double-counts or omits depending on the pair.

## Gaps (structured)

1. **Definitional drift (global).** WUP, DEGURBA, Eurostat/OECD FUAs and UCDB use incompatible urban rules; no common crosswalk exists.
2. **Geographic hole (global).** Countries without recent census/vital-registration coverage have modeled urban/rural splits, especially small island states.
3. **Systematic bias (global).** Built-up masks and night lights miss low-rise informal settlement and saturate in bright cores; gridded population is national-total calibrated.
4. **Not fresh (global).** GRUMPv1 and WSF Evolution are historical; only WSF Tracker and GHSL reach the present.
5. **No data at country level (country-level).** UCDB provides a global city layer, but many countries lack an additional open machine-readable city-level indicator set; Eurostat is Europe-only and WUP is country/aggregate.

## Contradictions observed

- WUP's urban share is built from nationally defined urban areas, while GHS-SMOD's DEGURBA classifies 1 km cells by population density and contiguity; the two produce very different global urban shares and must not be compared without a crosswalk.
- GHS-COUNTRY-STATS summarizes DEGURBA classes to GADM 4.1 administrative units, while GHS-UCDB characterizes urban centre entities; the same population can fall into different urban/rural categories depending on whether the unit is an administrative area or a settlement entity.

## Verification status

All eight URLs were loaded on 2026-12-05 and each was confirmed to be the source described. `verified` is `true` for all eight. I verified landing/product pages, not every downloadable file: file-level licences for Eurostat, OECD and GRUMP are marked `unknown` because the catalogue pages do not state a single licence. GHSL and UCDB are CC BY 4.0 under the European Commission reuse notice. No population, extent or density measurements were extracted or estimated; the note describes supply and definitions only.

## What I would check next

1. Test the WUP Data Portal API and its rate limits, and confirm whether the 2025 revision changed the country count or settlement list relative to 2018.
2. Pull GHS-COUNTRY-STATS R2024A and GHS-UCDB R2024A for five to ten countries and reconcile both against WUP 2025 to quantify the DEGURBA-versus-national-definition gap and the administrative-versus-settlement-entity difference.
3. Confirm Eurostat's per-dataset licence and whether the Urban Audit database has an open SDMX endpoint; check whether the GISCO boundary packages match the statistical unit codes in the database.
4. Check the GHSL/AWS and GEE distribution paths for file-level licence notices and any registration requirement.

## Blockers

None. The domain is not thin; the constraint is definitional, not availability.