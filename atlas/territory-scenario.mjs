import {annualSnapshot} from './annual-state.mjs';
import {simulate} from './scenario-engine.mjs';
import {simulateLinked} from './linked-scenario.mjs';
const number=v=>typeof v==='number'&&Number.isFinite(v);
export function scenarioBaseline(boundaries,catalogs,feature,year){
 if(!feature||!boundaries.some(f=>f.properties===feature))return {status:'no_territory'};
 const s=annualSnapshot(boundaries,catalogs,year),code=feature.iso3;
 const p=s.population.matched.get(code),g=s.realGdp.matched.get(code),e=s.electricity.matched.get(code);
 const missing=[];
 if(!number(p?.value)||p.value<=0)missing.push('population');
 if(!number(g?.value)||g.value<=0)missing.push('real GDP');
 if(!number(e?.value)||e.value<0)missing.push('generation');
 if(!number(e?.demand)||e.demand<0)missing.push('demand');
 if(missing.length)return {status:'baseline_unavailable',missing};
 return {status:'ready',code,label:feature.name,year, population:p.value,realGdp:g.value,generation:e.value,demand:e.demand,
   provenance:{population:catalogs.population.provenance,realGdp:catalogs.realGdp.provenance,electricity:catalogs.electricity.provenance},
   qualification:'conditional_code_match_independent_vintages'};
}
// Demand baseline includes existing compute. Only incremental NEW load is modeled,
// not an estimate of current IT capacity. Constant installed incremental capacity.
export function runTerritoryScenario(b,a){
 if(b?.status!=='ready'||![b.population,b.realGdp,b.generation,b.demand].every(number)||b.realGdp<=0)throw Error('Eligible baseline required');
 if(!Number.isInteger(a.horizon)||a.horizon<1||a.horizon>29)throw Error('Horizon must be 1–29 years');
 if(!number(a.newItMW)||a.newItMW<0)throw Error('Invalid additional IT capacity');
 const input={startYear:b.year,years:a.horizon+1,
  base:{populationPersons:b.population,realGdpIndex:100,generationTWh:b.generation,otherDemandTWh:b.demand,itCapacityMW:0},
  growth:{populationPersons:a.populationGrowth,realGdpIndex:a.gdpGrowth,generationTWh:a.generationGrowth,otherDemandTWh:a.demandGrowth,itCapacityMW:0},
  utilization:a.utilization,pue:a.pue};
 // Existing model has multiplicative capacity growth; a zero base cannot grow.
 // Calculate the incremental constant facility separately with the same model,
 // and apply it only after the observed baseline year.
 const r=a.linked?simulateLinked(input,{incomeElasticity:a.elasticity,annualIntensityReduction:a.intensityReduction}):simulate(input);
 const extra=simulate({...input,base:{...input.base,itCapacityMW:a.newItMW}});
 const rows=r.rows.map((v,i)=>{
  const incrementalComputeTWh=i===0?0:extra.rows[i].computeDemandTWh;
  const totalDemandTWh=v.totalDemandTWh+incrementalComputeTWh;
  const realGdpUSD=b.realGdp*v.realGdpIndex/100;
  const annualDifferenceTWh=v.generationTWh-totalDemandTWh;
  if(![incrementalComputeTWh,totalDemandTWh,realGdpUSD,annualDifferenceTWh].every(number))throw Error('Scenario overflow');
  return {...v,realGdpUSD,incrementalComputeTWh,totalDemandTWh,annualDifferenceTWh};
 });
 return {kind:'hypothetical_scenario',model:r.model,baseline:b,assumptions:{...a},rows};
}
