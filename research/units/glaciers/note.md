# glaciers — research note

**Unit:** glaciers · **Family:** Planet · **Domain:** glaciers_permafrost · **Era:** 6
**Sources:** 9 (all loaded and checked against their own pages) · **Status:** complete for the 6–12 target
**Files:** `sources.json` (machine-readable inventory) · this note (reading aid and caveats)

## What the unit needs

Glacier mass balance and extent, permafrost thermal state and active-layer thickness, and snow cover/fraction/mass. The unit is satellite- and field-observation heavy, and its central difficulty is not a shortage of datasets but a shortage of *comparable* ones: mass balance, geodetic elevation change and modelled permafrost temperature are different quantities produced by different instruments and methods.

## Source map

| ID | Source | What it provides | Resolution / cadence | Access and licence | Grade |
|---|---|---|---|---|---|
| glaciers-001 | WGMS, Fluctuations of Glaciers (FoG) Database v2026-02-10 | Glacier length, area, volume, mass balance and change for named glaciers, including reconstructions | Global; records 1127–2026; irregular per-glacier observations | Zipped CSV bulk, DOI landing page; open access with correct citation; free, no auth | B |
| glaciers-002 | Randolph Glacier Inventory (RGI) v7.0, NSIDC-0770 | One outline per glacier outside the Antarctic and Greenland ice sheets, plus hypsometry | Global; snapshot circa 2000; temporal coverage 1950–2021 | Shapefile/CSV/JSON bulk via NSIDC; licence not stated on page; free | B |
| glaciers-003 | GLIMS Glacier Database, NSIDC DAAC | Multi-temporal outlines and attributes: geometry, area, snowlines, supraglacial/proglacial lakes, debris, centre lines | Global; about 70% of the world's ~200,000 glaciers; historic records to 1850; continually updated | Portal with on-demand packaging and viewer; licence not stated; free | B |
| glaciers-004 | snow_cci CRDP v4 (ESA CCI) | Daily global snow cover fraction (canopy-viewable and on-ground) and passive-microwave snow water equivalent | Global extent; SWE for Northern Hemisphere land; daily; 1979–2023, with sensor-specific periods (MODIS 2000–2023, AVHRR 1979–2023, SLSTR 2020–2022) | ESA CCI Open Data Portal, CEDA, direct dataset links; licence not stated; free | B |
| glaciers-005 | Permafrost_cci ground temperature v5.0 (ESA CCI) | Mean annual ground temperature at 0, 1, 2, 5 and 10 m, maximum active-layer thickness and permafrost extent | 1 km grid; annual; 1997–2023 (NH north of 30°N for the main product) | ESA CCI Open Data Portal and CEDA; annual netCDF; licence not stated; free | B |
| glaciers-006 | MODIS/Terra Snow Cover daily L3, v7 (MOD10A1) | Daily snow cover and quality flags at 500 m | Global 90°S–90°N; 500 m; daily; 24 Feb 2000–present | HTTPS and NASA Earthdata Search/earthaccess; free Earthdata login required; licence not stated | B |
| glaciers-007 | ATLAS/ICESat-2 L3A Land Ice Height, v7 (ATL06) | Geolocated land-ice surface heights in ~40 m along-track segments with quality flags | 88°S–88°N; along-track point data; 91-day repeat; 14 Oct 2018–present | HTTPS and Earthdata Search/earthaccess; free Earthdata login required; licence not stated | B |
| glaciers-008 | GTN-P database (CALM and TSP components) | Site-level borehole temperature series and annual active-layer thickness | Global point sites; site-dependent, annual to multi-year; network coordinated from 1999 | Portal and GTNP Database; free registration, data request by email; open or regulated data-use policy; redistribution prohibited | B |
| glaciers-009 | ESA Glaciers_cci CRDP | Glacier outlines, elevation change by altimetry and DEM differencing, and ice-flow velocity | Regional (Greenland, Karakoram, Pamirs, Patagonia, Svalbard, New Zealand, Canadian Arctic, South Georgia) plus a global RGI 5.0 layer; epochs 1985–2016 | CRDP2 database with direct ZIP downloads; formal citation required; free | B |

All nine rows carry a non-empty `known_gaps`, a grade, `verified: true`, `era: 6` and a domain/family matching the unit. Every URL was opened during this task; `verified` means the page was loaded and matched the source described, not that a download or API call succeeded.

## How the sources divide the problem

