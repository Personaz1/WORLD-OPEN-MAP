# Private atlas bundle identity v2 — 2026-12-07

Implements the descriptor proposed by Dot in research/dot/reports/atlas-handoff.md, as a separate foundation migration. Existing research exporter, v1 manifest and v1 consumers are unchanged.

## Usage (private scratch only)
From a foundation checkout:

    python3 core/bundle_v2.py verify /path/to/private/bundle-v1
    python3 core/bundle_v2.py migrate /path/to/private/bundle-v1 /path/to/private/new-bundle-v2
    python3 core/bundle_v2.py verify /path/to/private/new-bundle-v2
    python3 -m unittest discover -s core -p 'test_bundle_v2.py' -v

Destination must not exist, must be outside the input bundle, and must have an existing parent directory. No source or output data are committed. The v2 result retains not_public_install=true. The atlas now uses a shared v1/v2 client reader. Its logic has been unit-tested; actual browser execution remains a release gate.

## Content contract

A descriptor has format civilization-os-research-static-v2, exactly five named layers, each with media_type, plain_sha256 and gzip_sha256, and crosswalk_sha256. The full SHA-256 of compact recursively key-sorted UTF-8 JSON (no newline) is the v2 snapshot ID. Data paths live under snapshots/<id>/. Manifest contains content_descriptor plus the existing per-layer metadata. The descriptor identifies asset bytes, not source authenticity, legal rights, or a retrieval run. Freshness metadata may differ between runs sharing content identity. The crosswalk is the existing v1 diagnostic crosswalk, not the separate Dot 1:50m candidate sidecar; no geographic interpretation changes.

Migration verifies v1 layer-only identity, exact paths, bounded byte reads, SHA-256, byte/record counts, gzip/plain equivalence, crosswalk JSON and private marker. It creates a new directory exclusively, writes artifacts and then the manifest, verifies the output, and does not modify the source. It is an offline migration, not an ingestion scheduler. Crash recovery and concurrent hostile filesystem modification are outside the current trusted-local-directory design; it is not a production atomic object-store publisher.

## Verification

Python 3.13.5: 10 actual unittest cases passed locally, including roundtrip, crosswalk and gzip identity changes, bad hash, inconsistent compressed bytes, destination collision, path mismatch, changed descriptor, public marker rejection and nested output rejection. Git blobs match the tested files:
- core/bundle_v2.py: bb48ce6d2191b0a07ededaa987442d82a7c1661c
- core/test_bundle_v2.py: 615761d3b7ea91fdd7885c4a3a5b309485b0a220

Fixtures are synthetic. Real Dot full bundle, actual browser v2 loading, geometry semantics, upstream source authenticity and public release have not been independently verified. No paid API or network request is required by this migration.

## Next gate

Add a v2-aware client reader with matching canonical descriptor checks and real browser smoke tests. Run a private integration replay with pinned research and foundation revisions. Do not silently reinterpret v1 or replace its crosswalk with another geometry scope.

## Client integration — 2026-12-07

`atlas/bundle.mjs` verifies both formats, exact paths, unique directory entries, bounded bytes, SHA-256, record counts, the v1 layer-only identity, and the v2 descriptor including both encodings and crosswalk. v2 requires all gzip files but only parses the plain files; gzip/plain decompression equivalence is checked by Python, not the browser reader. Browser JSON.parse does not reject duplicate JSON object keys as Python does; use the Python verifier first. Web Crypto requires a secure context, including supported loopback origins. Integrity checks do not prove source authenticity, semantic accuracy or publication rights. The private-only flag remains mandatory. No remote API calls are added.

Actual Node.js 22.16.0 execution: 11/11 synthetic tests passed with `node --test atlas/test_bundle.mjs`. Committed blobs match the locally tested module and suite. An additional independently assembled Python 3.13.5 synthetic v2 fixture passed the JavaScript reader with identical descriptor ID fd45c184e6df6f28803d87cf2152eb2a8ba35290867a240b524c239c8cf40092. This checks cross-language canonicalization, not a full live exporter run. The old test_logic.cjs entry point delegates to the new bundle and temporal module suites; that combined wrapper was not independently run this iteration. No real browser or full Dot bundle has been tested. 

## Reproducible private integration run (Hermes / local operator)

From an existing repository checkout, with a clean private working area and no merge required:

```sh
umask 077
git fetch origin civilization-os/foundation research/dot
base=$(mktemp -d)
git worktree add --detach "$base/platform" origin/civilization-os/foundation
git worktree add --detach "$base/research" 9a49001d52b7b1691a7ea087138e4bac4d7631ef
mkdir "$base/private"
git -C "$base/platform" rev-parse HEAD
git -C "$base/research" rev-parse HEAD
cd "$base/research"
python3 research/dot/scripts/ingest_pilot.py --cache "$base/private/cache" --report "$base/private/report.json"
python3 research/dot/scripts/export_pilot.py --cache "$base/private/cache" --report "$base/private/report.json" --out "$base/private/v1"
python3 research/dot/scripts/verify_private_atlas.py --bundle "$base/private/v1"
cd "$base/platform"
python3 core/bundle_v2.py migrate "$base/private/v1" "$base/private/v2"
python3 core/bundle_v2.py verify "$base/private/v2"
python3 -m unittest discover -s core -v
node --test atlas/test_*.mjs
python3 -m http.server 8123 --bind 127.0.0.1
```

This recipe has not been executed end-to-end in this chat. The initial fetch and pilot download use the network; reuse an already validated private cache and offline report if available. Do not copy private files into either worktree. Navigate to http://127.0.0.1:8123/atlas/ and select the v1 then v2 directory. Record both snapshot IDs and counts, screenshot flat/globe modes, verify switching overlays and selecting territories, check browser console and missing-data behavior, and ensure the import of deliberately corrupted copies is rejected. Capture timing, memory and browser/version; do not claim a public deployment. No paid endpoints, no main modifications, and no credentials required for the pilot. Review port conflicts and worktree cleanup locally.
