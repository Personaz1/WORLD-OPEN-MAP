# Dot integration handoff — 2026-12-06

Research PR #2, task #3. The pilot export contract was inspected directly in research/dot/scripts/export_pilot.py and mapping() in ingest_pilot.py. Foundation does not modify the research branch or copy the raw datasets into Git.

## Local verification gate
After generating a bundle with Dot's exporter, run:
    python3 core/pilot_bundle.py /path/to/private/bundle
    python3 -m unittest discover -s core -p 'test_pilot_bundle.py' -v

Eight synthetic tests passed locally. The two committed blobs match the tested files by Git SHA. The validator checks the research-only marker, expected layer set and paths, bounded uncompressed reads, SHA-256, byte/record counts, GeoJSON collection shape and crosswalk checksum. It does not certify geometric validity, all record semantics, source authenticity, gzip artifacts, license or public-release permission. No real full bundle was available in this chat; no end-to-end live import was executed. Keep bundles outside a public document root.

## Integration choices
Use the five-layer export as the initial private UI input; no new fetcher for those five sources until the pilot code can be evaluated and reused. Candidate 1:110m rendering geometry and 1:50m linking reference are separate; statistical units do not imply sovereignty. Do not silently discard unmatched values or join by country name. Preserve source/period/units and attribution metadata.

Dot reports five successful full requests, 36,784,664 bytes, warm/offline zero requests, four conditional 304 responses and an unchanged 200 for Ember. These are one-run research measurements, not independently reproduced benchmarks.

## Release blockers
- Dot's export is marked not_public_install. A checked bundle is still research-only.
- The snapshot ID currently depends only on layer hashes, not the crosswalk. A changed mapping could overwrite the crosswalk under an unchanged snapshot path. Include crosswalk hash and format version in content identity in a future exporter revision, and coordinate migration.
- Verify private filesystem assumptions and independently validate source and mapping semantics before serving. Add a renderer smoke test and keep legacy main untouched.
- Task #3 covers the geography crosswalk, historical annual series and per-layer license evidence.
