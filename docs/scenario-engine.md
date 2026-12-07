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
