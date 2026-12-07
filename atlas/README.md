# Civilization OS — private atlas baseline

Serve only the allowlisted atlas assets locally (not on a public host):

    python3 scripts/serve_atlas.py --check

    python3 scripts/serve_atlas.py

Open http://127.0.0.1:8123/atlas/ and select the directory exported by Dot's research pilot. Run `python3 core/bundle_v2.py verify /path/to/private/bundle` first. The bundle stays outside the web root, is read through the browser file picker and is not uploaded. No remote API, CDN or tile service is used by this prototype.

The five modes consume the v1 research-only bundle: country polygons, 2024 total electricity generation (TWh), scheduled-service airports, rolling earthquake events, and ancient place points. Energy uses exact unique ISO3 equality; unresolved data is not zero. Point layers use screen-space aggregation. Source and freshness information appears in the footer.

## Checks performed
- `node --check atlas/atlas.js`: passed.
- `node atlas/test_logic.cjs`: passed four synthetic checks: valid manifest/zero, corrupted file rejection, missing layer rejection, ambiguous code exclusion.
- The Git blob hashes of index.html, atlas.js and test_logic.cjs matched the local files.
- Browser smoke test attempted with Chromium, but navigation was blocked by the execution environment (ERR_BLOCKED_BY_ADMINISTRATOR, including a locally routed test origin). Rendering and interaction are not verified. No complete real research bundle was available here.

## Limits
This is a dependency-free flat Canvas baseline, not the final map engine or globe. Antimeridian behavior, accessibility, mobile performance and real geometry validation require work. Crosswalk checksum is verified but mapping semantics are not yet consumed; the current energy join is explicitly provisional. Bundle integrity is not evidence of publication permission. Do not deploy research data. The existing main atlas is unchanged.

## Iteration 2 — source chronology and strict overview joins

Dot's Issue #3 research is now available in PR #2. The historical control filters Pleiades records by their inclusive source date bounds. Unknown/reversed intervals remain unknown and can be included explicitly. Signed source year zero is retained as provided; no calendar convention or founding date is inferred. Modern Natural Earth boundaries remain a geographic reference, not historical borders.

Energy accepts only unique exact ISO3 matches in the actual overview geometry, 2024 total electricity generation in TWh, finite nonnegative values, and holds FRA/NOR/XKX based on Dot's documented scope review. The hold list is provisional and must eventually be supplied by a versioned crosswalk. Dot's 1:50m sidecar is not yet consumed: applying its IDs to 1:110m as though the geometries were equivalent would be incorrect. The UI displays held/matched counts rather than fabricating missing observations.

Local verification on 2026-12-06:
- `node --input-type=module --check < atlas/atlas.js`: passed.
- `node atlas/test_logic.cjs`: four checks passed.
- `node --test atlas/test_temporal.mjs`: nine tests passed.
- All five changed code/HTML blobs match the locally checked files by Git SHA.
- Browser rendering, performance, actual interaction and real bundle import are still unverified. No public release or full live source import was performed.

Next: WDI population series reader, review-bound crosswalk consumer, and comparative renderer smoke test. Pleiades public display remains blocked pending contributor attribution restoration and review.

## World Command — integrated observation and scenario view

The existing atlas now has a strategy-inspired three-panel interface with simultaneously enabled civil aviation, seismic and historical overlays, source chronology, a recorded-event feed and a selected-territory dossier. Load the private five-layer bundle and the global WDI export separately in the toolbar. All reads are local. Selecting a boundary opens its dossier; the research-only 2024 generation-per-person calculation requires a unique Ember overview match and a matching WDI publisher economy with a positive midyear estimate. Known geographic holds remain excluded. Matching provider codes alone does not certify equivalent statistical footprints. This is electricity generation per person, not consumption.

The scenario sliders vary generation and population independently: TWh × 10^9 / persons. Values are hypothetical, not causal forecasts or changes to the underlying observations. No synthetic world health or stability index is presented. Point overlays do not imply causal or transport links. The event feed ranks recorded magnitudes, not expected future risk.

Verification: seven Node tests in `node --test atlas/test_systems.mjs` passed on synthetic inputs; both committed module/test blobs matched the local hashes. The committed HTML/JS was inspected for missing DOM IDs, parsed (imports removed), and executed against a mock DOM and Canvas: empty state, country dossier, baseline ratio, scenario slider updates, combined overlays with chronology and recorded event feed all passed. This is not a real browser rendering or performance test. Actual private bundles remain untested together; visual layout, panning performance, real-data coverage and licensing remain release gates. MapLibre migration is not part of this iteration; the Canvas renderer is retained as a baseline.

Dot Issue #7 researches documented cross-system relationships and flow datasets. Do not invent trade or transport links from points or infer causal effects from correlations.

## Globe and historical energy relation — 2026-12-06

The default World Command view attempts the vendored Three.js r160 WebGL renderer; the flat Canvas mode remains selectable and is the fallback when initialization fails. A local same-origin Natural Earth 1:110m repository snapshot provides reference geometry immediately, without a private bundle. All non-geographic counters remain unavailable until the world bundle is imported. This is a local reference snapshot, not a sovereign-state roster or an observation feed. The globe generates its own equirectangular country texture, uses sphere coordinates, rotates/zooms with pointer input and raycasts the surface for unambiguous country selection. The same territory dossier and data controls remain connected. The globe's points are visual overlays only; switch to flat mode for individual point inspection.

