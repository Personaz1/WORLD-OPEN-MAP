# World systems research relations

[Machine-readable contracts](relations.json) · [Verification](../verification/world-systems-results.json) · [Methods and safe interpretation](../reports/world-systems.md). Four tested relation kinds, one entirely hypothetical accounting example. No UI, simulation engine, live target data, or universal civilization score.

- Cross-layer energy/person: only selected publisher economies and same annual scope/year; this is generation, not consumption or quality of access.
- WDI internet/urban pair: descriptive independent percentages, not a joined household survey.
- Goods exports: two reporter-direction aggregate USD edges validated, raw values withheld. Customs IDs are not sovereign polygon IDs.
- Electricity: observed physical vs scheduled commercial underlying series remain separate. Historical two-hour boundary in GMT, not live routing. Missing timestamps never assumed zero.

Three attributed, minimal transformed fixtures in `samples/`. They are not engine defaults or permission to expose the upstream raw sources. Do not copy private responses or treat the Comtrade verifier as an API for redistributing data.

## Reproduce privately

Use the approved private replay recipes referenced in [atlas handoff](../reports/atlas-handoff.md), [global population](../history/global-demography.md) and [six indicators](../history/wdi-indicators.md). Run:

```sh
umask 077
python3 research/dot/scripts/test_issue7.py -v

# Existing SHA-pinned audited private snapshots only; do not commit these directories.
python3 research/dot/scripts/verify_world_systems.py \
  --pilot-cache "$private/pilot-cache" --pilot-report "$private/pilot-report.json" \
  --population "$private/world-bank" --wdi-six "$private/wdi-six" \
  --flows "$private/flow-captures" --out "$private/relations-check" --capture-flows
```

Pilot report/cache must contain the 2024 Ember normalized energy record from Issue #2 or its compatible later release. The other paths refer to the uncommitted outputs of `fetch_global_demography.py` and `fetch_wdi_indicators.py`. A fresh source revision may change figures. For frozen replay, omit `--capture-flows` and reuse the audited private flow capture manifest and bytes. Capture uses at most four bounded calls in one pass, sequentially and without an automatic retry after a Comtrade 429; a recorded 429 is not lack of bilateral trade. It makes no scheduled task. Tool never serializes a Comtrade dollar amount to the verification output.
