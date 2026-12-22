import {simulate} from './scenario-engine.mjs';

// A structural hypothesis for non-compute electricity demand, not a fitted model.
export function simulateLinked(input, link) {
  if (!link || Object.keys(link).sort().join(',') !== 'annualIntensityReduction,incomeElasticity') throw new TypeError('Expected two explicit link assumptions');
  const {incomeElasticity, annualIntensityReduction} = link;
  if (!Number.isFinite(incomeElasticity) || incomeElasticity < 0 || incomeElasticity > 3) throw new RangeError('Income elasticity must be 0–3');
  if (!Number.isFinite(annualIntensityReduction) || annualIntensityReduction < 0 || annualIntensityReduction > 1) throw new RangeError('Intensity reduction must be 0–1');
  if (input?.growth?.otherDemandTWh !== 0) throw new RangeError('Linked demand replaces independent demand growth; set it to zero');
  const result = simulate(input);
  const rows = result.rows.map((row, t) => {
    const populationFactor = row.populationPersons / result.assumptions.base.populationPersons;
    const incomeFactor = incomeElasticity === 0 ? 1 : (row.realGdpPerPersonIndex / 100) ** incomeElasticity;
    const intensityFactor = (1 - annualIntensityReduction) ** t;
    const otherDemandTWh = result.assumptions.base.otherDemandTWh * populationFactor * incomeFactor * intensityFactor;
    const totalDemandTWh = otherDemandTWh + row.computeDemandTWh;
    const annualDifferenceTWh = row.generationTWh - totalDemandTWh;
    for (const n of [populationFactor, incomeFactor, intensityFactor, otherDemandTWh, totalDemandTWh, annualDifferenceTWh]) {
      if (!Number.isFinite(n)) throw new RangeError('Linked demand calculation overflow');
    }
    return {...row, otherDemandTWh, totalDemandTWh, annualDifferenceTWh, populationFactor, incomeFactor, intensityFactor};
  });
  return {...result, model:'linked-demand-v1', assumptions:{...result.assumptions, link:{incomeElasticity,annualIntensityReduction}}, units:{...result.units,populationFactor:'ratio',incomeFactor:'ratio',intensityFactor:'ratio'}, rows,
    limitations:[...result.limitations.filter(x=>!x.startsWith('Independent exogenous')), 'Population, GDP, generation and IT capacity follow independent exogenous paths.', 'Non-compute demand follows an assumed population × income × intensity relationship; coefficients are not estimated from data.', 'No feedback, price response, trade, storage or grid constraints.']};
}
