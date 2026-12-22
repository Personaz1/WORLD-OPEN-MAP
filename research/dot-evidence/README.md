# Independent contribution pilot: atlas cache cutoff

Issue #10 tracks this single correction. Baseline: `cf332cc55815d32deaa01c7a65bb854d79094a91`, the head of `civilization-os/evidence-context` examined on 2026-12-22. No schema, renderer, production ingestion, CI or external publication changes.

## Reproduced defect and correction

On the base revision, the CLI below returns **10 records**, despite the file's declared fetch time of 2026-12-05 03:16:22 UTC. The adapter assigned an earlier caller-supplied time to the entire derived artifact and the compiler trusted it. With this fix the same CLI exits **2**, emits no JSON, and reports that availability precedes the declared fetch time. A cutoff and an availability instant after the declared fetch still return 10 records with the documented example. The comparison uses timezone-aware instants, not lexical string ordering.

```sh
python3 core/atlas_context.py data/wb.json --country ESP \
  --available-at 2026-01-01T00:00:00Z --as-of 2026-02-01T00:00:00Z \
  --question 'What was available?'
```

This is a sanity bound, not a proof of availability. The timestamp is metadata from a derived cache; it is not an authenticated publication date and need not equal the original API retrieval time of every row. The cache hash does not identify any original HTTP payload. For historical evaluation, use archived responses or authenticated, dated artifacts and keep upstream update, actual availability and observation period separate. Roll back by reverting the PR commit; there are no migrations or generated caches to undo.

## Real verification: a value disagrees

`python3 research/dot-evidence/check_wdi_atlas.py` compares the checked-in value with one current World Bank Indicators v2 response scoped to **WDI source 2 / ESP / SP.POP.TOTL / 2024**. HTTP 200, one record, 283 bytes; two keyless requests returned identical response hashes. The atlas cache has **48,848,840** and the current API reports **48,873,996** (+25,156 people). The API reports a source-wide last update of 2026-12-16. That is not the first publication date of this row. The older source response is not available in this cache; attributing the difference to a specific upstream revision or proving why the values differ requires the older response. The script intentionally exits 1 on a valid mismatch, rather than silently making the result green. See the [dated receipt](wdi-atlas-result.json); it contains only the relevant values and provenance, not the raw response.

- **Semantics**: annual midyear de facto population estimate in persons; WDI economy identifiers. Coverage varies by economy and year; the verified workload is one economy and one year, not global validation. Updates can revise older years. No publication schedule or guaranteed numeric HTTP quota was established by this check.
- **Access**: [official API documentation](https://datahelpdesk.worldbank.org/knowledgebase/articles/898581-api-basic-call-structures). No registration, key, charge or paid fallback for the observed workload. One request per invocation, no retry/redirect, 16 KiB response cap and socket timeout. Not a throughput test or approval to bulk crawl.
- **Reuse**: [series metadata names CC BY 4.0](https://databank.worldbank.org/metadataglossary/world-development-indicators/series/SP.POP.TOTL); see the [World Bank's additional terms and attribution](https://data.worldbank.org/summary-terms-of-use). Rights for this value do not generalize to every WDI indicator or upstream data provider. The cache was not refreshed or overwritten.

## Registry audit

`python3 scripts/audit_registry.py` on the pinned base: 474 registry records, 454 exact URL strings, 351 portals, 51 bulk resources, 34 API-typed entries, 36 reports and 2 maps. Of the 34 API entries, 27 are described as both free and keyless. Across all records, 473 have `verified=true` yet 74 have the literal license label `unknown`; none count as formally admitted based on that audit. These are catalogue claims, not independently established access or rights. One WDI workload was checked above; this is not a per-row access audit. The old PR #2 inventory (1,491 discovery records plus a separate series list) is not deployed in the base registry and must not be added to the 474 as working sources. See [registry-baseline.json](registry-baseline.json).

Recommended workflow: count distinct workload keys (publisher, dataset and endpoint or asset, scope, auth class); attach separately dated evidence for data access, free operation, terms and redistribution. Start from known rights and audited workload sizes, not the legacy boolean. Public review should track discovery, access, validation, admission and publication independently.

## First comparative scan

[Landscape and standards](landscape.md): Data Commons is the closest comparator for unified statistical evidence and already exposes provenance facets and SDMX. The defensible question is not whether this project is unique; it is whether a small, independent contributor can add a rights-checked source and let a second agent reproduce mixed-format, as-of context with materially fewer unsupported citations. This PR tests one failure mode and the GitHub submission path, not that broader hypothesis.

## Agent doorway and verification

Read the branch-specific plan, operating contract, skill, contribution guide, context docs and core. Checked open issues and PRs, then reserved the uncovered defect in issue #10 before editing. The older README section of AGENTS.md is still atlas-first; its final priority block and DEVELOPMENT_PLAN.md point to evidence infrastructure. No GitHub PR template, CI workflow or task ledger was found at the audited revision. As an authorized contributor I could create an Issue in the private repository; this cannot establish public access, an outside fork path or maintainer review time. Do not count this submission as an accepted review.

Local baseline: Python 3.12.16 and Node 24.24.0, stdlib/SQLite and no model calls. The branch diff from `e1d8ef9` touched 10 files and added the context/atlas modules, tests and instructions, not new dependencies. `python3 -m unittest discover -s core -v`: **122 passed on base**. `python3 scripts/check_atlas.py`: **158/158 stages on base and patched** (125 core tests after the change) (122 core, 19 Python scripts, 355 Node module and 20 legacy tests, plus assets/syntax). The focused regression suite passes 4 tests, including the real cache, timezone equality in differing offsets and rejecting naive timestamps. An offline browser smoke was attempted via the documented Chromium command; the system wrapper has no Chromium binary. No browser rendering success or public alpha readiness is claimed.
