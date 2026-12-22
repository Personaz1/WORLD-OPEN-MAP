# Energy, infrastructure and simulation direction — 2026-12-06

Civilization OS is an open-source evidence-first atlas. Distinguish:
- Observation: source-native measurements, estimates and their vintages.
- Derived indicator: reproducible arithmetic with units, inputs and assumptions.
- Scenario: user-specified hypothetical inputs; never mutate observed records.
- Forecast: separately versioned model, horizon, uncertainty and out-of-sample validation. Not implemented.

## First implemented model
`atlas/energy-model.mjs`: annual IT and facility electricity demand from installed IT MW, mean utilization, effective annual PUE and hours (8760/8784). TWh = MW × h / 1e6. Optional generation denominator yields a scale comparison, not reserve or connection capacity. Zero demand is valid; missing or zero reference generation yields an undefined share. The example parameters 100 MW, 80%, PUE 1.2 are hypothetical, not observed values. `atlas/energy.html` is a private local scenario page linked from World Command.

Verification: `node --test atlas/test_energy_model.mjs` ran seven tests successfully in the isolated local runtime. The two committed model/test Git blobs matched the tested copies (5550d3699219b0ef84176933955454931c742da0 and e7060a8094745111509e41d56576d5b80eca99ed). UI browser execution and actual source integration have not been tested.

## Next development gates
1. Reproducible private launch with actual Dot bundles and browser smoke test, then license-aware public demonstration. Fix launch blockers before adopting new frameworks.
2. Versioned layer manifests: geographic and temporal coverage, units, attribution, retrieval time, rights, validation and freshness. Registry candidates are not deployed layers.
3. Electricity balance: generation by fuel, consumption, annual imports/exports and losses; do not infer missing components by subtraction without compatible definitions. Grid models additionally require temporal demand, capacity and network constraints; national annual energy is insufficient.
4. Compute demand: use public country/region aggregates and independently documented capacity or consumption estimates. Avoid precise sensitive facility mapping; no inference of vulnerabilities. Preserve methodology and uncertainty.
5. Trade, migration and other system interactions: only documented aggregate flows, with direction, time, unit, source and coverage. Dot Issue #7 researches this; do not duplicate or infer edges from proximity.
6. Model interface: explicit input snapshot IDs, assumptions, equations, output units and provenance. Later add probabilistic scenarios, hindcast/backtest against withheld observations, uncertainty intervals and baseline comparison. No unvalidated causal or forecasting claims.

Avoid paid APIs by default. Keep software and data licenses separate. No change to main or public deployment in this iteration.
