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
