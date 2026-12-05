# water-hydrology — research note

**Unit:** water-hydrology (family: Life; domain: hydrology; era: 4)
**Scope:** global and regional — river discharge, lakes, reservoirs, glaciers, groundwater and drought.
**Produced:** 2026-12-05 (UTC). **Sources:** 9, all opened and verified in this session.
**Contract:** research/CONTRACT.md v1.0. This is a source inventory, not a statistics product: no data values are reported here.

## What I covered

Nine sources, chosen to cover each part of the brief rather than to maximise count:

| ID | Source | Indicator covered | Spatial | Temporal | Grade | Verified |
|---|---|---|---|---|---|---|
| 001 | GRDC Data Portal (WMO/BfG) | River discharge at gauged stations | Global station network | Station-dependent; irregular | A | yes |
| 002 | HydroLAKES v1 | Lake/reservoir polygons and morphometry | Global vector | Static v1 | B | yes |
| 003 | JPL TELLUS GRACE-FO L3 RL06.3v04 | Total terrestrial water storage anomaly | Global 1° grid | Monthly, 2018–2026 | A | yes |
| 004 | GLIMS Glacier Database v1 (NSIDC-0272) | Glacier outlines, centre lines, snowlines, debris | Global vector | 1850–present; irregular | B | yes |
| 005 | JRC Global Surface Water Explorer v1.5 | Surface-water occurrence, seasonality, recurrence, change | Global 30 m | 1984–2024 | B | yes |
| 006 | European and Global Drought Observatories (EDO/GDO) | Drought indicators and combined drought status | Europe + global, ~5 km–1° | Daily | B | yes |
| 007 | IGRAC GGIS / GGMN | Groundwater monitoring data and country/regional information | Global; point/grid/country layers | Dataset-specific; irregular | B | yes |
| 008 | USGS Water Data for the Nation / NWIS | Streamflow, groundwater level and related water data | US station network | 1899–present; real-time | B | yes |
| 009 | Global Dam Watch (GDW) database v1.0 | River barriers and reservoirs, with attributes | Global point/polygon | Static v1.0 (2024) | B | yes |

## How I verified

Each URL was opened directly in this session, not taken from a search snippet. The pages supplied the fields that matter most: coverage, compilation method, update cadence, access mechanics and, where stated, licence. The GRDC portal confirmed the research-only terms, the six export formats and the 24-hour download link. HydroLAKES confirmed the 10 ha threshold, the 1.4 million figure, the CC BY 4.0 licence and the file sizes. The Earthdata catalog entry confirmed the RL06.3v04 version, the 1° grid, the monthly cadence and the 2018-05-22 start. NSIDC confirmed the ~70 percent glacier coverage, the 1850 historical start and the ASTER/Landsat inputs. The GSW download page confirmed the 1984–2024 v1.5 extension, the Landsat Collection 1/2 transition, the Copernicus licence and the 2022–2024 asset limitation. The EDO portal confirmed the dashboard date, the indicator list and the European/global split. The GGIS platform confirmed the GGIS/GGMN structure and the country-profile layer. USGS confirmed the 1899 start, the 1.5 million-site scale, the real-time count and the API/access options. The figshare record confirmed that GDW v1.0 exists, who compiled it, that it contains points and polygons in geodatabase and shapefile format, and that technical documentation is included.

I did not download any raster or station file. `access` describes what the producer pages document, not a successful pull.

One access issue is recorded honestly: the `globaldamwatch.org/database` page could not be loaded through the extraction tool (network-level block), so the reservoir source is the figshare distribution record, which did load. The >41,000 feature count and the CC BY 4.0 statement come from GDW/hydrological.org dataset metadata, not from the loaded figshare page; both are flagged as such in the JSON.

## What the supply looks like

**Four measurement philosophies, not one.** In-situ station records (GRDC, USGS) measure water at points and are the closest thing to ground truth, but they are sparse and unevenly distributed. Satellite remote sensing (GSW, GLIMS, GRACE) observes the surface or the gravity field: global coverage, but indirect, with retrieval and resolution error. Static inventories (HydroLAKES, GDW) describe what exists, not what happens; they are not time series. Monitoring and information systems (IGRAC) aggregate records reported by others, so coverage measures reporting as much as water.