The cross-border energy control reads an attributed, minimal private research sample copied byte-for-byte from Dot PR #2 at commit 9a49001d52b7b1691a7ea087138e4bac4d7631ef, path research/dot/systems/samples/electricity-integral-minimal.json, blob 374476452da049f3359f76cdf94fa6035db37663. Energy-Charts.info / Fraunhofer ISE, CC BY 4.0, rectangle integration of eight 15-minute intervals in 2025-01-15 [00:00,02:00) UTC. FR→ES physical net-positive component 3.54775 GWh; scheduled commercial component 3.753 GWh. Separate modes, never added or interpreted as gross flows. Globe arc anchors are illustrative country-level positions, not a statistical-to-political crosswalk, an actual grid route, capacity estimate or live service. No Comtrade figures or full raw datasets copied. No public release authorized.

Verification: seven geographic test cases and five flow sample test cases passed in a JavaScript isolate using the fetched committed source (module imports adapted to local injected dependencies; Node test/assert harness emulated). The geographic cases used the actual repository Natural Earth collection (177 unique feature IDs, multiple real location picks, open ocean, holes, strict code handling). The flow tests used the exact committed attributed fixture. JavaScript parsing passed after import/export syntax removal and all literal DOM IDs referenced by atlas.js were found in index.html. Reproduce in a local checkout with:

    node --test atlas/test_globe_geo.mjs atlas/test_flow_sample.mjs

This execution did not run the Node command above, a real WebGL browser, or a full bundle end-to-end. Texture orientation follows the vendored sphere UV convention but visual alignment, antimeridian rendering, rendering speed, WebGL context recovery, mobile interaction and actual layer performance still need real browser verification. Existing repository geometry is reused rather than importing a new basemap or external texture; no additional package or paid API required.

## World Graph — 2026-12-07

Open `/atlas/world-graph.html` through the same loopback server, or select World graph from World Command. The private evidence view uses only three small attributed fixtures from Dot commit 9a49001d52b7b1691a7ea087138e4bac4d7631ef. The energy/person and urban/internet files were copied byte-for-byte (Git blobs b527faa48d839d06395d82858e4d21a6800fe00a and e28f3671698b99b6ebc5074fc25e66583112652c); the existing electricity fixture is unchanged. Seven evidence nodes and four edges in either selected exchange mode. Formula dependency, descriptive pairing and historical net-component direction are different edge kinds, not evidence of causality. No input quantities are invented when a minimal fixture omits them. WDI economy codes and Energy-Charts area codes remain separate namespaces, even for Spain. No unapproved Comtrade values or inferred transport routes added.

The energy/person calculation in World Command now limits cross-source ratios to the four reviewed candidate economies BRA, ESP, IND, ZAF and year 2024. Current loaded vintage and geographic footprint are still not certified by this allowlist; individual available inputs remain separately visible for unreviewed economy codes. Scenario results are conditional arithmetic only.

Verification: 9 systems cases (7 previous, 2 new scope tests) and 6 new graph cases passed in a JavaScript isolate, running exact fetched source with imports and Node test/assert/file-reading adapted to injected equivalents. Graph cases used the exact three committed fixtures. Five additional checks passed using a mock DOM and sample-fetch adapter: initial graph, flow-only filtering, physical inspector, separate commercial mode and descriptive relation selection. Literal DOM IDs matched and UI syntax parsed. Reproduce the module tests locally with `node --test atlas/test_systems.mjs atlas/test_world_graph.mjs`. Node itself and actual browser/WebGL rendering were not run in this iteration. Graph UI has a fixed layout for these sample relations, not a general graph layout engine. No full private bundle or upstream call was run; no public release authorized.

Dot's latest PR #2 HEAD remained at 9a49001d52b7b1691a7ea087138e4bac4d7631ef when reviewed. The reported 58 tests and live data capture were not independently reproduced. Natural day-TTL check remains pending in STATUS.md. Research contracts accepted for private integration, not broad data publication.

## Local launch hardening — 2026-12-07

The supported launch command now uses scripts/serve_atlas.py (Python standard library only) instead of a repository-wide HTTP directory server. The server binds to 127.0.0.1, requires a loopback Host, maps / and /atlas/ to World Command, and serves only exact allowlisted files, including the seven existing legacy page assets. Private research exports remain outside the web root and are imported through file pickers. No directory listing, writes, arbitrary paths or symlinked assets. Use `--check` to validate presence and safe paths; `--port 8124` if 8123 is occupied. Explicitly review the allowlist when adding modules or datasets. Keep this server private; it is not a production security boundary and assumes a trusted, nonconcurrently modified checkout. File size is bounded at request time (32 MiB); this is not a content integrity or license check. No authentication or hostile local filesystem race protection is provided.

Actual Python 3.13.5 execution: `python3 -m unittest discover -s scripts -p test_serve_atlas.py -v` passed 8/8 on a synthetic fixture directory using real loopback HTTP connections. Tested GET/HEAD, all allowlisted resource paths, MIME type, query string, private path denial, symlink rejection, missing assets, Host validation and rejection of POST. Exact tested Git blobs: serve_atlas.py 60ea2e491cd723de8fb0949e13384a2e297a5b88, test_serve_atlas.py 087fc90573776d9b039a8e0642bf6ef7dcb65640. The seven legacy assets were individually located via GitHub in the development branch, and current atlas paths were reviewed against the PR file list. No full checkout preflight, actual browser rendering, real private bundle import or complete regression suite was run in this iteration. No main modifications, external data calls or paid APIs.

Research update: the natural daily TTL check referenced above was subsequently completed by Dot on 2026-12-07 (research revision 8f27cd54c1abfc88f759e76dd22d65c414aea7ec; research/dot/verification/issue3-post-ttl.json). Earlier pending statements above are historical iteration records.
