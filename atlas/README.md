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

## Consolidated local verification — 2026-12-07

From a complete foundation checkout, use Python 3.11+ and Node.js 22+:

    python3 scripts/check_atlas.py
    python3 scripts/serve_atlas.py

The checker requires the current baseline test inventory, runs asset preflight, Python core and scripts discovery, Node module tests, the separate legacy CommonJS test, and JavaScript syntax checks. It attempts all planned stages and exits nonzero on any failure. A partial checkout is rejected rather than silently skipping missing baseline suites. This is a local development gate, not a release certification.

Corrected a routing defect in the loopback server: / and /atlas now redirect with HTTP 308 to /atlas/, so relative module URLs resolve below the atlas directory. /index.html remains the explicit legacy entry point. The new route and relative module resolution were verified by real loopback HTTP tests.

Actual verification in the isolated runtime, Python 3.13.5 and Node.js 22.16.0:
- 36/36 Node tests across grid balance, compute series, compute catalog and rolling population backtest, using retained local copies whose 11 module/test/sample Git blobs matched the current foundation branch.
- 10/10 Python EIA candidate archive tests, both module/test blobs verified against the branch.
- 9/9 real HTTP server tests, including the corrected redirect and module path.
- 4/4 checker unit tests (synthetic directory and subprocess adapter); the actual checker CLI rejected an incomplete checkout with exit status 2.

Total: 59 tests executed successfully across these selected suites; not a full repository regression run. New exact tested blobs: scripts/serve_atlas.py e9e39d943757213079d666a53435ed86812b2598; scripts/test_serve_atlas.py f2f77e7a32af5ec3da2e560ea498fb71797446ac; scripts/check_atlas.py b2b0673d5c3a10e85497896b1572419be25afd36; scripts/test_check_atlas.py 76677f6d2895f3abecec6fe6a2ecda9bb487d72f.

Actual Chromium smoke attempt for Compute Intelligence used exact matching compute.html and compute-ui.mjs blobs c99eba3aba81eea11193f39428fdb25720899f66 and 08f050349d42c16d3a15519e8bf799eb0f16c38c with the pinned national samples. Chromium launched, but navigation to the local loopback server was rejected by the execution environment with ERR_BLOCKED_BY_ADMINISTRATOR. No browser assertion executed; do not mark browser or WebGL verification passed. Full checkout, complete real bundles, and historical source validation remain separate outstanding gates. No paid API, Work, Codex, public deployment or changes to main/research/dot.

## Historical population on World Command

The pinned real WDI-derived DataHub reference (17,460 numerical observations, 265 publisher series, 1960–2025) now loads automatically in World Command, independently of any imported private world bundle. Select Historical population in Primary view and choose a year using the population-year slider. Both the flat renderer and globe use the same fixed logarithmic absolute-person color function. The territory dossier reports the chosen year and value or explicit unavailability. This is not population density, historical political boundaries, or a spatially allocated estimate. A selected globe polygon still uses the existing highlight color.

The geographic association is limited to unique exact ISO3 matches against publisher economy entries in the actual overview geometry. Aggregates, invalid or ambiguous codes, missing observations, and provider-flagged forecasts are not colored. FRA/NOR/XKX remain conservatively held under the existing cross-layer geographic review convention; the map association is conditional, not a certified boundary crosswalk. The DataHub mirror does not preserve original WDI observation-status flags and is explicitly marked as such. No mirror observation is admitted into the existing 2024 generation-per-person arithmetic: that still requires the separate direct WDI import. Importing a direct WDI export replaces the population view without mixing vintages, and Restore historical archive switches back. Source metadata appears in the footer and full series page. The restricted server includes the new module. See docs/population-backtest.md for data provenance and terms.

