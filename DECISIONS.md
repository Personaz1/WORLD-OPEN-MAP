# Architecture decision records

## ADR-001: Preserve legacy artifacts
Accepted for current branch, 2026-12-06. No destructive migration; see docs/foundation-audit.md. Legacy claims are not production evidence.

## ADR-002: Renderer shortlist
Proposed, 2026-12-06. MapLibre GL JS is the primary candidate, CesiumJS is the alternative for globe/terrain/3D Tiles; deck.gl is an optional analytical overlay. Keep Three.js prototype as baseline. Avoid adopting a full GIS platform before measuring integration overhead.

Qualitative review (not benchmark results):
- MapLibre: native vector tile styling, globe/flat projection and terrain; strongest fit for thematic maps and self-hosted tiles.
- CesiumJS: Apache-2.0 engine, strong terrain and 3D Tiles; external terrain/imagery terms and thematic styling complexity require review. Do not assume Cesium ion content is free.
- Three.js: general-purpose rendering, maximum customization; GIS projections, tile streaming, picking and labels require application code.
- deck.gl: suitable for flows and aggregation; globe integration remains experimental.
- TerriaJS: useful reference for catalogue-driven viewers and renderer separation.
- Kepler.gl: useful reference for analytical layer configuration, filtering and time playback.

Benchmark gate: identical real Natural Earth boundaries and approved country values; compare picking, choropleths, globe/flat transition, antimeridian behavior, offline asset loading, mobile interaction, first-load bytes, frame times and memory. Add a legally approved grid/aggregate flow fixture when available. Record device/browser and measured numbers. No final selection until this gate.

Official references checked 2026-12-06:
- https://maplibre.org/projects/gl-js/
- https://maplibre.org/roadmap/maplibre-gl-js/globe-view/
- https://cesium.com/platform/cesiumjs/
- https://deck.gl/docs/api-reference/maplibre/overview
- https://deck.gl/docs/api-reference/core/globe-view
- https://docs.terria.io/guide/contributing/architecture/
- https://docs.kepler.gl/

## ADR-003: Candidate registry before operational admission
Accepted for current branch. Schema v1 records discovery claims, endpoints and provenance; all imported records remain candidates. Explicit approval policy and verified evidence will be implemented separately; never infer public-use rights or endpoint access from legacy flags. Paid/unknown-cost entries may remain in research only.
