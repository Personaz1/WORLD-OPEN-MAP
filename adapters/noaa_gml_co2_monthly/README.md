# NOAA GML: one independent SDK integration

Refs #17. Base `2c080103f02f4b586459ba19a49f7214f7abca55`. The prototype establishes an independent contributor's path from a real public API capture to local structured context with **no core changes**. The acquisition was recorded separately, then reprocessed through the core's injected-transport boundary as a hash-verified replay. This first run was **not** a single in-runtime live fetch. The independent recheck below verifies the live path on the updated base.

## Source and verified scope

[NOAA ERDDAP dataset documentation and CC0-1.0 terms](https://erddap.gml.noaa.gov/erddap/info/greenhouse_gases_co2_trends_monthly_global/index.html). The API returns monthly global marine-surface dry-air CO₂ mole fraction, not national emissions or solely the Mauna Loa station. NOAA provides both monthly average and seasonally adjusted trend; this adapter handles only `average` and `average_unc`. The first-of-month timestamp labels the month, not an instantaneous observation or publication date. January 2024: **422.2 µmol/mol**, reported uncertainty field **0.14 µmol/mol**; this code does not reinterpret an uncertainty as a confidence interval. The listing declares global scope, monthly averaging and coverage from 1979; no SLA or numeric service quota was established, and recent values may be revised.

The scoped HTTPS CSV request was keyless and without fees: HTTP 200, 91 bytes, SHA-256 `04a446d069b66f0b410970a48a378151531dcba6bcfb7d4e9d552b928f03f933`. Exact URL and actual start/completion in `capture.json`. Provider-supplied HTTP Last-Modified is retained but not treated as original publication. Capture bounds: allowlisted one URL, no redirects or retries, read at most 4,097 bytes and reject over 4 KiB, 15-second socket timeout. The only redistributed data is this attributed CC0 fixture. Citation: Lan, X., Tans, P. and K.W. Thoning, *Trends in globally-averaged CO₂ determined from NOAA Global Monitoring Laboratory measurements*, version 2026-12 (month downloaded), [DOI](https://doi.org/10.15138/9N0H-ZH07).

## What the contributor had to do

Six operational steps, excluding repo reading, issue/PR and regression tests: (1) verify terms and make the bounded GET; (2) add the manifest and parser; (3) discover the manifest using the registry and explicitly import the reviewed parser as the SDK expects; (4) pass the recorded capture and scoped source review to `run_adapter`, which uses the existing admission and typed SDK validation; (5) verify `RawStore.get` and make an `EvidenceIndex` from publication-gated records; (6) reopen using the repo's native query CLI. No custom registry, validator, index or context implementation. The review file is the contributor's narrow, evidence-backed assessment for this one historical replay, **not** a maintainer authorization or a reusable production credential. The recorded review date used for replay intentionally does not waive freshness for live requests.

```sh
P=adapters/noaa_gml_co2_monthly
W=$(mktemp -d)
python3 "$P/replay.py" "$W/state"
python3 core/query_evidence.py "$W/state/evidence.sqlite" \
  --question 'What was the 2024-01 monthly CO2 value?' \
  --tag noaa_gml_co2_monthly --as-of 2026-12-22T23:38:46.184090+00:00
python3 -m unittest discover -s "$P" -v
python3 -m unittest discover -s core -q
```

Actual native CLI result: one cited evidence record at capture completion, zero one microsecond before it. This is not a claim that the value was unknown in 2024. The SDK does not auto-import source code; that separation is useful, but the SDK docs lag the current runtime/index interfaces. On the original base, one limitation applied to live runs: the runtime requires `retrieved_at` before invoking the network callback, and the callback returns just bytes. No exact post-transfer timestamp was available in that version. See #17 for the original reproduction. No deployment or paid infrastructure. Revert the adapter-directory commit to roll back.

## Independent live recheck on current main

Tested with Python 3.12.16 on base `82afc220cabbace2f6d117e9b2c168426798f0b9`, which provides a native post-fetch clock. This is a new bounded HTTP GET inside `run_adapter`, not fixture reuse. The runtime default clock ran after the body read and before the parser. The actual native CLI was run in two processes with adjacent cutoffs: **0** records 1 µs before retrieval and **1** exactly at retrieval. HTTP 200; raw bytes persisted and read back with the same SHA-256 as both transport and indexed context. The publisher returned 422.2 µmol/mol, uncertainty field 0.14. See `live-result.json` for the recorded evidence and UTC timestamps.

```sh
P=adapters/noaa_gml_co2_monthly
W=$(mktemp -d)
python3 "$P/live.py" "$W/state" "$P/live-review.json"
python3 -m unittest discover -s "$P" -v  # 2 passed
python3 -m unittest discover -s core -q # 147 passed
```

The example review is for this exact date, endpoint and workload, not production admission. Core enforces real-time review freshness; renew a stale review after independent validation, never by altering timestamps. The trusted callback remains responsible for the HTTP allowlist, refusing redirects, status, content type, limits and endpoint identity. Core does not independently authenticate the remote response or the reviewer. No core modification or external fork was used for this recheck.
