# Civilization OS — architecture (proposal)
Status: Phase 0/1, 2026-12-06. No renderer or infrastructure migration approved yet.

## Boundaries
- Registry: provider/dataset discovery, endpoint definitions, source evidence, free quota and redistribution review.
- Ingestion: scheduled adapters, bounded retries, rate limits, immutable raw snapshots, checksums and schema validation. Failed refreshes preserve the last valid snapshot.
- Canonical model: stable entity IDs; versioned geometry and names; dataset/indicator definitions; observations keyed by entity, indicator, period, source and revision. Distinguish observed, published and ingested time. Missing values are null with a reason; forecasts and estimates have explicit method/status.
- Serving: query API and static artifacts; renderer-agnostic layer manifests describe unit, legend, geography, time, provenance and available rendering modes.
- UI: globe/map, country inspector, timeline, comparison and layer catalogue. No direct arbitrary upstream requests from the browser.
- Optional analytics/AI: consumes versioned data and evidence; never a prerequisite for baseline functionality.

## Proposed deployment progression
First keep static hosting and Python batch tools. Add a modular API and PostgreSQL/PostGIS only when dynamic queries and concurrent ingestion justify them. Use DuckDB and GeoParquet for bulk analytical snapshots, not as the transactional authority. Serve static PMTiles archives with HTTP range support. Avoid Kafka, Kubernetes, separate graph databases and paid map services initially.

## Data standards
GeoJSON for small vectors; vector tiles/PMTiles for large display layers; GeoParquet for analytical snapshots; STAC for discovery of imagery/assets, not a replacement for the source registry. EPSG:4326 for interchange; explicit CRS and antimeridian handling. OSM data and public tile-service terms are separate; no bulk use of community tile servers.

## References
- https://www.postgis.net/documentation/faq/spatial-indexes/
- https://duckdb.org/docs/current/data/parquet/metadata
- https://geoparquet.org/
- https://docs.protomaps.com/pmtiles/
- https://stacspec.org/
- https://operations.osmfoundation.org/policies/tiles/
