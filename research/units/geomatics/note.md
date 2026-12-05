# geomatics — source inventory

Unit: `geomatics` (family Planet, domain geomatics, era 4, min_sources 6). Produced 2026-12-05. Every URL in `sources.json` was opened and read on 2026-12-05; `verified: true` means the page loaded and contained the described content. Two extraction failures (NGA Earth GI and NGA GNS) are recorded rather than guessed around.

## Coverage

| ID | Source | Type | Grade | Key specification | Access |
|---|---|---|---|---|---|
| geomatics-001 | SRTM Global 1 arc second V003 | portal | B | 30 m, 2000-02-11/21, 60°N–56°S, ~80% of land | Earthdata login |
| geomatics-002 | Copernicus DEM GLO-30/GLO-90/EEA-10 | portal | B | DSM, 30 m / 90 m global, 10 m EEA-10, EGM2008 vertical | Free, GLO-30/90 no login; EEA-10 registration |
| geomatics-003 | ALOS World 3D-30m (AW3D30) | portal | B | 1 arcsec DSM, v4.1 (2024), PRISM 2006–2011 | Free, account registration |
| geomatics-004 | ASTER GDEM V003 (ASTGTM) | portal | C | 30 m, 2000-03-01–2013-11-30, 82°S–82°N | Earthdata login |
| geomatics-005 | ArcticDEM (strips and mosaics) | portal | B | 2 m DSM, 2007–2024, Arctic, WGS84 ellipsoid | Free; 2 m research/education, Alaska 2022+ restricted |
| geomatics-006 | GEBCO_2026 Grid + TID | portal | A | 15 arc-second global terrain model, 43,200 × 86,400 cells | Public domain, no auth |
| geomatics-007 | EGM2008 via ICGEM | portal | B | d&o 2159, coefficients to 2190, 2.5-minute grid | Free, no registration |
| geomatics-008 | Copernicus Sentinel-2 | portal | A | 13 bands, 10/20/60 m, 290 km swath, 5-day repeat | Free account for Data Space |
| geomatics-009 | Landsat Collection 2 L1/L2 | portal | A | 30 m optical, 100 m thermal, 1982–present | Public domain, no auth |
| geomatics-010 | GeoNames | portal | C | Global name gazetteer, daily update | CC BY 4.0; free username for web services |

## What is solid

- **The capture method is explicit for every DEM row.** SRTM is radar interferometry from STS-99; Copernicus is TanDEM-X radargrammetry with local infilling from named DEMs; ALOS is PRISM optical stereo; ASTER is automated stereo from the 2000–2013 archive; ArcticDEM is SETSM stereo on sub-meter commercial pairs. These are five different measurement philosophies, not five copies of one product.
- **Resolution and datum are stated, not assumed.** Copernicus gives <4 m LE90 absolute vertical and <6 m CE90 horizontal; ASTER states 20 m vertical and 30 m horizontal at 95% confidence; GEBCO is 15 arc-seconds with a TID grid saying how each cell was derived. That is enough to reject a source for the wrong job before downloading it.
- **The vertical-datum split is the most useful finding.** Copernicus and GEBCO are orthometric/EGM2008; SRTM, ALOS, ASTER and ArcticDEM strips are ellipsoidal. A naive differencing will show several metres of artefact that is not terrain.
- **Access mechanics differ in ways that matter.** GEBCO is public domain with no login; Copernicus GLO-30/90 has machine-to-machine HTTPS access without login, while EEA-10 10 m needs registration; ALOS requires an account; ASTER and SRTM need an Earthdata login; ArcticDEM's 2 m tier is research/education only and Alaska 2022-present is closed. These are real constraints, not footnotes.
- **ArcticDEM is explicitly time-dependent.** Strips preserve per-pair acquisition and mosaics take a per-pixel median, so it is the only row here usable for change detection at 2 m in its domain.

## What is thin or weak