Actual checks: Node.js 22.16.0 ran 5/5 synthetic population-map tests, covering unique exact year/code association, preserved zero, ambiguity, missingness, forecast rejection and fixed color scale. Tested blobs population-map.mjs 162361dd3089f0fbed37e7d6bfc69cc0e7c9d4a1 and test_population_map.mjs 78e6558b6e4762393b4415af7cb10481a9322aa7 matched GitHub. Separately, the exact committed population-map, reference decoder and geographic helper were evaluated with the real 17,460-value JSON and 177-feature Natural Earth geometry in a JavaScript isolate (adapted module syntax). Actual matches: 166/177 in 1960, 167/177 in 1990, 2024 and 2025. No publisher aggregate admitted. The actual Spain geographic pick at (-3.7,40.4) resolves to ESP, with 30,455,000 persons in 1960 and 49,355,143 in 2025. 37 literal DOM IDs checked, both renderer paths inspected, UI/globe JS parsed with imports stripped. No actual 2D/WebGL rendering or full browser integration was run in this iteration. No public deployment, full regression suite, paid API or changes to main/research/dot.

    node --test atlas/test_population_map.mjs
    python3 scripts/serve_atlas.py

## World Graph browser regression — 2026-12-07

Executed the actual World Graph HTML, UI, graph model and flow sample module in Chromium via Python Playwright, using an offline document and data-module imports. The fetch adapter returned the exact three committed historical JSON fixtures; missing-file and corrupted-commercial-series cases were deliberately injected for negative testing. No HTTP navigation or fresh upstream data retrieval.

The initial run passed five cases and failed the corrupted-commercial-series case: validation previously covered only the currently selected physical mode. A malformed alternative could be accepted at startup and cause an uncaught error when the user selected the commercial mode. Both alternatives now validate before publishing graph state. On rejection the UI clears SVG, relations and inspector, and reports the failure. No numerical formulas or observed values changed.

Actual rerun: 6/6 passed: real seven-node/four-relation graph and withheld inputs; physical net component; separate commercial schedule; descriptive pairing and formula inspector; missing-file rejection; invalid commercial-series rejection. No page errors in the passing run. Exact Git blobs of all local source inputs matched the branch: world-graph.html 9da7ee15f32a548c02ea4b06c6f9030dfe439e40, world-graph.mjs d9ea828b461ff0e1952784a001af365cf603dfbc, flow-sample.mjs a0c894c7416edd27952b73f5c205caa80ffcfe63, fixed world-graph-ui.mjs e594bda738910b32fcc1dd70299c601b84d46d79, three data fixtures b527faa48d839d06395d82858e4d21a6800fe00a, e28f3671698b99b6ebc5074fc25e66583112652c, 374476452da049f3359f76cdf94fa6035db37663. Smoke script blob 69ea28190434cc3f07fce7e7a89993cf5e6b0300.

Optional local reproduction with Python Playwright and installed Chromium:

    python3 scripts/browser_smoke_graph.py --chromium /usr/bin/chromium

This checks DOM/SVG interaction with attributed real samples, not their independent upstream measurement validity or a full world graph. The 3D globe, live HTTP navigation and complete real population archive in Chromium remain separate verification gates. No paid API, main/research branch modification or deployment.

## Camera lifecycle and WebGL loss fallback — 2026-12-07

World Command now uses camera-controller.mjs to isolate camera availability from the map, selected territory, year and data state. The globe option stays disabled during initialization; when successful, the globe opens as before. If initialization fails or the canvas emits webglcontextlost, the controller clears the active renderer, disables the globe option and redraws the flat map. Reloading is the explicit recovery path; there is no automatic WebGL restoration or reinitialization. A late renderer arriving after context loss is shut down, and a shutdown exception cannot prevent flat fallback. GlobeView.stop() cancels pending animation, detaches pointer listeners and ResizeObserver, disposes scene geometry/materials and texture/renderer, and prevents further rendering or picking. This is a conservative availability decision; the camera code does not clear or replace population data, layer selection or selected territory.

