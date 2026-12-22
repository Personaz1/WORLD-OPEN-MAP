// Annual energy accounting only: no dispatch, transmission or adequacy model.
function finite(name, value, min, max = Infinity) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max) {
    throw new RangeError(`Invalid ${name}`);
  }
  return value;
}

export function annualDemand({itCapacityMW, utilization, pue, hours}) {
  finite('IT capacity (MW)', itCapacityMW, 0);
  finite('utilization', utilization, 0, 1);
  finite('PUE', pue, 1);
  if (hours !== 8760 && hours !== 8784) throw new RangeError('Expected 8760 or 8784 hours');
  const averageITMW = itCapacityMW * utilization;
  const averageFacilityMW = averageITMW * pue;
  const itTWh = averageITMW * hours / 1e6;
  const facilityTWh = averageFacilityMW * hours / 1e6;
  const overheadTWh = facilityTWh - itTWh;
  for (const value of [averageITMW, averageFacilityMW, itTWh, facilityTWh, overheadTWh]) finite('result', value, 0);
  return {averageITMW, averageFacilityMW, itTWh, facilityTWh, overheadTWh};
}

// A scale comparison, not available generation, grid connection or causal impact.
export function generationShare(demandTWh, referenceGenerationTWh) {
  finite('demand (TWh)', demandTWh, 0);
  if (referenceGenerationTWh === null) return null;
  finite('reference generation (TWh)', referenceGenerationTWh, 0);
  if (referenceGenerationTWh === 0) return null;
  return finite('share (%)', 100 * (demandTWh / referenceGenerationTWh), 0);
}
