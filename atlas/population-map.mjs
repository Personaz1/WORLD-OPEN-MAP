// A conditional publisher-code association, not a territorial population census.
const codeRE=/^[A-Z]{3}$/;
const heldCodes=new Set(['FRA','NOR','XKX']);
export function populationJoin(boundaries,data,year){
  const matched=new Map(),held=new Map(),total=boundaries.length;
  if(!data||!Number.isInteger(year)||year<data.first||year>data.last)return {matched,held,total};
  const counts=new Map();
  for(const f of boundaries){const c=f.properties?.iso3;if(typeof c==='string'&&codeRE.test(c))counts.set(c,(counts.get(c)||0)+1);}
  for(const [code,count] of counts){
    const entry=data.entries[code],r=data.index.get(code)?.get(year);
    let reason=null;
    if(count!==1)reason='ambiguous_code';
    else if(heldCodes.has(code))reason='research_hold';
    else if(entry?.kind!=='publisher_economy')reason='not_matched_economy';
    else if(!r||r.value===null)reason='missing_observation';
    else if(r.year!==year||r.availability!=='present'||r.observation_kind!=='midyear_de_facto_estimate'||!Number.isSafeInteger(r.value)||r.value<0)reason='not_eligible_estimate';
    if(reason)held.set(code,reason);else matched.set(code,r);
  }
  return {matched,held,total};
}
// Absolute population, not population density. Fixed scale across years, both renderers.
export function populationColor(value){
  if(!Number.isSafeInteger(value)||value<0)return '#53636a';
  return 'hsl(205 68% '+(24+Math.min(48,Math.log10(1+value/1e5)*11))+'%)';
}
