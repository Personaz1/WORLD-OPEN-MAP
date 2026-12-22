import {simulate} from './scenario-engine.mjs';
import {simulateLinked} from './linked-scenario.mjs';

// One-at-a-time endpoint comparisons, not probability intervals or global extrema.
const growthKeys=['populationPersons','realGdpIndex','generationTWh','otherDemandTWh','itCapacityMW'];
const metrics=['generationTWh','otherDemandTWh','computeDemandTWh','totalDemandTWh','annualDifferenceTWh','realGdpPerPersonIndex'];
function parameterMap(link) {
  const map=new Map(growthKeys.filter(k=>!link||k!=='otherDemandTWh').map(k=>['growth.'+k,{step:0.01,min:k==='populationPersons'?-0.999999:-1,max:10,unit:'fraction/year'}]));
  map.set('utilization',{step:0.05,min:0,max:1,unit:'fraction'});
  map.set('pue',{step:0.1,min:1,max:Infinity,unit:'ratio'});
  if(link){map.set('link.incomeElasticity',{step:0.25,min:0,max:3,unit:'elasticity'});map.set('link.annualIntensityReduction',{step:0.01,min:0,max:1,unit:'fraction/year'});}
  return map;
}
function get(input,link,key){const [a,b]=key.split('.');return a==='link'?link[b]:b?input[a][b]:input[a];}
function vary(input,link,key,value){
  const [a,b]=key.split('.');const i={...input,base:{...input.base},growth:{...input.growth}};const l=link?{...link}:null;
  if(a==='link')l[b]=value;else if(b)i[a][b]=value;else i[a]=value;
  return l?simulateLinked(i,l):simulate(i);
}
export function illustrativeRanges(input,link=null){
  // Validate base before constructing ranges. Steps are presentation defaults only.
  link?simulateLinked(input,link):simulate(input);
  return [...parameterMap(link)].map(([key,{step,min,max}])=>{
    const base=get(input,link,key);
    // The scenario accepts any population growth strictly above -1.
    return {key,low:Math.min(base,Math.max(min,base-step)),high:Math.min(max,base+step)};
  });
}
export function sensitivity(input,link,ranges,metric='annualDifferenceTWh'){
  if(!metrics.includes(metric))throw new RangeError('Unsupported metric');
  const baseline=link?simulateLinked(input,link):simulate(input);
  const last=baseline.rows.at(-1),allowed=parameterMap(link),seen=new Set();
  if(!Array.isArray(ranges)||!ranges.length||ranges.length>allowed.size)throw new RangeError('Invalid range count');
  const comparisons=ranges.map(range=>{
    if(!range||Object.keys(range).sort().join(',')!=='high,key,low'||!allowed.has(range.key)||seen.has(range.key))throw new RangeError('Invalid or duplicate parameter');
    seen.add(range.key);const {key,low,high}=range,base=get(input,link,key);
    if(!Number.isFinite(low)||!Number.isFinite(high)||low>base||high<base)throw new RangeError('Range must contain baseline');
    const a=vary(input,link,key,low).rows.at(-1)[metric],b=vary(input,link,key,high).rows.at(-1)[metric];
    const deltaLow=a-last[metric],deltaHigh=b-last[metric],spread=Math.max(a,b,last[metric])-Math.min(a,b,last[metric]);
    if(![deltaLow,deltaHigh,spread].every(Number.isFinite))throw new RangeError('Comparison overflow');
    return {key,inputUnit:allowed.get(key).unit,base,low,high,outputAtLow:a,outputAtHigh:b,deltaLow,deltaHigh,spread};
  }).sort((a,b)=>b.spread-a.spread||(a.key<b.key?-1:a.key>b.key?1:0));
  return {model:baseline.model,kind:'hypothetical_one_at_a_time',year:last.year,metric,unit:baseline.units[metric],baseline:last[metric],assumptions:baseline.assumptions,comparisons,limitations:['Only one parameter varies per comparison.','Ranking depends on selected ranges; not intrinsic importance.','Endpoints and baseline only; no probabilities, joint effects or global extrema.']};
}
