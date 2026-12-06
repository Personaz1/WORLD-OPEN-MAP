// Pleiades source bounds are evidence ranges, not dates of existence.
export function sourceYear(value) {
  if (typeof value !== 'string' || !/^-?\d{1,5}$/.test(value)) return null;
  return Number(value);
}

export function interval(properties) {
  const start = sourceYear(properties?.date_min_source_year);
  const end = sourceYear(properties?.date_max_source_year);
  return start !== null && end !== null && start <= end ? [start, end] : null;
}

export function historyAt(features, year, includeUnknown = false) {
  if (year !== null && !Number.isInteger(year)) throw new TypeError('Expected integer source year or null');
  let unknown = 0;
  const visible = features.filter(feature => {
    const bounds = interval(feature.properties);
    if (!bounds) unknown++;
    if (year === null) return true;
    return bounds ? bounds[0] <= year && year <= bounds[1] : includeUnknown;
  });
  return {visible, unknown, total: features.length};
}

export function historyExtent(features) {
  let min = Infinity, max = -Infinity;
  for (const feature of features) {
    const bounds = interval(feature.properties);
    if (bounds) { min = Math.min(min, bounds[0]); max = Math.max(max, bounds[1]); }
  }
  return Number.isFinite(min) ? [min, max] : null;
}

// Only exact unique publisher codes in the actual overview geometry are used.
// A match is not proof of equivalent geographic footprints.
export function energyJoin(boundaries, rows) {
  const groups = new Map(), codes = new Map();
  for (const row of rows) {
    const code = row.iso3;
    if (typeof code !== 'string' || !/^[A-Z]{3}$/.test(code)) continue;
    if (!groups.has(code)) groups.set(code, []);
    groups.get(code).push(row);
  }
  for (const feature of boundaries) {
    const code = feature.properties?.iso3;
    if (typeof code !== 'string' || !/^[A-Z]{3}$/.test(code)) continue;
    codes.set(code, (codes.get(code) || 0) + 1);
  }
  const matched = new Map(), held = [];
  for (const row of rows) {
    const code = row.iso3;
    let reason = null;
    if (typeof code !== 'string' || !/^[A-Z]{3}$/.test(code)) reason = 'invalid_code';
    else if (['FRA', 'NOR', 'XKX'].includes(code)) reason = 'research_hold';
    else if (groups.get(code).length !== 1 || (codes.get(code) || 0) > 1) reason = 'ambiguous';
    else if (!codes.has(code)) reason = 'unresolved';
    else if (typeof row.value !== 'number' || !Number.isFinite(row.value) || row.value < 0 || row.unit !== 'TWh' || row.metric !== 'total_electricity_generation' || row.year !== 2024) reason = 'invalid_observation';
    if (reason) held.push({code: code ?? null, reason});
    else matched.set(code, row);
  }
  return {matched, held, total: rows.length};
}
