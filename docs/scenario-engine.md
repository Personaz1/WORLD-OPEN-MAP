# Annual scenario accounting — 2026-12-07

Model: annual-accounting-v1. No forecast or calibrated causal model. All five initial quantities and growth rates are independent hypothetical assumptions. Each annual state uses x(t)=x(0)*(1+g)^t, with t=0 for the base year. The horizon is 1–30 annual states (inclusive of the base year), years 1900–2100. Fractional rates are bounded to [-1,10], with population strictly positive. GDP is a dimensionless real index normalized to 100. Population is a continuous scenario quantity, not a census.

Computing electricity demand reuses annualDemand in atlas/energy-model.mjs. Annual hours respect Gregorian leap years. TWh = IT MW × average utilization × PUE × hours / 1e6. Other demand explicitly excludes the modeled compute load. Total modeled demand = other demand + compute demand. Annual difference = generation − total modeled demand. It is not spare capacity, grid adequacy, a market forecast or a complete energy balance; imports, exports, storage, losses and dispatch are not represented. Generation per person is not consumption. The GDP per person index is real GDP index × base population / current population. No observed source values are overwritten, and no inferred economic or demographic effects are claimed.

The output includes model version, kind, assumptions, units, annual rows and limitations. Missing inputs, inconsistent fields, invalid numeric ranges and overflow fail instead of being silently imputed.

## Launch
Serve foundation on loopback (see atlas/README.md), open /atlas/scenario.html or choose Scenario Lab. All values in the form are illustrative; no real country or upstream data are loaded. The page shows annual rows for user-specified assumptions.

## Verification
Actual Node.js 22.16.0 run: node --test atlas/test_scenario_engine.mjs, 9/9 passed. The locally tested energy-model.mjs matched existing Git blob 5550d3699219b0ef84176933955454931c742da0. Committed scenario-engine.mjs and test_scenario_engine.mjs match the tested blobs 66ef0a74b3f1f57e07da4f8a5b0677b8240d6d7b and 6914ee1b1db1aa5c029e75e025c2d7be64d6c09e. UI JavaScript syntax checked with node --check; HTML and UI blobs matched local copies. Actual browser execution, real data integration, calibrated parameters, sensitivity analysis, probabilistic uncertainty and historical backtesting remain unverified/unimplemented.

Example with hypothetical 2026 base: population 1 million (+1%/year), real GDP index 100 (+2%), generation 10 TWh (+3%), other demand 8 TWh (0%), installed IT 100 MW (+10%), utilization 80%, PUE 1.2. Ten annual states cover 2026–2035. The local model returns 0.84096 to 1.98294 TWh compute demand, GDP/person index 100 to 109.27207, and annual differences +1.15904 to +3.06479 TWh. This is a deterministic calculation, not a forecast.

Next gates: versioned assumption sets and baseline provenance, explicit stock/flow dependencies with unit checking, source-compatible observed balance data, scenario sensitivity and backtesting before forecasting. No main modifications, paid APIs or publication.

## Linked demand model — 2026-12-07

Model ID: linked-demand-v1. The original annual-accounting-v1 remains available. The model introduces a structural hypothesis for non-compute annual electricity demand:

D_other(t) = D_other(0) × [P(t)/P(0)] × [GDP_per_person_index(t)/100]^e × (1-r)^t.

e is an assumed income elasticity (0–3); r is an assumed annual intensity reduction (0–1). Neither coefficient is fitted, nor are the ranges empirically validated. Zero elasticity means an income factor of 1, including when the hypothetical GDP index reaches zero. The population factor, income factor and intensity factor are returned separately. All factors are dimensionless. D_other is in TWh/year, excluding the modeled computing load. Compute load reuses the existing energy model. The independent non-compute growth rate must be zero; a nonzero value is rejected rather than silently compounded with the linked model. No trade, storage, losses, feedback, prices, dispatch or grid adequacy are modeled.

In Scenario Lab, select "Population, income and intensity" under Demand model; the independent other-demand growth control is disabled in this mode. The table shows compute and other demand separately. This is a hypothetical scenario, not an actual country projection.

Example computed with the same illustrative 2026 assumptions above (population +1%, GDP +2%, generation +3%, IT capacity +10% annually; e=1). In 2035:

| Annual intensity reduction | Other demand TWh | Compute TWh | Total modeled demand TWh | Generation less demand TWh |
|---:|---:|---:|---:|---:|
| 0% | 9.561 | 1.983 | 11.544 | +1.504 |
| 1% | 8.734 | 1.983 | 10.717 | +2.331 |
| 3% | 7.268 | 1.983 | 9.251 | +3.796 |

Generation is 13.048 TWh in all three cases. These are deterministic calculations, not empirical effects or probabilities.

