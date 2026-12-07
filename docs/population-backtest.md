# Historical baseline evaluation — population

Model population-baselines-v1. Uses one already validated local global WDI SP.POP.TOTL series, including provider economy or aggregate identity, but never combines them. For training interval length k, require k+1 consecutive positive midyear de facto estimates through cutoff year c. Constant baseline: P(c). Compound baseline: P(c) × exp(h × [log(P(c)) − log(P(c−k))]/k). Neither method reads holdout values when fitting. Test horizons h=1..H; both methods are scored on the same eligible numeric positive estimates. MAE = mean absolute error in persons; MAPE = mean absolute percentage error. Exclude nulls, omitted years, forecast flags and ineligible values explicitly. Zero evaluated years yields null metrics. No interpolation or forecast flag substitution.

Same-vintage retrospective evaluation is not an as-of historical simulation: the data may have been revised after the cutoff. The growth estimate is endpoint CAGR, not a fitted structural or causal model. No prediction intervals, economic or energy calibration, out-of-vintage validation or statistical superiority claim. Real-time forecast skill requires archived vintages and multiple predeclared validation windows.

## Reproduce

    node --test atlas/test_backtest.mjs

Actual Node.js 22.16.0 execution in the isolated local runtime: 10/10 synthetic tests passed (including no holdout leakage, constant/growing/declining series, missing and flagged observations, invalid windows, duplicates and input immutability). Git blobs of the tested module and suite match exactly:
- atlas/backtest.mjs 2317a4583845e99ca588e459b7d999c71f512999
- atlas/test_backtest.mjs cb7bbbb4888abf5fd2559a42a3f3d1d0c17ea9e5

In the existing Population intelligence page, import a private global WDI export, select series A, enter the cutoff, training intervals and holdout length, and Evaluate. The complete window must fit the imported date range. The page reports both scores, counts, growth assumption, and year-by-year actual estimates and baseline projections. UI DOM ID references checked statically; real browser execution remains unverified. Dot's committed minimal population sample contains only three rows for different publisher codes, insufficient for even one contiguous training series. The full numeric global export remains outside Git; no actual historical score or new upstream retrieval is claimed in this iteration. No public release, no paid API or changes to main/research/dot.

Next: replay with the real local export, retain source vintage and metrics per test window, evaluate multiple rolling cutoffs, then introduce independently sourced annual real GDP and electricity demand with compatible geography and units. Do not use nominal USD growth or electricity access percentages as real GDP or demand.

## Rolling-origin evaluation — 2026-12-07

The rolling-backtest.mjs module calls the existing population baseline evaluator on each cutoff in an explicitly specified inclusive range, with a fixed training interval length, holdout horizon and cutoff step. A missing, nonpositive or forecast-flagged training estimate skips that window with the exact ineligible years recorded. Holdout gaps remain explicit. For each horizon separately, MAE and MAPE use the same eligible pairs for both models. Report counts alongside errors; no eligible pairs means null scores. A target year can appear in different horizon groups and must not be interpreted as independent evidence across those groups. Do not select a model or training length based solely on a test window and then report that window as independent validation. No real-time vintage isolation or prediction intervals.

Actual Node.js 22.16.0 execution: `node --test test_rolling_backtest.mjs` in the isolated local directory, 8/8 new synthetic tests passed. The existing backtest.mjs matched Git blob 2317a4583845e99ca588e459b7d999c71f512999. Committed new module and test blobs matched tested copies: eed97a2d94590e6f2e05f5b8dbac8da2c71a918b and 8427076baafe1cefe4b487f1e4ed42303594f163. From repository root run `node --test atlas/test_rolling_backtest.mjs`.

Population intelligence now provides the rolling evaluation controls and horizon-specific table, including skipped cutoffs and reasons. Literal DOM ID references checked statically; no real browser execution, full regression suite, or actual WDI backtest was run this iteration. Dot's new energy aggregate research and successful post-TTL check are documented in PR #2 at 8f27cd54c1abfc88f759e76dd22d65c414aea7ec; the new CBS series contains 9 real annual observations (2017–2025) under a specific grid-delivery scope, 2025 provisional. Not yet imported into the atlas. Do not treat those values as population observations, national total compute power or a globally comparable energy metric. No changes to main/research/dot or paid API calls.

## Offline real-browser population evaluation

Actual Chromium 144.0.7559.96 run on 2026-12-07 exposed a default-window defect: the fixed five training intervals and five holdout years do not fit shorter imported ranges. The corrected default uses training=min(5,max(2,floor(span/2))) and horizon=max(1,min(5,span-training)), where span=last-first. For fewer than four calendar states, evaluation controls are disabled with an explanation, while observation tables and charts remain available. Eligibility and model calculations are unchanged; the date range alone does not guarantee eligible observations.

Six browser cases passed after the fix: comparison with explicit nulls, omitted years and dashed forecast line; fixed and rolling evaluation; ineligible training and selection reset; feasible four-state defaults; two-state view-only mode; injected rejection and recovery. No page errors. Three synthetic WDI-shaped directories were generated and passed the actual unmodified loadGlobal checksum and schema reader in Node.js 22.16.0. Chromium used the exact HTML and UI with adapted data-module imports and a test-only loadGlobal adapter selecting those previously validated synthetic fixtures from a real file-picker selection; the rejection was deliberately injected, not an actual in-browser checksum failure. Browser about:blank does not provide crypto.subtle, so browser-side cryptographic loading, HTTP navigation, and the complete real WDI bundle were not tested.

