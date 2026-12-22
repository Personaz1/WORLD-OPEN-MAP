// Decision workspace: compare existing scenario engines without introducing new data or synthetic scores.
import {transitionScenario} from './transition.mjs';
import {additionalFoodSupply} from './food-balance.mjs';
import {tradeCascade} from './world-story.mjs';
const fmt=new Intl.NumberFormat('en',{maximumFractionDigits:2});
const compact=new Intl.NumberFormat('en',{notation:'compact',maximumFractionDigits:2});
const show=(v,u)=>Number.isFinite(v)?(u==='USD'?compact.format(v):fmt.format(v))+' '+u:'Unavailable';
export const MISSIONS=Object.freeze({
 energy:{title:'Energy transition',goal:'Cover the added annual electricity demand.',description:'Electrify part of transport oil use and reduce industrial energy use. Compare different annual generation additions.',options:[
  {id:'energy-a',name:'Demand first',note:'10% oil shift · 10% industry saving · +20 TWh',params:{transport:10,industry:10,renewables:20}},
  {id:'energy-b',name:'Close the gap',note:'10% oil shift · 10% industry saving · +30 TWh',params:{transport:10,industry:10,renewables:30}},
  {id:'energy-c',name:'Larger transition',note:'20% oil shift · 15% industry saving · +60 TWh',params:{transport:20,industry:15,renewables:60}}]},
 food:{title:'Food and livestock',goal:'Compare how an additional cereal harvest could be allocated.',description:'One million extra tonnes of cereal production, with imports, exports and stock change held fixed. Food and feed compete for the same increment.',options:[
  {id:'food-a',name:'Feed priority',note:'25% of increment to food · 75% to feed',params:{increment:1,share:25}},
  {id:'food-b',name:'Balanced allocation',note:'50% to food · 50% to feed',params:{increment:1,share:50}},
  {id:'food-c',name:'Food priority',note:'75% to food · 25% to feed',params:{increment:1,share:75}}]},
 trade:{title:'Trade resilience',goal:'Compare exposure under different feedback assumptions.',description:'A 20% reduction in mapped merchandise imports. Compare direct supplier effects with two rounds of assumed feedback.',options:[
  {id:'trade-a',name:'Direct exposure',note:'No supplier feedback',params:{fraction:.2,feedback:0}},
  {id:'trade-b',name:'Moderate feedback',note:'25% feedback · two rounds',params:{fraction:.2,feedback:.25}},
  {id:'trade-c',name:'Stronger feedback',note:'50% feedback · two rounds',params:{fraction:.2,feedback:.5}}]}
});
const metric=(label,base,after,unit)=>({label,base,after,unit});
export function councilOptions(world,id,key){
 const t=world?.territories.get(id),mission=MISSIONS[key];if(!t||!mission)return [];
 return mission.options.map(o=>{
  let r=null,metrics=[],outcome='',tone='neutral';
  if(key==='energy'){
   r=transitionScenario(t,world.year,o.params);
   if(r){
    metrics=[metric('Electricity demand',r.demandBefore,r.demandAfter,'TWh'),metric('Generation',r.generationBefore,r.generationAfter,'TWh'),metric('Final energy',r.finalEnergyBefore,r.finalEnergyAfter,'TWh')];
    outcome=r.additionalSupplyNeeded>1e-8?show(r.additionalSupplyNeeded,'TWh')+' additional annual supply needed':show(r.incrementalExcess,'TWh')+' incremental excess';
    tone=r.additionalSupplyNeeded>1e-8?'gap':'covered';
   }
  }else if(key==='food'){
   const a=t.foodBalance?.['2905'];r=a?.year===world.year?additionalFoodSupply(a,o.params.increment,o.params.share):null;
   if(r){metrics=[metric('Domestic cereal supply',a.values['5301'].value/1000,r.modeledSupply,'Mt'),metric('Food availability',a.values['5142'].value/1000,r.modeledFood,'Mt'),metric('Feed use',a.values['5521'].value/1000,r.modeledFeed,'Mt')];outcome=show(r.additionalFood,'Mt')+' food / '+show(r.additionalFeed,'Mt')+' feed added';}
  }else{
   r=tradeCascade(world,id,o.params.fraction,o.params.feedback);
   if(r.direct.baseline>0){metrics=[metric('Mapped incoming imports',r.direct.baseline,r.direct.baseline+r.direct.delta,'USD'),metric('Direct supplier reduction',0,-r.direct.delta,'USD'),metric('Secondary gross reduction',0,r.indirect,'USD')];outcome=r.suppliers.size+' affected suppliers';}else r=null;
  }
  return {...o,available:!!r,metrics,outcome,tone,scope:r?.scope??'Required observations are unavailable or inconsistent for this territory and year.'};
 });
}
export function createCouncil(doc,{apply,context,onDecision}){
 const $=id=>doc.getElementById(id),node=(tag,t='',cls='')=>{const el=doc.createElement(tag);el.textContent=t;if(cls)el.className=cls;return el;};
 let mission='energy',chosen=null,opened=false,lastApplied=null,preview=null;
 const dialog=$('worldCouncil'),root=$('councilContent');
 function render(){
  const {world,id}=context(),t=world?.territories.get(id),m=MISSIONS[mission];
  $('councilTerritory').textContent=t?t.name+' · '+world.year:'Choose a territory';
  for(const b of dialog.querySelectorAll('[data-council-mission]'))b.setAttribute('aria-pressed',String(b.dataset.councilMission===mission));
  root.replaceChildren();
  root.append(node('h3',m.title),node('p',m.goal,'council-goal'),node('p',m.description,'council-description'));
  const options=councilOptions(world,id,mission),cards=node('div','','council-cards');
  if(!options.some(o=>o.id===chosen&&o.available))chosen=options.find(o=>o.available)?.id??null;
  preview=options.find(o=>o.id===chosen)??null;
  for(const o of options){
   const b=node('button','','council-card');b.type='button';b.disabled=!o.available;b.setAttribute('aria-pressed',String(o.id===chosen));
   b.append(node('strong',o.name),node('small',o.note),node('p',o.available?o.outcome:'Unavailable',o.tone));
   if(o.available)for(const r of o.metrics){const row=node('div','','council-card-value');row.append(node('span',r.label),node('b',show(r.after,r.unit)));b.append(row);}
   b.onclick=()=>{chosen=o.id;render();};cards.append(b);
  }
  root.append(cards);
  if(preview){
   const compare=node('div','','council-compare');compare.append(node('h4','Baseline → scenario'));
   for(const r of preview.metrics){
    const row=node('div','','council-compare-row');row.append(node('span',r.label),node('strong',show(r.base,r.unit)),node('span','→'),node('strong',show(r.after,r.unit)));
    const tracks=node('div','','council-tracks'),max=Math.max(Math.abs(r.base),Math.abs(r.after),1e-9);
    for(const v of [r.base,r.after]){const track=node('div'),bar=node('i');bar.style.width=100*Math.abs(v)/max+'%';track.append(bar);tracks.append(track);}row.append(tracks);compare.append(row);
   }
   root.append(compare,node('p',preview.scope,'council-scope'));
  }else root.append(node('p','No eligible model for this selection. Change mission, country or world year.','council-scope'));
  $('councilApply').disabled=!preview?.available;
  $('councilApply').textContent=preview?'Show '+preview.name+' on world':'Select an available plan';
  $('councilLast').textContent=lastApplied?'Last launched: '+lastApplied:'No scenario launched from council yet.';
 }
 function open(){opened=true;render();dialog.showModal();}
 $('worldCouncilOpen').onclick=open;
 $('councilClose').onclick=()=>dialog.close();
 dialog.addEventListener('close',()=>{opened=false;});
 for(const b of dialog.querySelectorAll('[data-council-mission]'))b.onclick=()=>{mission=b.dataset.councilMission;chosen=null;render();};
 $('councilApply').onclick=()=>{
  const {world,id}=context(),o=preview;
  if(!o?.available||!world?.territories.has(id))return;
  if(apply(mission,o.params,id,world.year)){lastApplied=world.territories.get(id).name+' · '+world.year+' · '+o.name;onDecision?.({territory:id,name:world.territories.get(id).name,year:world.year,mission,option:o.id,title:o.name,outcome:o.outcome,metrics:o.metrics,savedAt:Date.now()});dialog.close();}
 };
 return {refresh(){if(opened)render();}};
}
