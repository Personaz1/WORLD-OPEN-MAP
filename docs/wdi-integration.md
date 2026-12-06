# Annual population integration — 2026-12-06

The foundation reader consumes the current Dot export contract, inspected in research/dot/scripts/fetch_annual_series.py at blob 783cc6902a54ec9c392a0e7262d1e842d6a9bd11. Source 2, SP.POP.TOTL, schema civilization_os_wdi_annual_series_v1.

## Local usage
After generating a private export using Dot's script:
    python3 core/wdi_series.py /path/to/private/wdi ESP
    python3 -m unittest discover -s core -p 'test_wdi_series.py' -v

The CLI emits a timeline for a source-native economy code, preserving numerical zero, explicit reported nulls, omitted response years and flagged forecasts. It checks normalized data and archived retrieval provenance hashes, scope, revision, count, units, keys, observation semantics and omitted-year metadata. No geographic equivalence is inferred.

Verification: six synthetic tests ran successfully in Python 3.13.5. Both committed blobs matched local git hash-object results. No real full WDI bundle is available to this chat; no actual observations were imported. Hash checks establish internal consistency, not upstream authenticity or rights. The current reader assumes a trusted local directory, bounds input sizes and supports the existing v1 schema. It does not validate archived raw pages or independent publisher metadata. Global aggregate classification is pending Dot Issue #4.

## Next
Render population graphs and comparison without interpolating across missing years; attach attribution and revision metadata. Integrate with canonical storage only after explicit geographic identity review. Do not publish a private research export.
