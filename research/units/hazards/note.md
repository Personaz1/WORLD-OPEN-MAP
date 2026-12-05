# hazards — research note

**Unit:** `hazards` (Planet; domain `hazards`; era 5). **Sources:** 11. **Grades:** 4 A, 6 B, 1 C. **Blocker:** none.

## Coverage

- **Fire (3):** NASA FIRMS — global near-real-time active-fire/thermal-anomaly detections from MODIS and VIIRS, with map, WMS, alerts and data downloads. GWIS — global aggregator of regional/national fire products, current-situation viewer, 10-day danger forecast, statistics and country profiles. EFFIS — EU/neighbouring-country active fire, burned area, fire danger and national statistics since 1998.
- **Flood (2):** NASA Earthdata/LANCE MODIS and VIIRS global flood products — 250 m NRT observed water/flood extent, reference masks and composites. GloFAS GFM — Sentinel-1 SAR global flood monitoring except poles, 20 m pixel sampling, maps within about 8 hours, plus daily river forecasts.
- **Drought (1):** Global Drought Observatory (GDO) — global drought maps, expert maps, downloads and reports; multisource rather than purely satellite-detected.
- **Heat (1):** CLMS Global Land Surface Temperature v3 — hourly, 3 km, 2018–present, from geostationary thermal imagers, with a thermal condition index.
- **Oil spills (1):** SkyTruth Cerulean — AI-assisted Sentinel-1 SAR oil-slick detection with probabilistic matching to vessels/offshore platforms; free and open-source.
- **Cross-cutting (3):** Copernicus EMS Rapid Mapping — event-driven mapping and situational reports (flood, fire, drought/heat, oil-spill examples). UNOSAT — satellite-derived damage and flood impact assessments with shapefile/WMS products. GDACS — multi-hazard alerts, severity grades and RSS/KML feeds.

## What was verified

Each canonical landing/product page was opened and the publisher, coverage, access description and product identity checked. All 11 rows carry `verified: true`. I did **not** exercise bulk-download, API, OData, STAC or WMS endpoints, so mechanical access details and per-product licensing are thinner than the portal facts. GDO rendered as a JavaScript map application; I confirmed the service and its tabs, not layer-level methodology, resolution or update cadence. Copernicus licensing is stated generally (the programme says the majority of data is free, full and open), but product-specific terms still need checking. UNOSAT, GDACS and Cerulean licences are marked `unknown` rather than guessed.

## What looks shaky

- **Terra discontinuity:** NASA's pages state that Terra observation delivery ended 2026-12-01, yet the Earthdata flood catalog lists Terra products "to present". The catalog may lag sensor status.
- **Coverage wording:** CLMS LST v3 is called "Global" on its product page, while the v3 announcement limits coverage to about 70°N.
- **Event-based sources:** EMS, UNOSAT and GDACS have no routine global series. They are for response, impact assessment and alerting; treating them as hazard-frequency or loss data would be a category error.
- **Cerulean:** a strong independent detection layer, but the page states no data licence or full detection threshold, and source matching is probabilistic. Hence grade C.
- **GDO:** a legitimate operational drought service, but multisource and not purely satellite-detected; layer-level coverage is unconfirmed in this check.

## Gaps and contradictions recorded

Five structured gaps: no open continuous global oil-spill product; a geographic hole in Sentinel-1 flood mapping (revisit, radar shadow, look-alikes, no flash/coastal); a freshness break from Terra ending and historical profiles stopping in 2019; definitional drift between alert/impact products and measurements; and systematic detection bias (small fires, smoke, thin slicks, flares/volcanoes/look-alikes).

Two contradictions: CLMS "Global" versus about 70°N; and NASA's "to present" Terra product listing versus the 2026-12-01 Terra delivery cut-off.

## What I would check next

Test the CDSE OData and GloFAS STAC endpoints for registration, rate limits and a sample download; confirm CLMS LST v3's true latitude limit and update cadence; determine whether Terra flood/fire products are still delivered after 2026-12-01 or only listed historically; and run one Cerulean API query to confirm fields, update cadence and any data licence. If an official global oil-spill product exists from Copernicus, UN or a national agency, it should replace or grade up the C-level Cerulean row.