Actual verification:
- Node.js 22.16.0: 4/4 camera-controller tests passed (initialization rejection, successful/mock renderer and switches, repeated context loss, asynchronous loss, shutdown exception).
- Chromium via Playwright: 3/3 camera-controller DOM cases passed on an isolated test document with actual canvas 2D pixel readback, preserved test year/territory controls, disabled globe option and no page errors. Native WebGL context acquisition returned false in this environment; successful initialization and context loss were simulated using a stand-in renderer and a dispatched event. This is not a full World Command browser test.
- Separate direct Chromium probes returned false for WebGL and WebGL2 even with SwiftShader flags. No actual 3D frame, raycast picking, globe population texture or GPU resource release verified.
- Fetched exact committed GlobeView class and atlas.js parsed in JS isolate after adapting static imports; invoked GlobeView.stop() on a mocked instance twice, confirming the expected resource callbacks fire once and stopped renderer methods return without invoking graphics code. No assertion about real GPU disposal.

Exact locally executed file blobs: camera-controller.mjs 4949bf6bd635336be522ba4cebdf149346701e23, test_camera_controller.mjs 5dfe6d56b5c7f459f5ea151d7357bf1f540f87e2, browser_smoke_camera.py 3cf065157dd63a8a37e7405a91cbb3ed38219d42. Integrated atlas.js e8edd1aae7413e23921aec006d943828db60169e and globe.mjs 8267388f471846d8caf3fee109c379eff3074a1b were checked from GitHub. Added module to the local asset allowlist and baseline test inventory.

    node --test atlas/test_camera_controller.mjs
    python3 scripts/browser_smoke_camera.py --chromium /usr/bin/chromium

Actual 3D acceptance still requires a WebGL-capable browser on a complete checkout: render the real geometry and population archive, test map/globe territory selection, year changes, camera drag/zoom and deliberate native context loss. Full HTTP/browser regression remains outstanding. No paid API, Work, Codex, public deployment or modification of main/research/dot.

## Historical nominal GDP — 2026-12-07

World Command automatically loads a separate pinned DataHub mirror of World Bank WDI NY.GDP.MKTP.CD (GDP in current US dollars), alongside the population archive. Choose Historical nominal GDP and its independent year slider (1960–2025). The flat map and globe use the same fixed logarithmic color function and territory dossier. Neither inflation-adjusted real output, PPP, welfare, growth rates nor causal effects are inferred. No GDP input is supplied to the real-GDP scenario engine. Missing values are gray, not zero; aggregates are not mapped to sovereign territories. Current reference geometry is not historical geography. FRA/NOR/XKX remain held, and nonunique codes are rejected.

Source: World Bank indicator https://data.worldbank.org/indicator/NY.GDP.MKTP.CD, CC BY 4.0, applicable terms https://www.worldbank.org/ext/en/legal/terms-conditions/datasets. Attribution to World Bank WDI, national statistical organizations and central banks, OECD National Accounts and World Bank staff estimates; packaged by DataHub https://datahub.io/core/gdp. Pinned CSV https://github.com/datasets/gdp/blob/2b7f909267ab6567601808f316a38e915e01c47b/data/gdp.csv, blob ea9ff4d7517137357471e74d23d2ceae4548fb86. Package reports update 2026-11-11; retrieved 2026-12-07. Independent code classification from Dot roster blob 979c4ee832e2c0503f8e6d2769e1f6700e44c511. The mirror omits original WDI status flags and missing rows. No assertion of common vintage with the population mirror. Normalization parses original decimal values as IEEE-754 numbers, preserves omitted slots and all numeric observations, does not convert currency or interpolate. 14,811 values in 262 series (214 economies, 48 overlapping aggregates), 2,481 missing slots within present series; GIB, INX, PRK, VGB entirely absent. JSON 276899 bytes, Git blob 59e4e9ec43020a424803327403891847ed55f03d, SHA-256 b38601789e73cef4599c99fbb03205b5e31787e101fa7903baf4d712bfb90d02. SHA calculated on exact fetched content using a JS implementation checked against the abc test vector; loader uses browser Web Crypto. Integrity is not independent source authentication.

