# cities-built — research note

**Unit:** cities-built | **Family:** Built | **Domain:** built_environment | **Era:** 4 | **Batch:** b1 | **Date:** 2026-12-05

## What I covered

Nine open sources, one per measurable layer of the built environment: continuous built-up surface (GHS-BUILT-S R2023A, with the R2025A WUP projection to 2100), a 10 m land-cover class (ESA WorldCover 2021), a 300 m land-cover time series (ESA CCI MRLC 1992-2020), three individual-building geometry products (Google Open Buildings V3, Microsoft GlobalMLBuildingFootprints, GlobalBuildingAtlas), a footprint-level attribute table with construction epoch, height and compactness (GHS-OBAT R2024A), a 200-city urban-form study (Atlas of Urban Expansion), and the volunteer OpenStreetMap base map.

The unit's core question is not "how much built land is there" but "what is being counted". These sources use five incompatible operational rules: a continuous surface fraction, a discrete 10 m class, a coarse 300 m class, a contiguous settlement extent around a city, and an individual building polygon. The inventory therefore maps the measurement rules as much as the datasets.

## Source map

| ID | Source | Producer | Level | Cadence | Grade | Access / licence |
|---|---|---|---|---|---|---|
| cities-built-001 | GHS-BUILT-S R2023A / GHS-WUP-BUILT-S R2025A | EC, JRC | grid (100 m, 1 km; 10 m 2018) | biennial releases, 5-year epochs 1975-2030 | A | bulk/AWS/GEE; EC reuse, CC BY 4.0 |
| cities-built-002 | ESA WorldCover 2021 (V200) | ESA / Copernicus | grid (10 m) | single 2021 epoch | B | bulk COG tiles; CC BY 4.0 |
| cities-built-003 | Open Buildings V3 | Google Research | other (building polygons/points) | static, v3 May 2023 | B | bulk CSVs/GEE; CC BY 4.0 and ODbL 1.0 |
| cities-built-004 | Microsoft GlobalMLBuildingFootprints | Microsoft (Bing) | other (GeoJSONL footprints) | rolling, latest 12 Nov 2026 | B | bulk via links file/Planetary Computer; CDLA Permissive 2.0 |
| cities-built-005 | GlobalBuildingAtlas | TUM Zhu Lab | other (polygons, heights, LoD1) | one-off 2025 | B | bulk tiles/mediaTUM/Hugging Face; ODbL 4.0 and BY-NC 4.0 |
| cities-built-006 | Atlas of Urban Expansion | Lincoln Institute with UN-Habitat and NYU | city | static 2016 edition (2014 data) | B | bulk/per-city GIS; licence unknown |
| cities-built-007 | CCI MRLC Land Cover 1992-2020 | ESA CCI Land Cover / C3S | grid (300 m, 1 km change) | annual | B | bulk via CCI Open Data Portal; licence unknown |
| cities-built-008 | GHS-OBAT R2024A | EC, JRC | other (footprint attributes + grids) | one-off R2024A, 2020 vintage | B | bulk CSV/GPKG/XLSX; CC BY 4.0 |
| cities-built-009 | OSM planet / Geofabrik extracts | OpenStreetMap contributors; Geofabrik (distribution) | other (building ways) | daily | D | bulk .osm.pbf/.gpkg; ODbL 1.0 |

## The measurement rules

**Built-up surface.** GHS-BUILT-S is a continuous estimate of artificial/impervious surface per cell, produced by spatial-temporal interpolation of Landsat epochs (1975-2014) and a 2018 Sentinel-2 composite. It is the only source here that answers "how many square metres are built" in a directly additive way. Its weakness is that it is a model: it interpolates between epochs and is calibrated to population, and the 2100 part of the R2025A series is projection, not observation.

**Land-cover classes.** WorldCover 2021 and CCI MRLC both classify pixels into classes that include a built-up or settlements category, but at 10 m and 300 m respectively and with different schemes. WorldCover is a well-validated single-year map; CCI's value is the 1992-2020 trajectory, not the built-up detail. Neither is a surface measurement: a pixel is either built-up or not, with no fractional area.

**Settlement extent.** The Atlas of Urban Expansion measures contiguous built-up extent around a city and derives layout attributes — density, fragmentation by open space, compactness, and shares of infill, extension, leapfrog and inclusion. It is the only source here that is explicitly about urban form rather than extent or construction, and it is a measurement-based 200-city study, not a global grid. It defines the city by built-up area, so its boundaries are not administrative.

**Building geometry.** Google Open Buildings, Microsoft GlobalMLBuildingFootprints and GlobalBuildingAtlas move from land cover to individual structures. They differ in imagery (high-resolution commercial vs PlanetScope), algorithm, output (footprints only, or footprints plus height and LoD1 3D), coverage (Google is Global South only; Microsoft is global with tile holes; GBA is global with a 36 TB distribution), and licence (CC BY/ODbL, CDLA, ODbL/BY-NC). GHS-OBAT then attaches attributes — construction epoch in decade classes, height, function, compactness — to Overture footprints by integrating GHSL rasters. That is the closest thing here to a construction-age dataset, but the age is an inferred dominant epoch, not a survey date.

