// Counterfactual state machine: decisions, not simulated calendar years.
import {transitionScenario} from './transition.mjs';
export const ACTIONS=Object.freeze({
 electrify:{label:'Replace 10% of remaining transport oil',amount:10},
 efficiency:{label:'Save 10% of remaining industry energy',amount:10},
 renewables:{label:'Add 20 TWh annual wind / solar',amount:20}
});
export function startSimulation(t,year){
 const r=transitionScenario(t,year);if(!r)return null;
 const oil=t.carrierEnergy.sectors.FC_TRA_E.O4000XBIO.value,industry=t.sectorEnergy.rows.industry;
 const base={oil,industry:industry.total,industryElectric:industry.electricity,finalEnergy:r.finalEnergyBefore,finalElectric:r.finalElectricBefore,demand:r.demandBefore,generation:r.generationBefore,balance:r.baselineResidual};
 if(!Object.values(base).every(Number.isFinite)||Object.entries(base).some(([k,v])=>k!=='balance'&&v<0))return null;
 return {target:t.id,name:t.name,year,base,steps:[]};
}
export function simulationResult(s){
 if(!s)return null;
 let oil=s.base.oil,industry=s.base.industry,industryElectric=s.base.industryElectric,renewables=0;
 const steps=[];
 for(const action of s.steps){
  const before={oil,industry,industryElectric,renewables};
  if(action==='electrify')oil*=.9;
  else if(action==='efficiency'){industry*=.9;industryElectric*=.9;}
  else if(action==='renewables')renewables+=20;
  else throw Error('Unknown decision');
  const net=s.base.oil-oil-(s.base.industryElectric-industryElectric);
  steps.push({action,change:action==='electrify'?before.oil-oil:action==='efficiency'?before.industry-industry:20,balance:renewables-net});
 }
 const oilReduced=s.base.oil-oil,industrySaved=s.base.industry-industry,industryElectricSaved=s.base.industryElectric-industryElectric,deltaDemand=oilReduced-industryElectricSaved,deltaBalance=renewables-deltaDemand;
 const finalEnergyAfter=s.base.finalEnergy-industrySaved,finalElectricAfter=s.base.finalElectric+deltaDemand;
 if(finalElectricAfter<0||finalElectricAfter>finalEnergyAfter+1e-8||s.base.demand+deltaDemand<0)return null;
 return {kind:'hypothetical_sequence',target:s.target,name:s.name,year:s.year,steps,remainingOil:oil,remainingIndustry:industry,oilReduced,transportElectricAdded:oilReduced,industrySaved,industryElectricSaved,renewables,deltaDemand,deltaBalance,finalEnergyBefore:s.base.finalEnergy,finalEnergyAfter,finalElectricBefore:s.base.finalElectric,finalElectricAfter,demandBefore:s.base.demand,demandAfter:s.base.demand+deltaDemand,generationBefore:s.base.generation,generationAfter:s.base.generation+renewables,baselineResidual:s.base.balance,modeledResidual:s.base.balance+deltaBalance,additionalSupplyNeeded:Math.max(0,-deltaBalance),incrementalExcess:Math.max(0,deltaBalance),scope:'Sequential counterfactual decisions on one reference year. Percentages apply to remaining modeled energy; generation additions accumulate. One-for-one electric demand bridge, fixed net imports and other uses. Steps are not years; no capacity, cost, emissions or reliability forecast.'};
}
export function advanceSimulation(s,action){
 if(!s||!Object.hasOwn(ACTIONS,action)||s.steps.length>=12)return null;
 const next={...s,steps:[...s.steps,action]};return simulationResult(next)?next:null;
}
export function undoSimulation(s){return s?{...s,steps:s.steps.slice(0,-1)}:null;}
export function renderSimulation(root,s,r){
 root.replaceChildren();if(!s||!r)return;
 const doc=root.ownerDocument,node=(tag,t='',cls='')=>{const el=doc.createElement(tag);el.textContent=t;if(cls)el.className=cls;return el;};
 const f=v=>new Intl.NumberFormat('en',{maximumFractionDigits:2}).format(v)+' TWh';
 root.append(node('span','SIMULATION · '+s.steps.length+'/12 DECISIONS','brief-eyebrow'),node('h3',s.name+' · '+s.year));
 const list=node('div','','simulation-timeline');
 if(!r.steps.length)list.append(node('p','Baseline ready. Choose your first decision.'));
 r.steps.forEach((step,i)=>{const el=node('div','','simulation-step');el.append(node('small','STEP '+(i+1)),node('strong',ACTIONS[step.action].label),node('span','Change '+f(step.change)+' · incremental balance '+f(step.balance)));list.append(el);});
 root.append(list);
 for(const [label,v] of [['Remaining transport oil',r.remainingOil],['Remaining industry energy',r.remainingIndustry],['Cumulative added generation',r.renewables]]){const el=node('div','','transition-row');el.append(node('span',label),node('strong',f(v)));root.append(el);}
 root.append(node('p',r.scope,'transition-scope'));
}