Actual JS isolate checks on exact fetched repository module (module syntax adapted), real full JSON and 177 Natural Earth features: 11 assertions passed, covering coverage, exact WLD/ESP values, aggregate and duplicate/held-code exclusions, four malformed archives, color and DOM-ID references. Matched features: 101 (1960), 156 (1990), 163 (2020), 160 (2024), 155 (2025). 2025 WLD 118350166039396 current USD; ESP 1906453309985.88 current USD. Both renderer modules passed JS syntax parsing after static imports removed; all 41 literal DOM IDs present. No actual browser rendering, Web Crypto runtime check or full Node regression run was executed in this iteration. Added six-case mandatory Node suite test_gdp_reference.mjs and local server allowlist. No paid calls, upstream API from browser, changes to main/research/dot or deployment. Private research build only.

    node --test atlas/test_gdp_reference.mjs
    python3 scripts/serve_atlas.py

## Full native acceptance on macOS — 2026-12-07

Using the owner's authorized Desktop Commander connection, cloned foundation commit 4f36bd4bdf379d2118bdaa98bc416a25d78d4597 into a private, isolated temporary checkout on the MacBook Pro. Existing project working directory, main, Dot branch, other projects and running agents were not modified. Python 3.12.16 and Node.js 25.8.2. The actual unified checker passed 54/54 stages: 47 allowlisted assets, 65 Python core tests, 13 Python script tests, 156 Node module tests, 20 legacy Node tests and all JavaScript syntax stages. Total 254 test cases (78 Python and 176 JavaScript).

Installed Playwright 1.65.3 only into the temporary checkout's virtual environment; used already installed Google Chrome 158.0.8127.108 in a separate headless browser profile. No browser binary download. Started the actual restricted server at an OS-assigned loopback port, then navigated actual HTTP pages without injected fetch, substituted modules or fixtures. Closed the isolated browser and terminated the test server after the run. The stronger repeat run passed:
- Flat map selecting Spain and historical population (1960 30,455,000; 2025 49,355,143), actual 2025 nominal GDP.
- Actual WebGL 2.0 context (OpenGL ES 3.0 Chromium); country selection changed from India to Spain after globe drag and click.
- Actual globe canvas screenshot bytes changed when switching nominal GDP from 2025 to 1960; matched historical value checked.
- Actual context loss via WEBGL_lose_context, followed by visible flat map, disabled globe option and preserved Spain, GDP layer, 1960 and dossier value.
- Demography page with all 265 publisher series and full pinned 17,460 values; actual default backtest MAPE 0.96% for compound baseline.
- Compute Intelligence, Energy scenarios, Scenario Lab and World Graph via actual HTTP; checked expected content and commercial flow switch.
- Zero page errors and zero HTTP responses >=400 excluding automatic favicon requests. An absent favicon was observed on the first run.

The exact successful acceptance script is scripts/browser_acceptance_http.py, Git blob 5b39013c080fa688cb5d83c9cba108b888ce3a92. Actual repeat completed exit code 0 in 8.49 seconds. The repository code under test is the pinned base revision above; the additional script and this documentation do not change production code. This supersedes prior isolated-environment WebGL/HTTP blockers for these tested paths, not all browser/hardware configurations or every optional import. The direct-source full WDI/world bundles and upstream refresh remain separate acceptance gates. No paid API, Work, Codex or public deployment. Reproduce in a complete checkout with Python 3.11+, Node 22+, Playwright and installed compatible browser:

    python3 scripts/check_atlas.py
    python3 scripts/browser_acceptance_http.py --chromium "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"

The native acceptance script intentionally fails if WebGL or the loss-context extension is unavailable; this is a capability requirement of this acceptance run, not a requirement for using the flat-map fallback.

## Direct real GDP archive and shared annual state — 2026-12-07

