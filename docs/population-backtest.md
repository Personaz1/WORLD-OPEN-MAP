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
