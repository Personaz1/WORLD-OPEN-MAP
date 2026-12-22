import {populationJoin} from './population-map.mjs';
import {gdpJoin} from './gdp-reference.mjs';
import {realGdpJoin} from './real-gdp-reference.mjs';
import {emberJoin} from './ember-yearly.mjs';
import {tradeJoin} from './wdi-trade.mjs';

// All historical comparisons use the existing geographic admission rules.
const spec=(catalog,join,field,label,unit)=>Object.freeze({catalog,join,field,label,unit});
export const HISTORY_METRICS=Object.freeze({
 population:spec('population',populationJoin,'value','Population','persons'),
 'nominal-gdp':spec('nominalGdp',gdpJoin,'value','Nominal GDP','current USD'),
 'real-gdp':spec('realGdp',realGdpJoin,'value','Real GDP','constant 2015 USD'),
 generation:spec('electricity',emberJoin,'value','Electricity generation','TWh'),
 demand:spec('electricity',emberJoin,'demand','Electricity demand','TWh'),
 capacity:spec('electricity',emberJoin,'capacityGW','Installed capacity','GW'),
 emissions:spec('electricity',emberJoin,'emissionsMtCO2e','Generation emissions','MtCO2e'),
 intensity:spec('electricity',emberJoin,'carbonIntensity','Generation carbon intensity','gCO2e/kWh'),
 exports:spec('trade',tradeJoin,'exports','Exports of goods and services','current USD'),
 imports:spec('trade',tradeJoin,'imports','Imports of goods and services','current USD'),
 balance:spec('trade',tradeJoin,'balance','Trade balance','current USD')
});
const numeric=v=>typeof v==='number'&&Number.isFinite(v);
export function createHistoryQuery(){
 let geometry=null;const cache=new Map();
 function query({boundaries,catalogs,metric,features,first,last}){
  if(!Object.hasOwn(HISTORY_METRICS,metric)||!Array.isArray(boundaries)||!Array.isArray(features)||features.length>2||!Number.isInteger(first)||!Number.isInteger(last)||first>last||last-first>200)throw Error('Invalid historical comparison query');
  if(geometry!==boundaries){geometry=boundaries;cache.clear();}
  const m=HISTORY_METRICS[metric],catalog=catalogs[m.catalog]??null;
  // Cache only a single immutable admitted catalog per metric; replacements invalidate it.
  let entry=cache.get(metric);
  if(!entry||entry.catalog!==catalog||entry.first!==first||entry.last!==last){
   const years=[];
   for(let year=first;year<=last;year++)years.push({year,joined:catalog?m.join(boundaries,catalog,year):null});
   entry={catalog,first,last,years};cache.set(metric,entry);
  }
  return {metric,label:m.label,unit:m.unit,first,last,sourceAvailable:!!catalog,provenance:catalog?.provenance??null,
   series:features.map(feature=>{
    const current=boundaries.some(f=>f.properties===feature);
    const code=current?feature.iso3:null;
    return {label:current?feature.name:'Unavailable feature',code,points:entry.years.map(({year,joined})=>{
     const row=joined?.matched.get(code),value=row?.[m.field];
     return {year,value:numeric(value)?value:null,status:numeric(value)?'present':!catalog?'source_unavailable':!current?'unknown_feature':joined?.held.get(code)??'unavailable'};
    })};
   })};
 }
 return Object.freeze({query});
}
export function lineSegments(points){
 const segments=[];let segment=[];
 for(const point of points){
  if(!numeric(point.value)){if(segment.length)segments.push(segment);segment=[];continue;}
  segment.push(point);
 }
 if(segment.length)segments.push(segment);
 return segments;
}
export function historyScale(series){
 let min=0,max=0,hasData=false;
 for(const s of series)for(const p of s.points)if(numeric(p.value)){hasData=true;min=Math.min(min,p.value);max=Math.max(max,p.value);}
 if(min===max)max=min+1;
 return {min,max,hasData};
}