- **Inventories vs change records.** RGI and GLIMS answer "where is the glacier and roughly when". WGMS FoG and the ESA Glaciers CCI products answer "how did its mass or elevation change". RGI is explicitly not a glacier-by-glacier change record; using it as one is the single most likely misuse of this unit.
- **Field vs satellite vs model.** GTN-P is the only strictly observational permafrost source (point sites). ESA Permafrost CCI is a model run forced by satellite land-surface temperature and reanalysis; it is useful for consistent regional grids but is not a temperature record. ICESat-2 ATL06 is a height product, not mass: firn-air-content and solid-earth corrections are needed before mass change can be claimed.
- **Optical vs passive-microwave snow.** MOD10A1 gives daily 500 m optical snow cover but is cloud-limited and weak on thin/canopy snow. snow_cci adds a long AVHRR record and passive-microwave SWE, which sees through clouds but is coarse and saturates in deep mountain snow. Neither is a substitute for in-situ snow pits or snow pillows.
- **Mass balance methods.** FoG mixes glaciological field balance, geodetic estimates and reconstructions under one DOI. That is a strength for coverage and a weakness for cross-glacier comparability; the method field is not a single measurement.

## Gaps this unit exposes

1. **No uniform permafrost observation.** GTN-P is sparse and uneven; ESA Permafrost v5.0 is modelled on a 1 km grid. There is no open source that both observes everywhere and measures everywhere. Mountain permafrost is the weakest area.
2. **Definitional drift in "mass balance".** Field balance, geodetic elevation change and reconstructions are not interchangeable. Aggregating them without a method filter produces an apparent trend that is partly a sampling artefact. RGI's snapshot limitation is a related trap.
3. **Systematic snow bias.** Optical products under-represent thin snow and forested terrain; passive-microwave SWE under-represents high-relief and deep-snow conditions. Global snow mass is therefore biased against exactly the high-relief, cloudy regions that matter for glacier-fed water resources.
4. **Snapshot freshness.** RGI v7 is a circa-2000 inventory with coverage to 2021. It is appropriate as a fixed reference frame, not as a near-real-time glacier state. This batch contains no operational near-real-time glacier mass product; that is a coverage choice, not a claim that none exists.

## Grade rationale

All nine are **B**, and that is a deliberate judgment rather than a default. None is **A**: the best entries are international monitoring programmes, consortium inventories and a modelled ESA CCI product, not an official statistical authority producing one consistent series. All have sound method, free access and regular or documented versioning, but they differ in homogeneity, update continuity and openness of redistribution — which is what separates B from A here. The one source that could arguably sit at the top of B is WGMS FoG, because it is the canonical international compilation; it still loses A status because it is a heterogeneous collection rather than a single measurement standard.

## What is not covered

- Glacier surge catalogues, glacier-lake outburst flood inventories, and glacier mass-balance regional glacier-specific datasets beyond those listed.
- Snowpack stratigraphy, snow avalanche forecasting and snow settlement/settlement-sensitive infrastructure data.
- Permafrost carbon, rock-glaciers as a distinct hazard class, and permafrost-associated infrastructure damage records.
- Any operational satellite tasking or commercial archive; only free, documented access was considered.

## Verification limits

- No file was downloaded and no API was called. Access fields reflect what the pages state (bulk paths, free Earthdata login, GTN-P registration/email delivery, direct CRDP2 ZIP links).
- Licences are marked `unknown` where the page does not state a licence. This is intentional: inventing a CC-BY or CC-BY-SA label for ESA, NSIDC or WGMS files would be worse than admitting the gap.
- The GTN-P introduction URL in search results 404'd; the live pages used are the GTN-P home and data-policies pages, which state the network's purpose, the database, and its open/regulated use policies.
- Temporal fields are only as good as the source page. GTN-P has no single coverage start/end on the pages loaded, so its `temporal_start` is `null` and the limitation is stated in `latest_period`; the Glaciers CCI CRDP2 index gives 1985–2016 epochs, which is what its `temporal_start` reflects.

## What I would check next

1. Exercise the actual downloads: WGMS 2026-02-10 zip, RGI v7 shapefile, and one GTN-P data request, to confirm delivery, file structure and any redistribution restrictions.
2. Cross-check ESA Permafrost v5.0 against GTN-P borehole and active-layer values at overlapping sites to quantify model bias and uncertainty, not just agreement.
3. Compare RGI v7 outlines against the GLIMS vintage they were derived from, to see whether the "automated workflow" claim holds in the regions where outline quality is weakest.
4. If a second batch is authorised, target glacier surge catalogues and glacier-lake outburst flood inventories, which are the two largest mass-balance/hazard blind spots left here.
