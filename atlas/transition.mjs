// Cross-account scenario: existing Eurostat final energy and Ember electricity.
import {carrierSubstitution} from './carrier-energy.mjs';
import {sectorSaving} from './sector-energy.mjs';
const finite=v=>typeof v==='number'&&Number.isFinite(v);
const near=(a,b)=>finite(a)&&finite(b)&&Math.abs(a-b)<=0.0000013;
const range=(x,max)=>finite(x)&&x>=0&&x<=max;
export function transitionScenario(t,year,{transport=0,industry=0,renewables=0}={}){
 if(!range(transport,30)||!range(industry,30)||!range(renewables,100))throw Error('Invalid transition assumptions');
 const e=t?.energyAccount,s=t?.sectorEnergy,c=t?.carrierEnergy;
 if(!e||!s||!c||[e,s,c].some(a=>a.year!==year)||s.code!==c.code||s.kind!=='member'||![e.generation,e.demand,e.netImports,e.balance].every(finite))return null;
 // Confirm comparable Eurostat sector aggregates. Electricity is a subset, never added to total.
 for(const [key,code] of [['total','FC_E'],['industry','FC_IND_E'],['transport','FC_TRA_E']]){
  const r=s.rows[key],v=c.sectors[code];
  if(!r||!v||r.status!=='published'||!near(r.total,v.TOTAL?.value)||!near(r.electricity,v.E7000?.value))return null;
 }
 const tr=carrierSubstitution(c,'FC_TRA_E',transport),ind=sectorSaving(s,'industry',industry);
 if(!tr||!ind)return null;
 const deltaElectric=tr.transfer-ind.electricitySaved;
 const finalElectric=s.rows.total.electricity+deltaElectric,finalEnergy=ind.modeledTotal;
 if(finalElectric<0||finalElectric>finalEnergy||e.demand+deltaElectric<0)return null;
 // Explicit scenario bridge, not an observed equivalence of final electricity and Ember demand.
 const deltaDemand=deltaElectric,deltaBalance=renewables-deltaDemand;
 return {kind:'hypothetical_transition',target:t.id,name:t.name,year,transport,industry,renewables,
  oilReduced:tr.transfer,transportElectricAdded:tr.transfer,industrySaved:ind.totalSaved,industryElectricSaved:ind.electricitySaved,
  finalEnergyBefore:s.rows.total.total,finalEnergyAfter:finalEnergy,finalElectricBefore:s.rows.total.electricity,finalElectricAfter:finalElectric,
  demandBefore:e.demand,demandAfter:e.demand+deltaDemand,generationBefore:e.generation,generationAfter:e.generation+renewables,netImports:e.netImports,
  deltaDemand,deltaBalance,baselineResidual:e.balance,modeledResidual:e.balance+deltaBalance,
  additionalSupplyNeeded:Math.max(0,-deltaBalance),incrementalExcess:Math.max(0,deltaBalance),
  scope:'Illustrative annual ledger: equal-final-energy transport oil substitution; uniform industry savings. Assumed one-for-one pass-through of net final electricity change to Ember annual demand, holding other uses, losses and net imports fixed. No hourly adequacy, technology efficiency, oil imports, emissions, output or GDP forecast.'};
}
export function renderTransition(root,r,{active=false,reason='Select a territory with matching annual Eurostat and Ember accounts.'}={}){
 const doc=root.ownerDocument,node=(tag,text='',cls='')=>{const el=doc.createElement(tag);el.textContent=text;if(cls)el.className=cls;return el;};
 root.replaceChildren();
 if(!active)return;
 root.append(node('span',r?.kind==='hypothetical_sequence'?'CUMULATIVE LEDGER · HYPOTHETICAL':'TRANSITION LAB · HYPOTHETICAL','brief-eyebrow'),node('h3',r?r.name+' · '+r.year:'Transition unavailable'));
 if(!r){root.append(node('p',reason));return;}
 const fmt=v=>new Intl.NumberFormat('en',{maximumFractionDigits:2}).format(v)+' TWh';
 const signed=v=>(v>0?'+':'')+fmt(v);
 const stage=(title,rows,cls)=>{const box=node('div','','transition-stage '+cls);box.append(node('small',title));for(const [label,value] of rows){const row=node('div','','transition-row');row.append(node('span',label),node('strong',value));box.append(row);}return box;};
 root.append(stage('01 · TRANSPORT',[['Oil final energy',signed(-r.oilReduced)],['Electricity used',signed(r.transportElectricAdded)]],'transport'));
 root.append(node('div','＋','transition-connector'));
 root.append(stage('02 · INDUSTRY',[['Total final energy',signed(-r.industrySaved)],['Electricity used',signed(-r.industryElectricSaved)]],'industry'));
 root.append(node('div','↓  Net electricity change '+signed(r.deltaDemand),'transition-connector'));
 root.append(stage('03 · POWER SYSTEM',[['Annual demand',fmt(r.demandAfter)],['Annual generation',fmt(r.generationAfter)],['Added wind / solar',signed(r.renewables)]],'power'));
 root.append(node('div','↓','transition-connector'));
 const result=stage('04 · INCREMENTAL ANNUAL BALANCE',[[r.additionalSupplyNeeded>0?'Additional annual supply required':'Incremental supply excess',fmt(r.additionalSupplyNeeded||r.incrementalExcess)],['Modeled accounting residual',fmt(r.modeledResidual)]],'result');
 root.append(result,node('p',r.scope,'transition-scope'));
}
