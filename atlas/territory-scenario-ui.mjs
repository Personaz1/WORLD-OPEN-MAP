import {scenarioBaseline,runTerritoryScenario} from './territory-scenario.mjs';
export function createTerritoryScenarioPanel(doc,onChange=()=>{}){
 const $=id=>doc.getElementById(id),form=$('territoryScenarioForm');
 let context=null,key=null,baseline=null,result=null;
 const fmt=v=>new Intl.NumberFormat('en',{maximumFractionDigits:3}).format(v);
 const node=(tag,text='')=>{const n=doc.createElement(tag);n.textContent=text;return n;};
 function clear(message){result=null;$('territoryScenarioRows').replaceChildren();$('territoryScenarioResult').textContent=message;}
 function refresh(){
  if(!context)return;
  const {boundaries,catalogs,selected,year}=context;
  const next=[boundaries,selected,year,catalogs.population,catalogs.realGdp,catalogs.electricity];
  if(key&&next.every((v,i)=>v===key[i]))return;
  key=next;baseline=scenarioBaseline(boundaries,catalogs,selected,year);
  $('territoryScenarioBase').textContent=baseline.status==='ready'?baseline.label+' · '+year+' · Population '+fmt(baseline.population)+' · Real GDP '+fmt(baseline.realGdp)+' constant 2015 USD · Generation '+fmt(baseline.generation)+' TWh · Demand '+fmt(baseline.demand)+' TWh. Conditional code matches, independent vintages.':baseline.status==='no_territory'?'Select a territory.':'Baseline unavailable: '+baseline.missing.join(', ')+'. Missing is not zero.';
  $('territoryScenarioRun').disabled=baseline.status!=='ready';
  clear('Select assumptions and run a hypothetical scenario.');
 }
 function syncMode(){
  const linked=$('territoryScenarioLinked').checked;
  form.elements.namedItem('demandGrowth').disabled=linked;
  for(const name of ['elasticity','intensityReduction'])form.elements.namedItem(name).disabled=!linked;
 }
 form.addEventListener('input',()=>{syncMode();clear('Assumptions changed. Run again.');onChange();});
 form.addEventListener('submit',event=>{
  event.preventDefault();clear('');
  try{
   const n=name=>{const el=form.elements.namedItem(name);if(!el||el.value.trim()===''||!el.validity.valid)throw Error('Invalid '+name);return Number(el.value);};
   const linked=$('territoryScenarioLinked').checked;
   const r=runTerritoryScenario(baseline,{horizon:n('horizon'),populationGrowth:n('populationGrowth')/100,gdpGrowth:n('gdpGrowth')/100,generationGrowth:n('generationGrowth')/100,demandGrowth:linked?0:n('demandGrowth')/100,newItMW:n('newItMW'),utilization:n('utilization')/100,pue:n('pue'),linked,elasticity:linked?n('elasticity'):0,intensityReduction:linked?n('intensityReduction')/100:0});
   result=r;const last=r.rows.at(-1);
   $('territoryScenarioResult').textContent='Hypothetical · '+last.year+' · GDP index '+fmt(last.realGdpIndex)+' · Demand '+fmt(last.totalDemandTWh)+' TWh · Generation minus demand '+fmt(last.annualDifferenceTWh)+' TWh. Not grid adequacy.';
   for(const v of r.rows){
    const row=node('tr');
    for(const text of [String(v.year),fmt(v.realGdpIndex),fmt(v.generationTWh),fmt(v.totalDemandTWh),fmt(v.incrementalComputeTWh),fmt(v.annualDifferenceTWh)])row.append(node('td',text));
    $('territoryScenarioRows').append(row);
   }
  }catch(e){clear('Scenario rejected: '+e.message);}
  onChange();
 });
 doc.querySelector('[data-dossier-tab="scenario"]').addEventListener('click',refresh);
 syncMode();
 return Object.freeze({sync(next){context=next;refresh();return result;}});
}
