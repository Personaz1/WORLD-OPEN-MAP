import {annualDemand} from './energy-model.mjs';

// All inputs are hypothetical annual quantities, never upstream observations.
// This is an accounting scenario, not a causal model or forecast.
export const VERSION = 'annual-accounting-v1';
const fields = ['populationPersons','realGdpIndex','generationTWh','otherDemandTWh','itCapacityMW'];
const units = Object.freeze({populationPersons:'persons',realGdpIndex:'index (base year 100)',generationTWh:'TWh/year',otherDemandTWh:'TWh/year',itCapacityMW:'MW'});
function number(name, value, min, max=Infinity) {
  if(typeof value!=='number'||!Number.isFinite(value)||value<min||value>max) throw new RangeError('Invalid '+name);
  return value;
}
function integer(name,value,min,max) {
  if(!Number.isInteger(value)) throw new RangeError('Invalid '+name);
  return number(name,value,min,max);
}
function exact(value, keys) {
  if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).sort().join()!==keys.slice().sort().join()) throw new TypeError('Unexpected scenario fields');
}
function hours(year) {return year%4===0&&(year%100!==0||year%400===0)?8784:8760;}

export function simulate(input) {
  exact(input,['startYear','years','base','growth','utilization','pue']);
  const startYear=integer('start year',input.startYear,1900,2100);
  const years=integer('years',input.years,1,30);
  if(startYear+years-1>2100) throw new RangeError('End year exceeds model range');
  exact(input.base,fields);exact(input.growth,fields);
  const base={},growth={};
  for(const key of fields){
    base[key]=number(key,input.base[key],0);
    growth[key]=number(key+' annual fractional growth',input.growth[key],-1,10);
  }
  if(base.populationPersons<=0||base.realGdpIndex!==100) throw new RangeError('Positive population and base GDP index 100 required');
  if(growth.populationPersons===-1) throw new RangeError('Population must remain positive');
  const utilization=number('utilization',input.utilization,0,1),pue=number('PUE',input.pue,1);
  const rows=[];
  for(let t=0;t<years;t++){
    const year=startYear+t, state={};
    for(const key of fields) state[key]=number(key+' result',base[key]*(1+growth[key])**t,0);
    if(state.populationPersons===0) throw new RangeError('Population underflow');
    const compute=annualDemand({itCapacityMW:state.itCapacityMW,utilization,pue,hours:hours(year)});
    // otherDemandTWh explicitly excludes this compute scenario. Never add it to total demand.
    const totalDemandTWh=number('combined annual demand',state.otherDemandTWh+compute.facilityTWh,0);
    const annualDifferenceTWh=state.generationTWh-totalDemandTWh;
    if(!Number.isFinite(annualDifferenceTWh))throw new RangeError('Invalid annual difference');
    rows.push({year,...state,computeDemandTWh:compute.facilityTWh,totalDemandTWh,annualDifferenceTWh,
      generationPerPersonKWh:number('generation per person',state.generationTWh*1e9/state.populationPersons,0),
      realGdpPerPersonIndex:number('GDP per person index',state.realGdpIndex*base.populationPersons/state.populationPersons,0)});
  }
  return {model:VERSION,kind:'hypothetical_scenario',assumptions:{startYear,years,base,growth,utilization,pue},units:{...units,computeDemandTWh:'TWh/year',totalDemandTWh:'TWh/year',annualDifferenceTWh:'TWh/year',generationPerPersonKWh:'kWh/person/year',realGdpPerPersonIndex:'index (base year 100)'},rows,
    limitations:['Independent exogenous growth rates; no inferred causal links.','Other demand excludes the modeled compute load.','Annual generation minus modeled demand excludes trade, storage and losses; not grid adequacy.','Population is a continuous scenario quantity, not a measured census.','No prediction, likelihood or actual country baseline is implied.']};
}