Exact tested Git blobs: demography.html e08289ea368e6c6891301320792e11d04bf52312, demography.mjs 83af2ee16fa86ff534f2e3a5f4d6e81a4d0049cb, backtest.mjs 2317a4583845e99ca588e459b7d999c71f512999, rolling-backtest.mjs eed97a2d94590e6f2e05f5b8dbac8da2c71a918b, corrected demography-ui.mjs 68a8b032706c99667946ee68e980aa9616f30a56, smoke script ec6e8412d292593a0daf58d045826100b44cd20e.

Optional reproduction with installed Python Playwright, Node.js 22+ and Chromium:

    python3 scripts/browser_smoke_population.py --chromium /usr/bin/chromium

No empirical forecast accuracy claim, full regression suite, public deployment, paid calls or modifications to main/research/dot.

## Real built-in population archive — 2026-12-07

Population Intelligence now automatically loads atlas/samples/population-reference.json, a separate historical WDI-derived mirror, instead of requiring a local folder before displaying data. The user can replace it with a validated direct WDI export and restore the built-in archive; the two snapshots are never merged. The local server allowlist includes the new module and JSON. No runtime upstream requests or API key.

Source: World Bank, WDI SP.POP.TOTL, original indicator https://data.worldbank.org/indicator/SP.POP.TOTL (CC BY 4.0, applicable World Bank dataset terms https://www.worldbank.org/ext/en/legal/terms-conditions/datasets and attribution to the named source agencies). DataHub package https://datahub.io/core/population, ODC-PDDL-1.0 packaging, pinned https://github.com/datasets/population/blob/89691a9bf36a2fb049eecedd6414d6324413d4c9/data/population.csv, CSV Git blob 32f35b9041c6394e1a3630aa1c895ab98616b690. The exact CSV was retrieved via GitHub on 2026-12-07. The package metadata does not reliably establish the upstream WDI release date; do not substitute the package commit date for that date. FRED is not used as a dataset source. The direct World Bank API was unreachable from this runtime.

Transformation: parsed the full CSV, rejected duplicates/invalid values/inconsistent labels, retained all 17,460 numeric values from 1960–2025; stored explicit null slots for years omitted by the mirror. Classification by exact WDI provider code, using Dot's independently verified roster at research commit 8f27cd54c1abfc88f759e76dd22d65c414aea7ec (global-demography-results.json blob 979c4ee832e2c0503f8e6d2769e1f6700e44c511). 265 entries = 217 economies + 48 aggregates; 30 omitted year slots within these entries; INX omitted entirely, no fabricated series. Do not sum overlapping aggregates. Original WDI observation flags and explicit reported-null metadata are unavailable in this mirror; numerical rows use the publisher's population-estimate definition and carry api_obs_status=null and source_status=not_provided_by_mirror. The missing flag is not an assertion that the provider reported a nonforecast status. The direct WDI export remains preferable for source-status-aware research.

Pinned JSON: Git blob 96e9860ef2d3094365f0297f430c108e47f14661; 167454 bytes; SHA-256 f6c1176b6f60eb7eed1a7e38c3afeca4b02c928e8b0055a769477d40d2df3a48. Hash calculated from exact fetched bytes in JS isolate and SHA-256 implementation checked against the standard abc test vector. The loader bounds the response, checks the digest and source identity, validates all values, coverage, unique codes and classifications. The pinned hash is an integrity check, not independent evidence of source authenticity. Private research use; publication review remains separate.

Actual calculation on the entire committed JSON in a JavaScript isolate, using the exact fetched decodePopulationReference, timeline, backtest and rollingBacktest functions with module syntax adapted: full coverage and endpoint checks passed; five altered-structure cases rejected; all five selected real series produced five eligible holdout values and 56 eligible five-year rolling windows. Fit 2015–2020, holdout 2021–2025. MAPE percent:

| Series | Persistence | Compound | Rolling compound at horizon 5 (1965–2020 cutoffs) |
| --- | ---: | ---: | ---: |
| ESP | 2.043456 | 0.956923 | 2.107803 |
| WLD | 2.607071 | 0.591156 | 0.530906 |
| USA | 1.576590 | 0.263409 | 0.664512 |
| IND | 2.479708 | 0.763778 | 0.751665 |
| CHN | 0.132958 | 1.423024 | 1.524562 |

These are retrospective errors on revised, same-snapshot historical estimates, not out-of-vintage forecasting skill. The observed preference for persistence for China in this selected window does not justify a general model selection claim. Code and UI syntax checked locally against exact Git blobs. Added test_population_reference.mjs (mandatory checker suite), and extended the optional browser smoke harness to start with the actual archive, compare Spain and World, evaluate a real holdout, import synthetic edge-case fixtures, and restore the real archive. The full new Node suite and full-archive Chromium run have not been executed in this environment because the complete private checkout is not available in the local container. Full source and data were read through the GitHub connector, and actual numerical calculations were performed in its JS isolate. No browser-origin checksum or live API validation, no paid calls, no main/research branch modification.

Reproduce in full checkout:

    node --test atlas/test_population_reference.mjs
    python3 scripts/browser_smoke_population.py --chromium /usr/bin/chromium
    python3 scripts/serve_atlas.py