World Command now uses one World year slider for historical population, nominal GDP and real GDP. The annual-state.mjs query selects exact calendar-year observations independently from the three catalogs, preserves their units and source provenance, and never substitutes a nearby year. The slider spans the union of available catalog year ranges; individual layers retain missing observations. Current reference geometry is not reconstructed historical borders. This is a shared calendar-year query, not a simultaneous common-release snapshot or complete causal simulation. Energy, historical-place evidence and other layers still retain their own time semantics. This supersedes the earlier independent population/GDP slider descriptions above.

The new archive was downloaded directly from the World Bank API on 2026-12-07, without credentials or payment. HTTP 200, 3,800,408 bytes; page 1 of 1, total 17,556, sourceid 2, lastupdated 2026-11-11. Indicator NY.GDP.MKTP.KD, constant 2015 US dollars. Raw SHA-256 a6406661e5352298b183335bee9fa8cb71405d78e3aac748845ad1879265e9c2. The raw page is retained outside Git in the isolated local research checkout. The normalizer scripts/normalize_real_gdp.py pins the raw input and independently verified Dot roster blob 979c4ee832e2c0503f8e6d2769e1f6700e44c511, resolves the five blank ISO3 aliases using unique publisher two-character codes, checks all keys and coverage, and writes the compact reference. All 17,556 keys retained, 14,561 numerical values, 2,995 explicit provider nulls; 217 economies and 49 publisher aggregates (266 entries). All original obs_status strings are blank in this exact vintage; blank is not an independent accuracy guarantee. Counts: 11,533 numeric economy values and 3,028 aggregate values. Normalized JSON 342,069 bytes, SHA-256 78366cae675e0bcc4aaaedb25d539f923904dae19ec1aa908876cdb891edd078; Git blob fbdcbd16be8dbf1f1e83376c88aefff4fc0c118f. No interpolation, currency conversion or extrapolation. Numeric source values use standard JSON/IEEE-754 representations.

Source and licensing: https://data.worldbank.org/indicator/NY.GDP.MKTP.KD (CC BY 4.0); binding dataset terms https://www.worldbank.org/ext/en/legal/terms-conditions/datasets, including third-party exceptions. Attribution: The World Bank: World Development Indicators, GDP (constant 2015 US$); country official statistics, national statistical organizations and central banks; OECD National Accounts; World Bank staff estimates. The archive is a pinned private research reference, not a live feed. Publication review remains separate. No claim that the separate nominal GDP and population mirrors have a common vintage with the real GDP archive.

Real GDP is rendered with a fixed green logarithmic scale in both flat and globe renderers; the dossier computes year-over-year percent change only for two adjacent eligible observations in this same real GDP vintage with positive prior denominator. This is not PPP, nominal GDP, welfare or a causal inference. No real GDP values are automatically supplied to the hypothetical Scenario Lab. Geometry associations are conditional publisher-code matches; aggregates, ambiguous codes and existing research holds are excluded. Matched geometry features: 99 (1960), 158 (1990), 162 (2020), 160 (2024), 155 (2025), out of 177. World 2025 aggregate 99,658,553,419,775.2 constant 2015 USD; 2025 year-on-year change 2.9212731854%. Spain 1,468,952,188,359.05 and 2.8249540058%. Do not sum publisher aggregates.

Actual verification on MacBook Pro isolated checkout: seven new tests passed using the full real archive and geometry; complete regression 58/58 stages, 50 allowlisted assets, 65 Python core + 13 Python script + 163 Node module + 20 legacy Node cases = 261/261 tests. The saved browser_acceptance_http.py was extended for the shared year and real GDP. Chrome 158.0.8127.108 native WebGL2 and actual loopback HTTP: selected Spain, changed year from 1960 to 2025, confirmed population and real/nominal GDP and 2025 real GDP growth; selected real GDP in 3D, verified canvas image changes with year, then caused actual WebGL context loss and confirmed selected territory/layer/year/value survive flat fallback. All five additional analytical pages passed, no page errors or HTTP errors except ignored favicon requests. Final repeat exit 0. No production deployment, paid APIs, changes to main/research/dot or other working directories. Raw WDI refresh scheduling, full energy and infrastructure historical series, common-vintage joins, and full spatial-temporal engine remain outstanding.