**Discharge, storage and use are different variables.** GRDC and USGS measure discharge (a flow). GRACE-FO measures total terrestrial water storage change. HydroLAKES and GDW measure water-body extent and reservoir capacity. None is water use, and none can be converted into another without a model and explicit assumptions. A map that labels the basin but not the variable will imply a consistency that is not there.

**Lakes: polygons versus dynamics.** HydroLAKES gives a static shoreline and modelled volume for water bodies of at least 10 ha. JRC GSW gives dynamic surface-water extent at 30 m and can show seasonal, perennial and floodplain water, including reservoir area changes, but not volume. GDW adds the dam/reservoir infrastructure layer. Together they answer where water is, how much water-body area exists, and what barrier is present; none answers how full a reservoir is.

**Groundwater is the weakest link.** GRACE-FO detects total water storage change at about 1° and cannot separate groundwater from soil moisture, snow or surface water without a model. IGRAC/GGMN contains point well records, but coverage is uneven and reporting-driven. There is no global, dense, open groundwater-level network. This is the largest systematic gap in the unit.

**Glaciers: extent is not mass.** GLIMS and RGI catalog outlines and geometry. They do not measure thickness or mass balance. Area can be stable while ice volume declines, and debris-covered glaciers are especially hard to map.

**Drought is a family of indicators.** EDO/GDO produce meteorological, agricultural, hydrological and impact-oriented indicators. They disagree by design. A single "drought" layer would hide the definition. The European CDI is not a global groundwater drought product, and the global GDO product is coarser and more component-based.

## Licensing and reuse — read before building anything

- **GRDC (001):** research only; commercial use and redistribution prohibited. The raw station series cannot be the map's redistributable data layer. Derived statistics may be usable if the terms allow.
- **HydroLAKES (002):** CC BY 4.0; reusable with attribution.
- **GRACE-FO (003):** open, no restriction of use, citation required.
- **GLIMS (004):** licence unknown from the landing page; check NSIDC data-use terms before reuse.
- **JRC GSW (005):** free of charge, no restriction of use under Copernicus; attribution "Source: EC JRC/Google" required for published maps.
- **EDO/GDO (006):** Copernicus open data with attribution; check per-product terms.
- **IGRAC (007):** dataset-specific; check each download.
- **USGS NWIS (008):** US public domain, with provider-specific exceptions.
- **GDW (009):** CC BY 4.0 per GDW metadata; confirm on the figshare record.

For an open map, the cleanest combination is GSW + HydroLAKES + GDW + GRACE + IGRAC, with GRDC and GLIMS used for analysis or aggregated to terms. GRDC's research-only licence is the main obstacle to a redistributable station layer.

## Gaps recorded

1. **No open access for raw GRDC station series** — national services own the data; research-only licence blocks redistribution. Derived or aggregated statistics may be the only viable route.
2. **Groundwater geographic hole** — monitoring is reported nationally/subnationally; many aquifers, especially in data-scarce regions, have no well record. The hole is not random.
3. **Drought definitional drift** — EDO's CDI is a European agricultural/ecosystem product at about 5 km; the global GDO product is coarser and more component-based. GRACE measures total storage, not groundwater. Do not splice them into one index without documenting definitions.
4. **No reservoir storage time series** — inventories give capacity and polygon extent, not operation or actual storage. Static products cannot show filling or drawdown.

## Contradictions to respect

- GRanD v1.1 contains 6,862 records and v1.3 contains 7,320, while GDW v1.0 was built from an unpublished final update to 7,424 dams. Version choice changes the reservoir inventory; record the version.
- GSW v1.4 covers 1984–2021 and v1.5 extends to 2024, but the new years come from a different Landsat processing collection, with a residual co-registration offset and a planned but incomplete back-processing. They are not a single consistent time series.

## What I would check next

1. Test the GRDC single-station download form and its terms for one record.
2. Confirm the IGRAC and GDW licence fields and the current GDW record count on the source records.
3. Check whether a global reservoir-storage time series exists outside these inventories (operating databases or remote-sensing storage products), since none of the nine provides one.

## Caveats

- I verified landing pages and metadata, not data values, licence files or API responses beyond what the pages state.
- The GDW feature count and CC BY statement come from GDW/hydrological.org metadata, not from the loaded figshare page, which did not display them.
- I did not exercise any login, paywall or download; no access was bypassed.
- This is a supply inventory: the absence of a source here does not mean the data do not exist.