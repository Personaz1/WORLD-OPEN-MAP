# Bounded Pleiades ZIP member streaming (Issue #5)

[Preferred format, attribution and pinned v4.1 provenance](pleiades-attribution.md) · [run evidence](../verification/pleiades-zip-results.json). The 286.6 MB publisher archive was **not fetched**. The tested small local ZIP was constructed from six complete, authorized v4.1 JSON records fetched independently in Issue #4; no raw archive, output rows or full record bodies are tracked in Git.

## Guardrails and semantics

- Classic single-disk ZIP only. Verify supplied SHA-256 of exact archive before processing payload. Bound the central directory size/count and check each central header before Python allocates its index. Reject Windows/absolute/traversal/control names, dup paths/IDs, symlinks/nonregular entries, encrypted entries and unsupported member compression. No `extract` or `extractall`, no member name interpreted as a filesystem destination. CRC, decoded length and JSON/member ID must agree. Fixture schema is pinned, and a future publisher archive layout needs an explicit compatibility check.
- Defaults: 384 MiB archive, 24 MiB central directory, 55,000 central entries, 1,000 candidate JSON reads, 8 MiB per expanded place and 64 MiB total declared expansion charged as scanned (failed records consume budget). Parse one member at a time; stream projected NDJSON into a newly staged location then publish that location. Raising limits may cost time/RAM/disk, and only the reader's hard ceilings are accepted. Budget stops and corrupt records are preserved in diagnostics. An unsafe index or mismatch rejects the archive rather than writing a new successful result.
- Optional bounding box `W S E N` tests inclusive **representative bbox intersection**, or uses a labelled representative-point candidate when no bbox exists. Antimeridian wraps are explicit. This is a coarse source footprint test, never a proof of the historically exact location. Unlocated records stay in a separate labelled class in the output, not dropped and not assigned coordinates/countries. Original location geometries, uncertain points, per-resource credits, signed date bounds and attestations remain under the Issue #4 projection.
- `whole_input_scan_completed=true` only means the verified local input's recognized member set was entirely validated. `region_completeness_claim=false` even then: a local subset, uncertified archive membership and publisher incompleteness make a regional census claim unsupported. Controlled partial output returns exit 2; use the manifest flag before consumption. The CLI never alters the existing atlas exporter, history layer or UI.

## What was executed

Small classic ZIP: **36,723 bytes** in the measured local environment. A private region test over six pinned records, W=5 S=35 E=30 N=51, scanned 6/6 and charged **265,847 expanded bytes**, 4 bbox candidates + 2 unlocated; no completeness claim. A second run with `--max-members 2` scanned 2/6 and correctly returned 2, retaining the already validated records while marking summary partial. Offline unit tests exercised candidate/partial, central size/count mismatch, traversal-name validation, symlink rejection, checksum mismatch, member and cumulative expansion limits, corrupt JSON and wrong place ID, dateline bbox and attribution/time bounds.

```sh
python3 research/dot/scripts/test_issue5.py -v

# After private input preparation and approval of its exact bytes:
umask 077
sha=$(shasum -a 256 "$zip" | cut -d ' ' -f 1)
python3 research/dot/scripts/read_pleiades_zip.py --archive "$zip" --sha256 "$sha" \
  --bbox 5 35 30 51 --out "$tmp/private-scan"
```

For reproducible local testing use `fetch_pleiades_sample.py` from Issue #4, then write a local ZIP (DEFLATE) from the six verified raw JSON files at prefix `pilot-v4.1/data/json/`, followed by each ID's first four digits as individual path components, then `ID.json`. The recorded archive hash is of the exact measured ZIP, not the official publisher's hash; a locally rebuilt ZIP may differ by timestamp/packing library. Use a separate output directory for a bounded partial repetition. Do not self-compute a supposed publisher checksum and treat it as trust proof. For a full official input, independently verify release provenance and the publisher checksum where available before pinning verified local SHA-256.

**Public-release blockers:** full archive/layout is untested with this reader, genuine completeness not established, and the published layer would still need verified record-level rights and exact creator/contributor credit (including unresolved display names), persistent URIs and change/uncertainty labels. [Pleiades licence and credits](https://pleiades.stoa.org/help/how-to-cite-pleiades). CC BY 3.0 source data is not a licence for optional third-party media. No release approval, no publisher ZIP shared in this PR.
