// Cross-layer research and counterfactual arithmetic, not a causal model.
export function countrySystem(code, energy, demographics, year = 2024) {
  const blocked = ['FRA', 'NOR', 'XKX'].includes(code);
  const reviewed = ['BRA','ESP','IND','ZAF'].includes(code) && year === 2024;
  const e = !blocked && energy?.get(code);
  const p = !blocked && demographics?.entries?.[code]?.kind === 'publisher_economy'
    ? demographics.index.get(code)?.get(year) : null;
  const twh = e?.year === year && e.unit === 'TWh' && e.metric === 'total_electricity_generation' && Number.isFinite(e.value) && e.value >= 0 ? e.value : null;
  const population = p?.observation_kind === 'midyear_de_facto_estimate' && Number.isSafeInteger(p.value) && p.value > 0 ? p.value : null;
  return {code, year, twh, population, kwhPerPerson: reviewed && twh !== null && population !== null ? twh * 1e9 / population : null,
    scope: blocked ? 'held' : reviewed ? 'Reviewed 2024 publisher-economy candidate; current vintage and geographic equivalence unverified' : 'Cross-layer ratio withheld: economy/year outside reviewed sample'};
}
export function scenario(system, supplyPercent, populationPercent) {
  if (system.kwhPerPerson === null || !Number.isFinite(supplyPercent) || !Number.isFinite(populationPercent) || supplyPercent < -100 || populationPercent <= -100) return null;
  const twh = system.twh * (1 + supplyPercent / 100), population = system.population * (1 + populationPercent / 100);
  return {twh, population, kwhPerPerson: twh * 1e9 / population};
}
export function eventFeed(features, limit = 6) {
  return features.filter(f => Number.isFinite(f.properties?.magnitude))
    .slice().sort((a,b) => b.properties.magnitude - a.properties.magnitude).slice(0,limit);
}
