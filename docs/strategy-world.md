# Strategy world: H3 and reference infrastructure

## Implemented
- Optional Strategy mode in the existing World Command, preserving the original map and scenario controls.
- H3 4.4.0, locally vendored browser build. Resolution 1 through 6, selected by zoom (1–120); native cell identifiers, exact H3 spherical areas, parent and adjacent cells. The flat map is a display projection, not an equal-area grid. The display is capped at 10,000 cells and reports truncation.
- Natural Earth v5.1.2 public-domain static place reference. 7,295 settlements, 846 airports classified major/mid/small (military, mixed military and spaceports excluded), 1,081 ports. Scientific stations and historic-place records excluded from settlement count. The catalog is not exhaustive and classification does not establish operational status.
- Search, view-dependent marker decluttering, tile inspection, parent/neighbor information, individual source records, and zoom-to-place. Coarse settlement tiers use source IDs from 1:110m and 1:50m place catalogs. The point geometry always comes from 1:10m.
- Existing reference imagery is optional. It is not a land-cover classification or elevation dataset.
- Existing pinned France/Spain two-hour flow example can be shown on the flat map with its existing source-time label. It is an illustrative statistical link, not an infrastructure route.

## Reproducibility
The normalizer scripts/build_strategy_places.py accepts the five exact Natural Earth source GeoJSON files from tag v5.1.2. It validates source SHA-256 values before producing the compact reference archive. The browser independently verifies the generated archive SHA-256. Source data terms: https://www.naturalearthdata.com/about/terms-of-use/.

Vendored H3: https://registry.npmjs.org/h3-js/-/h3-js-4.4.0.tgz. Package SHA-512 matched npm registry metadata before extraction. Browser ES bundle SHA-256: 92efefa6aba147405beffb8cc2b1ec0054735ec05e300a3cbccc2e298da15be0. See vendor/h3-LICENSE and vendor/h3-NOTICE.

## Explicit limits
Reference points are undated cartographic records, not evidence of existence or activity during the selected historical year. Counts are catalog counts, not a census or proof of absence. National GDP, population and electricity totals are not allocated to hex cells. The grid does not replace source geometry. H3 and static point markers currently use the flat map; the existing 3D globe remains separate. No automatic geographic joins to BACI/Eurostat statistical areas are made: the identity registry is review-only. Future terrain, resource extraction, industrial and energy facilities require admitted source records; simulation remains separate from observations.


## Physical world source rasters
Three independently pinned rasters are loaded only in Strategy mode:
- NOAA ETOPO1 ice-sheet surface: 1,038,961 retained nodes, quarter-degree spacing, 1441 × 721 inclusive endpoints. Every 15th one-arc-minute source node; no cell average. Values in metres, including bathymetry. Source CSV SHA-256 and redistribution terms in archive.
- Elaine Matthews / NASA GISS natural vegetation: 64,800 original 1° cells. Class codes preserved; palette groups related classes only for display.
- Matthews cultivation intensity: 64,800 original 1° cells, five publisher classes (0, 20, 50, 75, 100 percent). The original publication is 1983, exact reference year unspecified; neither source represents present-day land use. Publisher ocean/mask and undefined states remain distinct, not zero cultivation.

The builder scripts/build_strategy_terrain.py validates the three source file hashes and exact grid alignment. It preserves NOAA signed 16-bit integers and GISS categorical bytes, with separate checksums and metadata. The browser verifies the complete package before rendering. Reproduce using the URLs and filenames in the builder and compare the generated archive SHA-256. Attribution and terms in DATA-LICENSES.md.

The renderer displays the native source raster without smoothing. Terrain colors are not classified H3 land areas. Selecting a hex shows source context at its center: nearest retained NOAA node and containing GISS pixel, including original coordinates and whether that source center lies inside the hex. No coarse raster is falsely upsampled to R6 measurements. The physical raster pauses for national thematic choropleths; selecting a physical layer returns to geographic boundaries. The selected world year never changes these static or archival source records. Modern land cover, crop production, hydrology and finer DEM tiles remain separate acquisition tasks.
