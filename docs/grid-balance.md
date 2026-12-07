# Energy Balance Engine — 2026-12-07

## Hypothetical annual accounting

The Energy scenarios page now contains an independent annual accounting form. Its seven inputs are explicitly compatible TWh/year quantities for one accounting boundary and year: generation excluding storage discharge, gross imports, gross exports, final demand excluding storage charging and losses, losses, storage charge and storage discharge. Supply = generation + imports + discharge; uses = final demand + exports + losses + charge; residual = supply - uses. All inputs are nonnegative finite numbers or explicit nulls. Any null makes totals and residual unavailable. Zero must be explicitly entered. Avoid double-counting storage and losses in source totals. No integration with observed annual data, dispatch, transmission topology, feasibility or adequacy model. An accounting surplus is not spare capacity.

## Historical hourly aggregate diagnostic

historicalBalance accepts already normalized historical rows for a single named regional scope and raw series, with periodEnd in strict UTC hour-end form YYYY-MM-DDTHH:00:00Z, generationMW, demandMW and totalInterchangeMW. Explicit null means missing. Following Dot's EIA-930 report (research revision 8f27cd54c1abfc88f759e76dd22d65c414aea7ec, research/dot/reports/grid-balance-followup.md), positive total interchange is net export; normalize net import as its negative. Every hour-ending timestamp represents the preceding one-hour interval. Use complete UTC days, no more than 366 days. Integration assumes the values represent one-hour average MW and sums their numerical values as MWh. Only joint complete intervals enter partial sums; omitted hours and incomplete returned rows are counted separately. Full-period totals are withheld unless coverage is 100%. Duplicate timestamps, mixed region/variant, invalid UTC and nonfinite numbers are rejected. Raw signed values are retained rather than clamped. No net-to-gross decomposition, imputation or hidden extrapolation.

Source: U.S. Energy Information Administration, Form EIA-930, https://www.eia.gov/electricity/930-content/about.html. Dot tested a CSV prefix only, not the complete historical archive; do not infer full coverage or actual regional totals. The historical diagnostic is not yet wired to CSV ingestion or the browser UI. This function is a normalized-input accounting helper; it does not authenticate source identity, region classification or actual measurement semantics. Future connector must validate those constraints and retain exact release digest, period, attribution, region and variant. Use historical regional aggregates only, not real-time operational monitoring or asset-level mapping. EIA demand may be derived from generation and interchange, so zero residual is not independent validation.

## Verification

Actual local Node.js v22.16.0 execution: 11/11 synthetic tests passed (node --test test_grid_balance.mjs in isolated directory). Reproduce from repository root with node --test atlas/test_grid_balance.mjs. Tested Git blob hashes matched committed files: grid-balance.mjs 65f770db9d689e1cdac744054dc4842483b31fcd, test_grid_balance.mjs 4c308db73798060524944af20903e30639f58ebb. The two updated UI files were checked by parsing JavaScript with static imports stripped and checking 16 literal or generated DOM IDs. No browser execution, full regression suite, real historical CSV import, independent upstream verification, paid APIs or main/research branch changes. 

Next: private, bounded historical regional export with source metadata and exact digest; independently reproduce normalized input and coverage; then integrate historical energy aggregates alongside the separate annual scenario. Do not mix the two accounting definitions.

## Private US48 archive adapter — 2026-12-07

The official EIA-930 methodology (https://www.eia.gov/electricity/930-content/about.html) distinguishes the downloadable balancing-authority balance files from publisher-produced regional and Lower 48 aggregates. Do not group those files by Region and treat the result as an official regional aggregate. API reference: https://www.eia.gov/opendata/documentation.php and https://www.eia.gov/opendata/browser/electricity/rto/region-data.

core/eia_archive.py is a deliberately bounded **candidate** offline adapter for a saved single API response from electricity/rto/region-data/data. It accepts only US48, NG/D/TI, hourly frequency, megawatthours, and a complete response page (response.total equals row count). It does not retrieve the source, retain request credentials, sum balancing authorities, or authenticate the response. A trusted operator must verify the actual API response contract, UTC hour-label semantics, and interchange sign before using real captures. The source_verified flag remains false. The specific response schema and availability of all three series for US48 were not independently verified against a live response.

The input limit is 8 MiB and the window is 1–31 UTC days within 2024–2025. The end day is exclusive. No recent or operational feed is accepted. TI is inverted under the documented EIA net-export sign convention. All three values must be present for each of the 24 hours before any daily total is emitted. Missing hours remain visible in coverage counts; no partial totals or hourly rows are exported. Source bytes and SHA-256 are retained as provenance metadata; they are not evidence of origin. Output is private-only and refuses to overwrite an existing file.

After verifying an actual historical capture and its time convention independently, run from the repository root in a private scratch directory:

    umask 077
    python3 core/eia_archive.py /private/capture.json /private/daily.json --start 2024-01-01 --end 2024-01-02 --convention hour_end_utc

The convention above is illustrative, not a confirmed API setting. Select hour_start_utc or hour_end_utc based on verified source documentation. Do not commit the input or output. The CLI has no network access code and does not request or need an API key.

Verification: actual local Python unittest execution, 10/10 synthetic tests passed (python -m unittest -v in the isolated test directory). Reproduce with python3 -m unittest discover -s core -p test_eia_archive.py -v. Git blobs matched tested copies: eia_archive.py b7fd3471a94efdd13200871d70eebf2a35ec8b1e, test_eia_archive.py 4480eb6d19b3aa02187d3c3329ab8645696c42e9. No actual historical data capture, browser integration, full regression suite, public publication or upstream API call was performed. No paid APIs or main/research branch changes.

Next gate: independently validate the saved official aggregate response, confirm semantics, and compare daily totals with the published EIA aggregate before admitting a historical dataset. Keep the candidate output out of the atlas until this gate passes.