- **No global bare-earth product at fine resolution.** Every global row is a DSM. The gap row is not a missing URL; it is a missing quantity. Anyone needing ground elevation in forested or built-up areas must combine these with a different method or accept canopy bias.
- **Most rows are static.** SRTM (2000), Copernicus (2011–2015), ALOS (2006–2011) and ASTER (2000–2013) are epochs, not series. Only Sentinel-2 and Landsat are continuous, and they are imagery, not elevation. "Update lag" for these is therefore the wrong frame; the honest statement is that the product has no refresh.
- **ASTER GDEM is graded C.** It is official and free, but a legacy 2000–2013 product with vertical error close to its grid spacing and no updates. That is a narrow, honest primary source, but not a good general-purpose DEM.
- **GeoNames is a name index, not a boundary or settlement source.** It is excellent for lookup and bulk name lists and poor for inferring administrative status, population or terrain. Its C grade reflects provenance noise, not poor access.
- **EGM2008's licence is unknown.** ICGEM publishes coefficients without stating a licence on the table; I did not guess one. The NGA page that would clarify redistribution was blocked, so that row carries `confidence: medium` and a caveat rather than a false claim.
- **I did not download anything.** Every row is a page-level verification. File size, actual NoData handling, and whether a given tile downloads cleanly remain untested.

## Verification notes

- Loaded and read: NASA Earthdata catalog pages for SRTMGL1.003 and ASTGTM.003; the Copernicus Contributing Missions collection page; the JAXA EOLP DOI landing page for AW3D30 (versions 1.0–4.1, access constraints, ALOS Research Data Terms of Use); arcticdem.org (sources, SETSM processing, strip/mosaic differences, EOCL exception and Alaska restriction, WGS84 versus EGM2008); the GEBCO gridded-bathymetry page (15 arc-seconds, public domain, not for navigation, SRTM15+ base and Seabed 2030 regional grids); the ICGEM model table (coefficient download, calculation service, 3D visualisation, DOI links); the ESA Sentinel-2 mission page (10 m, 13 bands, 290 km, 5-day, launch dates); and the USGS Landsat Collection 2 Level-2 page (LaSRC/LEDAPS, surface temperature algorithm, CEOS ARD certification, public-domain statement, 24–72 hour processing).
- SRTM's 60°N/56°S extent and ~80% land figure come from the Earthdata description. ASTER's accuracy figures come from NASA's release announcement, not the catalog page, which is why that row is `confidence: medium` despite `verified: true`.
- The ALOS landing page is a JAXA DOI record rather than the download UI; the download page itself redirects to a JAXA host that the extraction service blocked. The record still carries the access constraint and terms, which are the fields that matter here.
- ICGEM's table was loaded, but the EGM2008 row itself was confirmed through the table index rather than re-read in the truncated body. The degree/order and the 2008 date are stated; the licence is not stated anywhere I could see.
- Two URLs failed to load: the NGA Earth GI EGM2008 page and the NGA GNS gazetteer page (both returned a billing/402 error from the extraction backend). I did not substitute a guessed NGA page. GNS is therefore absent, not graded.

## Gaps and contradictions

Five gap rows: no global open bare-earth DEM at fine resolution; geographic holes at high latitudes and in sparse-ocean regions; definitional drift in vertical datum; systematic bias in canopy, snow, ice and low-texture terrain; and the general not-fresh problem of static epochs. Two contradiction strings: orthometric versus ellipsoidal heights, and DSM surface versus bare-earth ground.

## What I would check next

Open NGA's Earth GI EGM2008 page and its Map of the World endpoint to confirm the coefficient degree/order and redistribution terms; then test a Copernicus Data Space Sentinel-2 L2A download without a paid account and compare SRTM, Copernicus GLO-30 and ArcticDEM over the same 10 km tile after a geoid transformation. If a global bare-earth product is needed, check whether a national LiDAR compilation or a dedicated ground-DEM service exists for the target region before assuming one of the six global DSMs will do.