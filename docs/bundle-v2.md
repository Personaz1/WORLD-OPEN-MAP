# Private atlas bundle identity v2 — 2026-12-07

Implements the descriptor proposed by Dot in research/dot/reports/atlas-handoff.md, as a separate foundation migration. Existing research exporter, v1 manifest and v1 consumers are unchanged.

## Usage (private scratch only)
From a foundation checkout:

    python3 core/bundle_v2.py verify /path/to/private/bundle-v1
    python3 core/bundle_v2.py migrate /path/to/private/bundle-v1 /path/to/private/new-bundle-v2
    python3 core/bundle_v2.py verify /path/to/private/new-bundle-v2
    python3 -m unittest discover -s core -p 'test_bundle_v2.py' -v

Destination must not exist, must be outside the input bundle, and must have an existing parent directory. No source or output data are committed. The v2 result retains not_public_install=true. Until the atlas gains a verified v2 reader, keep loading v1 in the browser.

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
