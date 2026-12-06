# Private atlas handoff for Hermes or a local runner

**Issue #4.** Do not run these commands against production, commit the output, or publish the bundle. This is a private ingestion/replay handoff, not UI wiring or a foundation consumer. Python 3.12 and its standard library are sufficient for the checked mode. Use a private checkout with this PR, a new scratch directory outside Git and `umask 077`. Record `git rev-parse HEAD`, Python/zlib versions, raw/source digests, normalized object hashes and exact input report hash for each run. None of the tested reads requires a secret or paid API.

## Commands

From the repository root:

```sh
umask 077
tmp=$(mktemp -d)
python3 --version
git rev-parse HEAD
python3 research/dot/scripts/test_ingest_pilot.py
python3 research/dot/scripts/test_issue3.py -v
python3 research/dot/scripts/test_issue4.py -v

# For a first run: download/validate five sources.
python3 research/dot/scripts/ingest_pilot.py --cache "$tmp/cache" --report "$tmp/cold.json"
# For private replay: use the same validated cache. Does not check TTL or access the network.
python3 research/dot/scripts/ingest_pilot.py --cache "$tmp/cache" --mode offline --report "$tmp/offline.json"
python3 research/dot/scripts/export_pilot.py --cache "$tmp/cache" --report "$tmp/offline.json" --out "$tmp/bundle-v1"
python3 research/dot/scripts/verify_private_atlas.py --bundle "$tmp/bundle-v1"

# Optional, separate sidecars. Do not mix them into the v1 manifest.
python3 research/dot/scripts/build_crosswalk.py --cache "$tmp/cache" --report "$tmp/offline.json" \
  --out "$tmp/crosswalk.json" --results "$tmp/crosswalk-results.json"
python3 research/dot/scripts/fetch_global_demography.py --out "$tmp/world-bank" --first 1960 --last 2026
python3 research/dot/scripts/fetch_pleiades_sample.py --out "$tmp/pleiades" --ids 423025 579885 118731 594964 329215 930193
```

For frozen replay, transfer the original report and referenced validated `cache/objects/<normalized_sha256>.json` files through a private channel; use their original report in the export command instead of rescanning the network. A fresh offline report has a new observation timestamp even when asset hashes are unchanged. Never share unreviewed headers or credentials. Verify the SHA-256 of exact file bytes using provided tool; it checks path containment, manifest v1 ID, record counts, gzip/plain round-trip and exact crosswalk digest. If copying only validated objects with no `cache/state/`, do not request offline ingestion: go directly to exporter with the frozen report.

## Verified artifacts

This turn replayed the **existing Issue #3 local object cache offline**, zero HTTP attempts. The replay is not the independent post-TTL check. Actual private atlas: snapshot `58587db72e953dcbd80974`, 15,871,741 bytes total plain layer payload, 1,502,841 bytes with gzip across the five layers, excluding the 4,040-byte manifest and 7,287-byte crosswalk. [Per-layer sizes, hashes, versions and measured report hash](../verification/atlas-handoff-results.json). Snapshot size, maps and quake counts vary with source vintage; do not substitute these numbers for a new run.

| Artifact | Manifest/format | Expected contents |
|---|---|---|
| Five-layer atlas | `civilization-os-research-static-v1` | `manifest.json`, five GeoJSON/JSON assets and their gzip mirrors, pilot diagnostic crosswalk. Each entry has source, rights URL and digest. |
| Separate versioned crosswalk | `civilization_os_crosswalk_v1` | Candidate 1:50m joins, 1:110m overview stays, exact/non-exact distinct; exporter v1 does not consume this sidecar automatically. |
| Private demography | `civilization_os_wdi_annual_series_v1`, `civilization_os_wdi_annual_provenance_v1` | 7,635,100-byte economy JSON, 1,783,333-byte aggregate JSON, roster and coverage counts; exact hashes and attribution in [results](../verification/global-demography-results.json). |
| Private Pleiades | `civilization_os_pleiades_private_sample_v1` | 73,866-byte six-place projection with credits, dates and nullable geography; [release URI, licence and hashes](../verification/pleiades-results.json). Does not replace v1 legacy CSV history layer. |

[Per-layer rights review](pilot-release-review.md) governs publisher data; retain source attribution and licence notices. In particular Pleiades v1 legacy route and raw USGS partner materials are not blanket release permissions. For optional sidecars credit WDI and named data providers per [demography](../history/global-demography.md), and Pleiades plus each named creator/contributor per [attribution](../history/pleiades-attribution.md). A possible deployment should independently approve source scopes. The local bundle has no public hosting or app changes.

## Export identity proposal, not implemented

[Issue #3 exporter review](https://github.com/Personaz1/WORLD-OPEN-MAP/issues/3#issuecomment-7460553710): v1 uses a hash of the normalized layer hash map, truncated to 22 hex; changing the crosswalk without changing layers can overwrite the same v1 snapshot path. This patch verifies v1 without changing its identity, fields, output path or foundation reader. Use a fresh private output directory per independent v1 export, not a mutable shared bundle directory.

**Proposed v2:** build a canonical descriptor `{format:"civilization-os-research-static-v2",layers:{name:{media_type,plain_sha256,gzip_sha256}},crosswalk_sha256}` and choose the full SHA-256 as version-specific snapshot ID. Define canonical UTF-8 bytes with sorted object keys recursively, compact JSON separators, no BOM and no trailing newline; descriptor values are fixed ASCII literals/hashes, and the layer names are stable. Include both encodings actually served; if a future archive recompresses bytes differently, it creates a different ID. Hash exact crosswalk bytes under the chosen crosswalk version, not a path, regenerated timestamp or guessed identity. Keep fetch timestamps/freshness outside the immutable descriptor and data paths.

Migration: implement only as explicit v2 opt-in with a separate output directory and reader validation, leave v1 byte contract and known consumers in place, build under private staging, verify before atomic pointer publication, and never overwrite a v2 snapshot prefix unless storage bytes match. No implementation here of v2 or the foundation consumer. The new verifier rejects unknown formats and tests a changed crosswalk even when the legacy v1 layer-only identity still matches.