## Historical global electricity — 2026-12-07

The World year query now includes a fourth independent catalog: Ember annual electricity. Added two historical map views (generation and publisher demand), a selected-territory dossier with generation, demand, signed net imports and nine generation-source categories, and the same fixed TWh color scale in flat and 3D views. The legacy imported 2024 generation layer and associated pilot ratio remain distinct; no automatic replacement or mixing with the new catalog.

Direct source: https://files.ember-energy.org/public-downloads/generation/outputs/release_generation_yearly_global.csv, retrieved 2026-12-07 with HTTP 200, 16,149,413 bytes, HTTP Last-Modified Tue, 01 Dec 2026 19:21:39 GMT. Raw SHA-256 130295933e12e7918c64a998b71aef07e7c139d470b1c0f520a937a1767b3f81. Attribution Ember, Yearly Electricity Data, CC BY 4.0; dataset and methodology landing page https://ember-energy.org/data/yearly-electricity-data/; publisher license https://creativecommons.org/licenses/by/4.0/. HTTP Last-Modified is a file header, not a certified observation release date.

The normalizer scripts/normalize_ember_yearly.py pins the raw file and validates source keys, area identities, source categories, metric semantics and numeric coverage. From 104,169 source rows, retains 12 selected TWh metrics across 6,307 geography-year records, 72,701 numeric observations and 2,983 null metric slots. Includes 209 publisher economies and 15 region entries (224 distinct identities), 1985–2025 with incomplete coverage. Publisher regions are separately namespaced and overlapping, never summed with economies. Net imports retain their sign; null is not zero. Demand is Ember's published electricity demand, not a final end-use measure; neither bilateral flows nor an independent grid balance are inferred. Published totals are not recalculated by adding mix categories. Source observations may include publisher estimates and revisions. Capacity, emissions and other source aggregates remain outside this normalized selection. Original CSV is retained only in the isolated local research checkout.

Normalized JSON atlas/samples/ember-yearly.json: 539,071 bytes; SHA-256 11e56708600cdc690c4110b74d655d0403ea344500b270ba78a594c200d4fc03; Git blob b7e20b79da955b70cf24f78dcfdc87af43e86ac5. Local loader checks byte count, SHA-256, schema, identities, metric units and observations before admission. Exact selected-year matches exclude duplicate geometry codes and existing research holds FRA/NOR/XKX; conditional source-code association is not a certified geographic footprint crosswalk. Matched map features out of 177: 22 (1985), 166 (2000), 164 (2024), 90 (2025). The 2025 gap is important; world totals are publisher aggregates, not sums of mapped territories. The common calendar slider does not imply a common vintage across the four catalogs. Years outside Ember's coverage remain unavailable.

Actual MacBook Pro regression: 60/60 stages, 52 allowlisted assets, 65 Python core + 13 Python script + 169 Node module + 20 legacy Node cases = 267/267 tests. Six added tests cover the pinned real archive, source namespaces, missingness, signed imports, invalid keys and values, integrity, and shared annual state. Actual loopback HTTP Chrome/WebGL2 acceptance completed exit 0: Spain 2025 generation 288.315 TWh, demand 275.525 TWh, net imports -12.79 TWh; missing electricity in 1960 while population is available; different 3D frames for generation and demand; previous real GDP year change, native context loss fallback and all five analytical pages also passed. No page errors or HTTP errors except ignored automatic favicon requests. The global archive contains 31,984.537 TWh world generation in 2025, directly from the publisher region series. No paid API, public deployment, other working directory changes or modifications to main/research/dot. Remaining gaps: direct-source population/nominal GDP refresh, additional energy metrics, international flow topology, infrastructure and a common-vintage publication policy.
