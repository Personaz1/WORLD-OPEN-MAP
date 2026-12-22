# Compute Intelligence — private historical energy view

The page atlas/compute.html is available from World Command. It loads two small same-origin JSON files, with no upstream API call, and displays the national series separately with their own axes, annual values, source credits, definition and release status. No cross-country ranking, sum, extrapolation or conversion from electricity to computing throughput is performed.

## Provenance
Research revision: 8f27cd54c1abfc88f759e76dd22d65c414aea7ec (PR #2).
- CBS: atlas/samples/cbs-datacenter-annual.json is byte-for-byte identical to research/dot/verification/cbs-datacenter-annual.json (blob 7420c0ec86a4e6c0fd150e8c1a0f03c67734a93d). Statistics Netherlands, nine annual observations, 2017–2025; grid electricity delivered to enterprises whose principal activity is data centres. 2025 is provisional. The source spreadsheet is not copied.
- CSO: atlas/samples/cso-datacenter-selected.json (blob 4d5315a9842f8e681f478817de6cd5e5ee473a0f) selects only two annual totals, 2024 and 2025, explicitly reported in research/dot/reports/compute-electricity-followup.md (blob d3d008dd59386ab65cc4906f66cd7506d09a6eb1). Central Statistics Office Ireland, metered electricity of classified data centres. This is not the complete 2015–2025 annual table. Release date and flags are unspecified in this selected sample; no inference that the values are final. Use published annual values rather than summing rounded quarters.

Both samples preserve attribution, license and source links based on Dot's documented research. They are private research fixtures, not a publication approval. No independently repeated upstream retrieval or source-license review was performed here. The scopes differ and cannot be treated as a single comparable global metric. IEA restricted Annex rows and TOP500 figures are not imported.

## Checks
Run node --test atlas/test_compute.mjs. Actual local Node.js 22.16.0 execution passed 10/10 (8 synthetic checks and 2 exact pinned research fixture checks). Local hashes matched GitHub for both fixtures, compute.mjs (854384fde2377d4528f8d26df2772922a21b065c), test_compute.mjs (2bf690c4a714f2b181d0e14597145bed6ac063ae), compute.html (c99eba3aba81eea11193f39428fdb25720899f66) and compute-ui.mjs (874f9ff8477ebb4b0305adbb59806040af18655f). UI module passed node --check; actual browser execution not tested. No main modifications, paid APIs, public deployment or full regression suite execution.

The model rejects unsupported geography/scope-kind combinations, invalid numeric values, duplicate years and missing required attribution. It retains zero, null and provisional markers, breaks chart lines at missing or omitted years, and computes endpoint change only within each source series. This is an allowlisted sample consumer, not a general-purpose connector or authenticated source validator.

Observed endpoint arithmetic on the copied fixtures: CBS 2017–2025 +242.8571% (includes provisional 2025); CSO 2024–2025 +9.8953% (release flags unspecified). Different periods and definitions; do not compare growth as a country ranking.

Next: validate additional national annual sources with comparable scope tags; build a versioned aggregate manifest, integrate it into the atlas as an independent optional layer, and run browser verification on the local deployment. Preserve distinct source definitions and explicit missingness.

## Shared versioned catalog and map association

The private catalog compute-national-2026-12-07-v1 in atlas/compute-catalog.mjs pins both sample file paths, exact byte sizes and SHA-256 digests to research revision 8f27cd54c1abfc88f759e76dd22d65c414aea7ec. Both consumers now load only those files through the same bounded streaming reader (redirects rejected). All entries must validate before publishing a catalog to either UI. Update the version and hashes together when reviewing a new data release. This is a trusted-code allowlist, not a signed upstream dataset or publication approval.

World Command displays a separate national-series dossier for a selected territory only when its ISO3 code is unique in the loaded boundaries and the selected properties belong to that feature. It preserves the independent latest year, release flag, source attribution and scope. No polygon area statistics, automatic geography equivalence, cross-series ranking, interpolation or compute throughput estimate. Absence of a sample is explicitly not zero.

Actual local Node.js 22.16.0 execution: 7/7 tests passed (node --test test_compute_catalog.mjs in the isolated atlas directory). Exact fixture Git blobs matched repository bytes; new module and test blobs matched tested copies: 0a199db3b06d338ebffabf75d0d9b918b2de6ecb and 8466ab8a441d77eb9aee014d36dd8db07f4018cc. Tests used real pinned sample bytes via a local fetch adapter plus synthetic corruption and association cases. Updated UI scripts parsed in a JavaScript isolate after removing static imports; literal World Command DOM IDs checked. Browser execution, actual map selection against real bundles and full regression suite not tested. No upstream calls, paid APIs, main modification or public deployment.

## Offline real-browser smoke check

On 2026-12-07, Chromium 144.0.7559.96 executed the actual Compute Intelligence HTML, rendering module and historical arithmetic module in an isolated offline about:blank document. The test removes the original script entry tag and adapts the two module imports to data modules; it injects the catalog at the loading boundary. Before injection, the unchanged actual catalog loader ran in Node.js 22.16.0 with a local-file Response adapter, including byte-size and SHA-256 verification of both real pinned fixtures. The failure case substitutes a deliberate catalog rejection. No website navigation, browser network fetch, WebGL or full world bundle was tested. This is a DOM/SVG browser smoke test, not end-to-end URL integration.

Both cases passed: (1) independent national panels, 5,664 and 7,663 GWh, 9 and 2 annual table rows, SVG point counts and nonzero layout heights, source credits, provisional/unspecified release flags and no page errors; (2) rejected catalog displays error and no national panels. Actual executed script Git blob 3fcc3a0c1c8cde5e3dcd95c9fe0fe3df01e871bc. Local input blobs matched repository versions: compute-catalog.mjs 0a199db3b06d338ebffabf75d0d9b918b2de6ecb, compute.mjs 854384fde2377d4528f8d26df2772922a21b065c, compute-ui.mjs 08f050349d42c16d3a15519e8bf799eb0f16c38c, compute.html c99eba3aba81eea11193f39428fdb25720899f66, CBS fixture 7420c0ec86a4e6c0fd150e8c1a0f03c67734a93d, CSO fixture 4d5315a9842f8e681f478817de6cd5e5ee473a0f.

Optional developer-only reproduction, with Python Playwright, Node.js 22+ and an already installed Chromium:

    python3 scripts/browser_smoke_compute.py --chromium /usr/bin/chromium

No Playwright dependency is imposed on the platform or normal checker; the optional smoke script fails if prerequisites are missing. It must not be used as evidence that the actual HTTP origin or in-browser secure-context catalog validation works. Direct Git access from the isolated runtime was unavailable (DNS resolution failed); GitHub connector reads and local retained files were used. A full checkout, full regression run and browser navigation remain separate gates. No paid calls, deployment, or main/research branch modification.
