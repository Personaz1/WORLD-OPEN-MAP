import {tradeJoin} from './wdi-trade.mjs';
import {emberJoin} from './ember-yearly.mjs';
import {populationJoin} from './population-map.mjs';
import {gdpJoin} from './gdp-reference.mjs';
import {realGdpJoin} from './real-gdp-reference.mjs';

// A shared calendar-year query, not a reconstruction of past borders or a common release vintage.
export function annualExtent(catalogs){
  const available=Object.values(catalogs).filter(d=>d&&Number.isInteger(d.first)&&Number.isInteger(d.last)&&d.first<=d.last);
  return available.length?[Math.min(...available.map(d=>d.first)),Math.max(...available.map(d=>d.last))]:null;
}
export function annualSnapshot(boundaries,{population,nominalGdp,realGdp,electricity,trade},year){
  if(!Number.isInteger(year))throw Error('Expected integer calendar year');
  const state={year,population:populationJoin(boundaries,population,year),
    nominalGdp:gdpJoin(boundaries,nominalGdp,year),realGdp:realGdpJoin(boundaries,realGdp,year),electricity:emberJoin(boundaries,electricity,year),trade:tradeJoin(boundaries,trade,year)};
  state.conditionalDemandPerRealGdp=new Map();
  for(const [code,e] of state.electricity.matched){
    const g=state.realGdp.matched.get(code);
    const value=conditionalDemandPerRealGdp(e,g,year);
    if(value!==null)state.conditionalDemandPerRealGdp.set(code,{year,value,unit:'kWh/constant_2015_USD',status:'conditional_code_match',numeratorTWh:e.demand,denominatorConstant2015USD:g.value});
  }
  return state;
}

// This arithmetic is conditional on the independent publisher-code associations.
// It is not a primary-energy intensity, PPP indicator or certified footprint match.
export function conditionalDemandPerRealGdp(e,g,year){
  if(!Number.isInteger(year)||e?.year!==year||g?.year!==year||e.unit!=='TWh'||g.unit!=='constant_2015_USD'||g.indicator_id!=='NY.GDP.MKTP.KD'||g.api_obs_status!==''||g.availability!=='present'||typeof e.demand!=='number'||!Number.isFinite(e.demand)||e.demand<0||typeof g.value!=='number'||!Number.isFinite(g.value)||g.value<=0)return null;
  const value=e.demand*1e9/g.value;
  return Number.isFinite(value)?value:null;
}