Actual local verification: Node.js 22.16.0 ran `node --test atlas/test_linked_scenario.mjs atlas/test_scenario_engine.mjs`: 19/19 pass (10 new, 9 regression). Tested new model/test blobs 98829790b71c05f3eb99ae37c265790f1e1ca38d and 5be3320729b9dd365fa094177834e27342021959 match GitHub. UI module passed `node --check`; HTML/UI blobs af07265d8418731431012fcf1faaf1d1ba324069 and f84fb6c1ebd7eaf896c64768a6f304c5f6c937ce match the local copies. No actual browser, calibration, actual country scenario, full suite run, upstream call or public deployment in this iteration. No changes to main or research/dot. Next: scenario comparison and sensitivity ranges; independently verified baseline data and historical validation before a forecasting feature.

## One-at-a-time sensitivity — 2026-12-07

The pure module atlas/sensitivity.mjs compares the final annual state at the low and high value of one parameter while holding all other inputs fixed. Ranges must contain the baseline; each scenario is validated by the underlying model. The reported spread covers only the baseline and the two sampled endpoints, not global extrema. Comparisons are sorted by descending spread with a deterministic key tie-breaker. Supported outputs: generation, other demand, compute demand, total demand, generation less modeled demand, GDP per person index. No stochastic or probability model is implemented.

The UI uses explicit illustrative perturbations: annual growth and intensity reduction ±1 percentage point, utilization ±5 percentage points, PUE ±0.1, elasticity ±0.25, bounded near model limits. Population growth uses a conservative lower perturbation floor of -0.999999 unless the baseline is already lower. These are engineering defaults, not observed confidence intervals. The module also accepts caller-defined ranges. Linked mode has eight parameters, independent mode seven; independent non-compute demand growth is excluded when linked demand is used.

For the existing linked 2026–2035 example, generation less modeled demand at the baseline is +2.330891 TWh/year in 2035. Actual local calculation gave these sampled spreads (TWh/year): generation growth 2.282192, intensity reduction 1.589495, GDP growth 1.542660, income elasticity 0.387252, PUE 0.330490, IT capacity growth 0.324731, utilization 0.247867, population growth 0. At elasticity 1 and fixed aggregate GDP, the population and per-capita income factors cancel in non-compute demand; this is a property of the assumed equation, not an empirical finding.

Verification: actual Node.js 22.16.0 execution of test_sensitivity.mjs, test_linked_scenario.mjs and test_scenario_engine.mjs passed all 29 tests (10 new, 19 regression). New module and test blobs d7da6923af7ca92814e4320aad1d17a00ce9d413 and 6bcfb88d880b42b94fe20d0b44e10107129caa2f match the locally tested files. UI module syntax checked with node --check; all literal DOM IDs resolved against HTML; committed HTML and UI blobs 9617efc927d85828f024de830321054504a2e4c2 and 96fbeccc4873c576d69b90efc68c5d7595cf1ba4 match local copies. Browser execution, multivariate interactions, data calibration, backtesting and probabilistic uncertainty remain unverified/unimplemented. No network data requests, paid APIs or main/research branch changes in this iteration.

## Offline real-browser Scenario Lab — 2026-12-07

Executed the actual scenario HTML and UI with the four underlying math modules in an offline Chromium document via Python Playwright, replacing the HTML entry script with a data module and adapting relative module imports to data URLs. Initial run detected a calendar-year formatting defect (2026 shown as 2,026); after correcting that, the next run detected stale result rows after assumptions were edited. Both were fixed. Native invalid form submissions now clear results and show the invalid field; editing input clears old tables and requires a new run. Sensitivity output selection cannot submit pending edits. Switching demand model still explicitly recalculates as before. No mathematics changed.

Actual final Chromium run: 5/5 cases passed, including independent baseline, linked model and sensitivity selection, pending changes and explicit submission, invalid inputs and recovery, and switching back to independent mode. No page errors. Verified the linked 2035 difference 2.3309 TWh, compute sensitivity baseline 1.9829 TWh/year, and the edited three-state 2028 generation baseline 10.609 TWh/year; these are hypothetical results, not empirical forecasts.

Git blobs checked against local files: scenario.html 9617efc927d85828f024de830321054504a2e4c2, scenario-engine.mjs 66ef0a74b3f1f57e07da4f8a5b0677b8240d6d7b, linked-scenario.mjs 98829790b71c05f3eb99ae37c265790f1e1ca38d, sensitivity.mjs d7da6923af7ca92814e4320aad1d17a00ce9d413, energy-model.mjs 5550d3699219b0ef84176933955454931c742da0, fixed scenario-ui.mjs 636431f80c8261ea727da2337811b145d9306f1b, smoke harness f9b12bc17ffbf21e872b15a07f0399b7c0761847.

Optional reproduction with installed Python Playwright and Chromium:

    python3 scripts/browser_smoke_scenario.py --chromium /usr/bin/chromium

No HTTP navigation, real datasets, full regression suite, population UI or globe verification in this iteration. No main/research branch changes or paid API usage.