**Volunteer data.** OSM is the only continuously updated global base map and the only one with a live community quality process, but its completeness is a function of mapper activity, not of settlement. It is a strong source for local urban form where coverage is dense and a weak stock measure where it is not.

## What the sources miss

- **Informal and low-rise settlement.** Every footprint and land-cover product is weakest exactly where construction is fastest: dense, low-rise, often roofless or semi-roofed settlement. Microsoft's detection probability is proxied by distance to roads and population centres, which biases coverage toward visible, road-connected settlement. Building counts and built-up area therefore understate construction in the highest-growth cities.
- **Construction as a flow.** None of these sources measures construction activity (permits, starts, value added). Footprints and built-up surface are stocks, and the GHS-OBAT epoch is a stock attribute. A construction series needs national statistical or permit data, which are not compiled into one open global product.
- **Sub-city and neighbourhood geography.** The global grid products stop at 10 m or 300 m; the building products reach individual structures only where coverage is complete; the Atlas stops at 200 cities. There is no consistent block- or neighbourhood-level building stock and construction record for all countries.
- **Temporal holes.** WorldCover is 2021, GHS-OBAT is 2020, CCI MRLC ends in 2020, the Atlas ends at 2014 measurements, and Open Buildings V3 is a May 2023 inference. Only Microsoft and OSM are continuously updated. GHSL runs to 2030 but only the 2030 values are projected.
- **Non-comparability of counts.** Google's 1.8 billion, Microsoft's 1.4 billion and GBA's 2.75 billion are not three estimates of the same quantity: they differ in region, imagery year, minimum size, confidence threshold and fusion rules. Summing or ranking them is meaningless.

## Gaps (structured)

1. **Definitional drift (global).** Continuous surface, discrete 10 m class, coarse 300 m class, contiguous settlement extent and individual building polygons are four to five different quantities. No source provides a crosswalk.
2. **Systematic bias (global).** Low-rise, informal and roofless settlement is under-detected by footprint and classification methods, and the bias is largest in the cities where the data are most needed.
3. **Geographic hole (global).** Google covers only the Global South; Microsoft has tile-level holes; GBA is a 2025 snapshot; the Atlas covers 200 cities; OSM completeness varies by country. No single source is complete and current everywhere.
4. **Not fresh (global).** WorldCover 2021, GHS-OBAT 2020, CCI 2020, Atlas 2014 and Open Buildings 2023 are stale for construction monitoring; only Microsoft and OSM are continuously updated.
5. **No data (country-level).** There is no open global construction-activity or building-permit series; construction flows live in national/regional statistical systems.

## Contradictions observed

- GHS-BUILT-S continuous surface versus WorldCover discrete class: a cell can be mostly non-built-up yet contain a built-up pixel, or be built-up in the class map while the continuous product shows a low surface fraction. They cannot be differenced.
- GHS-OBAT construction epoch (decade class 1980-2020, inferred dominant age) versus Microsoft/Google geometry and change between imagery dates. An old re-detected building is not new construction; a new building may carry an epoch from its surroundings.
- The Atlas's built-up-extent city boundary versus administrative city limits and density-based settlement entities. The same urban area is a different object in each.

## Verification status

All nine URLs were loaded on 2026-12-05 and each was confirmed to be the source described. `verified` is `true` for all nine. I verified landing, dataset-catalogue and data-portal pages, not every downloadable file: file-level licences for the Atlas of Urban Expansion and ESA CCI MRLC are marked `unknown` because the pages I read state no single licence, and I did not open the individual GBA terms-of-use or mediaTUM licence pages beyond the dataset record. GHSL, WorldCover, Google, Microsoft, GHS-OBAT and OSM/Geofabrik licences are as stated on the pages I loaded (GHSL under the European Commission reuse/CC BY 4.0 terms). No population, built-up area, building count or other measurement was extracted or estimated; the note describes supply, definitions and licences only.

## What I would check next

1. Test the GHSL/AWS and data.jrc.ec.europa.eu download paths for R2025A, confirm whether GHS-BUILT-S R2023A is superseded, and read the file-level licence notices on the actual GeoTIFF packages.
2. Pull GHS-BUILT-S 2018, WorldCover 2021 and Microsoft footprints for three or four cities (one dense-informal, one planned, one coastal) and quantify the cross-product differences in built-up area and building count.
3. Read the GlobalBuildingAtlas terms-of-use page to confirm exactly which layers are BY-NC versus ODbL, and test a mediaTUM download to check the real distribution cost.
4. Check whether any national statistical office publishes an open building-permit or construction-value-added series that could be joined to GHS-OBAT epochs for a flow measure.

## Blockers

None. The domain is not thin; the constraint is definitional and licensing, not availability.