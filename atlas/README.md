# Civilization OS — private atlas baseline

Serve the repository locally (not on a public host):

    python3 -m http.server 8123 --bind 127.0.0.1

Open http://127.0.0.1:8123/atlas/ and select the directory exported by Dot's research pilot. Run `python3 core/pilot_bundle.py /path/to/private/bundle` first. The bundle stays outside the web root, is read through the browser file picker and is not uploaded. No remote API, CDN or tile service is used by this prototype.

The five modes consume the v1 research-only bundle: country polygons, 2024 total electricity generation (TWh), scheduled-service airports, rolling earthquake events, and ancient place points. Energy uses exact unique ISO3 equality; unresolved data is not zero. Point layers use screen-space aggregation. Source and freshness information appears in the footer.

## Checks performed
- `node --check atlas/atlas.js`: passed.
- `node atlas/test_logic.cjs`: passed four synthetic checks: valid manifest/zero, corrupted file rejection, missing layer rejection, ambiguous code exclusion.
- The Git blob hashes of index.html, atlas.js and test_logic.cjs matched the local files.
- Browser smoke test attempted with Chromium, but navigation was blocked by the execution environment (ERR_BLOCKED_BY_ADMINISTRATOR, including a locally routed test origin). Rendering and interaction are not verified. No complete real research bundle was available here.

## Limits
This is a dependency-free flat Canvas baseline, not the final map engine or globe. Antimeridian behavior, accessibility, mobile performance and real geometry validation require work. Crosswalk checksum is verified but mapping semantics are not yet consumed; the current energy join is explicitly provisional. Bundle integrity is not evidence of publication permission. Do not deploy research data. The existing main atlas is unchanged.
