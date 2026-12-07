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
