import {startSimulation,advanceSimulation,undoSimulation,simulationResult,renderSimulation,ACTIONS} from './simulation.mjs';
import {createJournal,sameResult} from './decision-journal.mjs';
import {createCouncil,councilOptions} from './council.mjs';
import {transitionScenario,renderTransition} from './transition.mjs';
import {createHistoryQuery} from './territory-history.mjs';
import {territoryBrief,renderWorldBrief,tradeCascade} from './world-story.mjs';
import {loadFoodBalance,attachFoodBalance,additionalFoodSupply,FBS_MEANING,ELEMENTS as FBS_ELEMENTS} from './food-balance.mjs';
import {loadFood,attachFood,yieldScenario,FOOD_MEANING} from './food.mjs';
import {loadFreshwater,attachFreshwater,waterSaving,FRESHWATER_MEANING} from './freshwater.mjs';
import {createWaterPanel} from './water-reference.mjs';
import {createLiveEarth} from './live-earth.mjs';
import {loadIndustry,attachIndustry,clinkerExpansion,INDUSTRY_MEANING,RECIPE} from './industry.mjs';
import {loadMaterialFlow,attachMaterialFlow,materialImportScenario,MATERIALS,FLOWS,MATERIAL_MEANING} from './material-flow.mjs';
import {loadCarrierEnergy,attachCarrierEnergy,carrierSubstitution,PRODUCTS,CARRIER_MEANING} from './carrier-energy.mjs';
import {loadSectorEnergy,attachSectorEnergy,sectorAccount,sectorSaving,SECTORS,SECTOR_MEANING} from './sector-energy.mjs';
import {attachEnergyAccounts,energyExpansion,ENERGY_MEANING} from './energy-metabolism.mjs';
import {symbolHeight} from './world-layers.mjs';
import {loadGeology,geologicalContext,GEOLOGY_MEANING} from './geology.mjs';
import {territoryStories} from './world-meaning.mjs';
import {DEVELOPMENT,loadDevelopment,attachDevelopment} from './development.mjs';
import {createInventoryPanel} from './inventory-ui.mjs';
import {composeWorldLayers} from './world-layers.mjs';
import {loadMinerals} from './minerals.mjs';
import {mineralMap} from './mineral-map.mjs';
import {loadStrategyTerrain,describeTerrainCell} from './strategy-terrain.mjs';
import {loadStrategyPlaces} from './strategy-world.mjs';
import {loadBaciPairs} from './baci-pairs.mjs';
import {loadElectricityPairs} from './eurostat-pairs.mjs';
import {loadIdentityRegistry} from './identity-registry.mjs';
import {buildWorldTopology,buildWorldState,selectWorldEdges,shockImports,inspectWorldCell,edgeValue} from './connected-world.mjs';
const fmt=new Intl.NumberFormat('en',{notation:'compact',maximumFractionDigits:2});
const n=(x,u='')=>x==null?'—':fmt.format(x)+' '+u;
export function createConnectedPanel(doc,{redraw,select,focus}){
 if(new URLSearchParams(location.search).get('world')!=='1')return null;
 doc.documentElement.dataset.connected='true';doc.documentElement.dataset.presentation='true';
 const $=id=>doc.getElementById(id),node=(tag,t='')=>{const el=doc.createElement(tag);el.textContent=t;return el;};
 for(const id of ['connectedControls','connectedBanner','connectedTab'])$(id).hidden=false;
 createInventoryPanel(doc);
 // First-use workspace: clear defaults and one-click system presets.
 const simple=new URLSearchParams(location.search).get('renderer')==='cesium'&&new URLSearchParams(location.search).get('workspace')!=='full';
 const channels=['connectedPopulation','connectedEconomy','connectedEnergy','connectedFinalEnergy','connectedIndustryEnergy','connectedTransportEnergy','connectedOil','connectedGas','connectedPrimaryEnergy','connectedExtraction','connectedMaterialUse','connectedFossilMass','connectedClinker','connectedCement','connectedWaterWithdrawal','connectedWaterStress','connectedCerealProduction','connectedCerealYield','connectedAgriculturalLand','connectedFoodCalories','connectedFoodProtein','connectedCerealFeed','connectedAccess','connectedInternet','connectedPPP','connectedLongevity','connectedUrban','connectedMineralLayer','connectedGeology','connectedAirports','connectedPorts','connectedObjects','connectedGrid'];
 const presets={
  explore:{channels:['connectedObjects'],flows:'none',hint:'Explore geography and cities. Click or search a place.'},
  economy:{channels:['connectedEconomy','connectedPopulation'],flows:'none',hint:'Compare national output and population. Select a country to inspect.'},
  energy:{channels:['connectedEnergy'],flows:'electricity',hint:'Electricity generation and bilateral reports. Lines are annual statistical links.'},
  trade:{channels:['connectedEconomy'],flows:'merchandise',hint:'Select a country to see its leading merchandise partners.'},
  resources:{channels:['connectedGeology','connectedMineralLayer'],flows:'none',hint:'Geological references and national mineral records, not active mines.'},
  food:{channels:['connectedCerealProduction','connectedFoodCalories'],flows:'none',hint:'Cereal production and food energy availability; separate source accounts.'}
 };
 let activePreset='explore',transitionTarget=null,transitionYear=null,simulation=null;
 function preset(key,notify=true){
  const p=presets[key];if(!p)return;activePreset=key;
  for(const id of channels)$(id).checked=p.channels.includes(id);
  $('connectedFlows').value=p.flows;
  $('connectedGlobal').checked=false;
  for(const b of doc.querySelectorAll('[data-world-preset]'))b.setAttribute('aria-pressed',String(b.dataset.worldPreset===key));
  $('worldQuickHint').textContent=p.hint;
  if(simple&&key==='trade')$('worldShockControls').open=true;
  if(notify)invalidate();
 }
 if(simple){doc.documentElement.dataset.explore='true';preset('explore',false);$('connectedMotion').checked=false;$('worldShockControls').open=false;}
 for(const b of doc.querySelectorAll('[data-world-preset]'))b.onclick=()=>preset(b.dataset.worldPreset);

 const briefHistory=createHistoryQuery();
 const liveEarth=createLiveEarth(doc,{onChange:()=>invalidate(),focus});
 const water=createWaterPanel(doc,{onChange:()=>invalidate(),focus});
 let archiveFailures=[],archives={},world=null,topology=null,lastTopo=[],lastState=[],lastKey='',scene=null,context=null,objectId=null,initialized=false,loaded=false,shockTarget=null,shockYear=null,referenceMinerals=null,referenceTopology=null,energyTarget=null,energyYear=null,sectorTarget=null,sectorYear=null,carrierTarget=null,carrierYear=null;
 let materialTarget=null,materialYear=null,industryTarget=null,industryYear=null,freshwaterTarget=null,freshwaterYear=null,foodTarget=null,foodYear=null,balanceTarget=null,balanceYear=null,balanceItem=null;
 function tab(){$('connectedTab').click();}
 function invalidate(){lastKey='';redraw();}
 for(const id of ['connectedFlows','connectedGrid','connectedObjects','connectedMotion','connectedGlobal','connectedAirports','connectedPorts','connectedPopulation','connectedEconomy','connectedEnergy','connectedMineralLayer','connectedAllSymbols','connectedSurface','connectedMineralYear','connectedAccess','connectedInternet','connectedPPP','connectedLongevity','connectedUrban','connectedGeology','connectedGeologyCode','connectedFinalEnergy','connectedIndustryEnergy','connectedTransportEnergy','connectedOil','connectedGas','connectedPrimaryEnergy','connectedExtraction','connectedMaterialUse','connectedFossilMass','connectedClinker','connectedCement','connectedWaterWithdrawal','connectedWaterStress','connectedCerealProduction','connectedCerealYield','connectedAgriculturalLand','connectedFoodCalories','connectedFoodProtein','connectedCerealFeed'])$(id).addEventListener('change',()=>{for(const b of doc.querySelectorAll('[data-world-preset]'))b.setAttribute('aria-pressed','false');invalidate();});
 function clearTransition(){transitionTarget=null;transitionYear=null;}
 function applyCouncil(mission,params,id,year){
   const t=world?.territories.get(id);if(!t||world.year!==year)return false;
   // One explicitly launched experiment at a time: no silent overlap of separate scenario accounts.
   if(mission==='energy'&&!transitionScenario(t,year,params))return false;
   if(mission==='food'&&(!t.foodBalance?.['2905']||!additionalFoodSupply(t.foodBalance['2905'],params.increment,params.share)))return false;
   if(mission==='trade'&&!world.incident.get(id)?.some(e=>e.kind==='merchandise'&&e.target===id&&edgeValue(e)>0))return false;
   simulation=null;clearTransition();shockTarget=shockYear=energyTarget=energyYear=sectorTarget=sectorYear=carrierTarget=carrierYear=materialTarget=materialYear=industryTarget=industryYear=freshwaterTarget=freshwaterYear=foodTarget=foodYear=balanceTarget=balanceYear=balanceItem=null;
   for(const key of ['connectedShock','connectedFeedback','connectedAdditionalDemand','connectedAdditionalSupply','connectedSectorPercent','connectedCarrierPercent','connectedMaterialPercent','connectedIndustryIncrement','connectedFreshwaterPercent','connectedFoodPercent','connectedBalanceIncrement'])$(key).value='0';
   $('connectedBalanceShare').value='25';
   if(mission==='energy'){
    transitionTarget=id;transitionYear=year;
    $('worldTransitionTransport').value=String(params.transport);$('worldTransitionIndustry').value=String(params.industry);$('worldTransitionRenewables').value=String(params.renewables);
    preset('energy',false);$('worldTransitionControls').open=true;
   }else if(mission==='food'){
    balanceTarget=id;balanceYear=year;balanceItem='2905';
    $('connectedBalanceInspect').value='2905';$('connectedBalanceIncrement').value=String(params.increment);$('connectedBalanceShare').value=String(params.share);
    preset('food',false);$('connectedBalanceDetails').open=true;
   }else if(mission==='trade'){
    shockTarget=id;shockYear=year;$('connectedShock').value=String(params.fraction*100);$('connectedFeedback').value=String(params.feedback*100);
    preset('trade',false);$('connectedMotion').checked=true;
   }else return false;
   tab();invalidate();return true;
 }
 let storage;try{storage=window.localStorage;}catch{}
 const journal=createJournal(doc,{storage,restore:entry=>{
   if(!loaded||!world?.territories.has(entry.territory))return {ok:false,reason:'Original territory is unavailable.'};
   const f=context.boundaries.find(f=>f.id===entry.territory);
   const slider=$('worldYear');
   if(!f||entry.year<Number(slider.min)||entry.year>Number(slider.max))return {ok:false,reason:'Original geography or year is unavailable.'};
   // Select the original reference state, then re-evaluate the exact saved option.
   objectId=null;slider.value=String(entry.year);slider.dispatchEvent(new Event('input'));select(f.properties);
   const o=councilOptions(world,entry.territory,entry.mission).find(o=>o.id===entry.option);
   if(world.year!==entry.year||!sameResult(entry,o))return {ok:false,reason:'Saved result differs from the current model or observations. No saved decision was applied.'};
   if(!applyCouncil(entry.mission,o.params,entry.territory,entry.year))return {ok:false,reason:'Original scenario is unavailable.'};
   const t=world.territories.get(entry.territory);if(t.anchor)focus(t.anchor);
   return {ok:true};
 }});
 const council=createCouncil(doc,{
  context:()=>({world,id:context?.boundaries?.find(f=>f.properties===context.selected)?.id}),
  apply:applyCouncil,onDecision:entry=>journal.record(entry)
 });
 $('worldSimulationStart').onclick=()=>{
  const id=context?.boundaries?.find(f=>f.properties===context.selected)?.id;
  const initial=startSimulation(world?.territories.get(id),world?.year);
  if(!initial||!applyCouncil('energy',{transport:0,industry:0,renewables:0},id,world.year))return;
  clearTransition();simulation=initial;
  $('worldTransitionTransport').value='10';$('worldTransitionIndustry').value='10';$('worldTransitionRenewables').value='20';
  $('worldSimulationControls').open=true;invalidate();
 };
 for(const b of doc.querySelectorAll('[data-simulation-action]'))b.onclick=()=>{
  const next=advanceSimulation(simulation,b.dataset.simulationAction);if(next){simulation=next;invalidate();}
 };
 $('worldSimulationUndo').onclick=()=>{simulation=undoSimulation(simulation);invalidate();};
 $('worldSimulationEnd').onclick=()=>{simulation=null;invalidate();};
 // Manual standalone experiments replace the sequence rather than silently stacking overlapping accounts.
 for(const key of ['connectedShock','connectedAdditionalDemand','connectedAdditionalSupply','connectedSectorPercent','connectedCarrierPercent','connectedMaterialPercent','connectedIndustryIncrement','connectedFreshwaterPercent','connectedFoodPercent','connectedBalanceIncrement'])$(key).addEventListener('input',()=>{simulation=null;},true);
 $('worldTransitionStart').onclick=()=>{
  const id=context?.boundaries?.find(f=>f.properties===context.selected)?.id;
  if(!world?.territories.get(id)||!transitionScenario(world.territories.get(id),world.year))return;
  simulation=null;transitionTarget=id;transitionYear=world.year;
  // Overlapping standalone energy scenarios cannot be combined with this ledger.
  energyTarget=null;energyYear=null;sectorTarget=null;sectorYear=null;carrierTarget=null;carrierYear=null;
  for(const key of ['connectedAdditionalDemand','connectedAdditionalSupply','connectedSectorPercent','connectedCarrierPercent'])$(key).value='0';
  $('connectedShock').value='0';$('connectedFeedback').value='0';shockTarget=null;shockYear=null;
  preset('energy',false);invalidate();
 };
 for(const key of ['worldTransitionTransport','worldTransitionIndustry','worldTransitionRenewables'])$(key).addEventListener('input',invalidate);
 $('worldTransitionReset').onclick=()=>{clearTransition();invalidate();};
 for(const key of ['connectedShock','connectedAdditionalDemand','connectedAdditionalSupply','connectedSectorPercent','connectedCarrierPercent'])$(key).addEventListener('input',clearTransition,true);
 $('connectedFeedback').addEventListener('input',invalidate);
 $('connectedShock').addEventListener('input',()=>{if(simple&&Number($('connectedShock').value)>0){preset('trade',false);$('connectedMotion').checked=true;}shockTarget=context?.boundaries?.find(f=>f.properties===context.selected)?.id;shockYear=world?.year;invalidate();});
 $('connectedReset').onclick=()=>{$('connectedShock').value='0';$('connectedFeedback').value='0';shockTarget=null;shockYear=null;invalidate();};
 for(const key of ['connectedAdditionalDemand','connectedAdditionalSupply'])$(key).addEventListener('input',()=>{
  const id=context?.boundaries?.find(f=>f.properties===context.selected)?.id;
  if(!world?.territories.get(id)?.energyAccount)return;
  if(energyTarget!==id){const changed=$(key).value;$('connectedAdditionalDemand').value='0';$('connectedAdditionalSupply').value='0';$(key).value=changed;}
  energyTarget=id;energyYear=world.year;invalidate();
 });
 $('connectedEnergyReset').onclick=()=>{energyTarget=null;energyYear=null;$('connectedAdditionalDemand').value='0';$('connectedAdditionalSupply').value='0';invalidate();};
 for(const key of ['connectedSectorKey','connectedSectorPercent'])$(key).addEventListener(key==='connectedSectorKey'?'change':'input',()=>{
  const id=context?.boundaries?.find(f=>f.properties===context.selected)?.id;
  if(!world?.territories.get(id)?.sectorEnergy)return;
  sectorTarget=id;sectorYear=world.year;invalidate();
 });
 $('connectedSectorReset').onclick=()=>{sectorTarget=null;sectorYear=null;$('connectedSectorPercent').value='0';invalidate();};
 for(const key of ['connectedCarrierSector','connectedCarrierPercent'])$(key).addEventListener(key==='connectedCarrierSector'?'change':'input',()=>{
  const id=context?.boundaries?.find(f=>f.properties===context.selected)?.id;
  if(!world?.territories.get(id)?.carrierEnergy)return;
  carrierTarget=id;carrierYear=world.year;invalidate();
 });
 $('connectedCarrierReset').onclick=()=>{carrierTarget=null;carrierYear=null;$('connectedCarrierPercent').value='0';invalidate();};
 $('connectedCarrierInspect').addEventListener('change',invalidate);
 for(const key of ['connectedMaterialScenarioKey','connectedMaterialPercent'])$(key).addEventListener(key==='connectedMaterialScenarioKey'?'change':'input',()=>{
  const id=context?.boundaries?.find(f=>f.properties===context.selected)?.id;
  if(!world?.territories.get(id)?.materialFlow?.hasData)return;
  materialTarget=id;materialYear=world.year;invalidate();
 });
 $('connectedMaterialReset').onclick=()=>{materialTarget=null;materialYear=null;$('connectedMaterialPercent').value='0';invalidate();};
 $('connectedMaterialInspect').addEventListener('change',invalidate);
 $('connectedIndustryIncrement').addEventListener('input',()=>{
  const id=context?.boundaries?.find(f=>f.properties===context.selected)?.id;
  if(!world?.territories.get(id)?.industry)return;
  industryTarget=id;industryYear=world.year;invalidate();
 });
 $('connectedIndustryReset').onclick=()=>{industryTarget=null;industryYear=null;$('connectedIndustryIncrement').value='0';invalidate();};
 $('connectedIndustryInspect').addEventListener('change',invalidate);
 for(const key of ['connectedFreshwaterSector','connectedFreshwaterPercent'])$(key).addEventListener(key==='connectedFreshwaterSector'?'change':'input',()=>{
  const id=context?.boundaries?.find(f=>f.properties===context.selected)?.id;
  if(!world?.territories.get(id)?.freshwater?.consistent)return;
  freshwaterTarget=id;freshwaterYear=world.year;invalidate();
 });
 $('connectedFreshwaterReset').onclick=()=>{freshwaterTarget=null;freshwaterYear=null;$('connectedFreshwaterPercent').value='0';invalidate();};
 $('connectedFoodPercent').addEventListener('input',()=>{
  const id=context?.boundaries?.find(f=>f.properties===context.selected)?.id;
  if(!world?.territories.get(id)?.food?.consistent)return;
  foodTarget=id;foodYear=world.year;invalidate();
 });
 $('connectedFoodReset').onclick=()=>{foodTarget=null;foodYear=null;$('connectedFoodPercent').value='0';invalidate();};
 $('connectedBalanceInspect').addEventListener('change',invalidate);
 for(const key of ['connectedBalanceIncrement','connectedBalanceShare'])$(key).addEventListener('input',()=>{
  const id=context?.boundaries?.find(f=>f.properties===context.selected)?.id,item=$('connectedBalanceInspect').value;
  if(!world?.territories.get(id)?.foodBalance?.[item])return;
  balanceTarget=id;balanceYear=world.year;balanceItem=item;invalidate();
 });
 $('connectedBalanceReset').onclick=()=>{balanceTarget=null;balanceYear=null;balanceItem=null;$('connectedBalanceIncrement').value='0';$('connectedBalanceShare').value='25';invalidate();};
 $('connectedBaseline').onclick=()=>{$('worldYear').value='2023';$('worldYear').dispatchEvent(new Event('input'));};
 $('connectedExit').onclick=()=>{location.href=location.pathname+'?presentation=1';};
 function pick(id){const p=topology?.objects.get(id)??topology?.unlocated.get(id);if(!p)return;if(p.kind==='deposit'&&p.lon!==null){$('connectedGeology').checked=true;if($('connectedGeologyCode').value&&!p.attributes.codes.includes($('connectedGeologyCode').value))$('connectedGeologyCode').value='';}if(p.lon!==null)focus([p.lon,p.lat]);const f=topology.features.get(p.territory);if(f)select(f.properties);objectId=id;lastKey='';tab();redraw();if(simple)doc.querySelector('.territory-panel').scrollTop=0;}
 $('connectedSearch').oninput=()=>{
  const target=$('connectedResults');target.replaceChildren();const q=$('connectedSearch').value.trim().toLowerCase();
  if(!q||!topology)return;
  const matches=[...topology.objects.values(),...topology.unlocated.values()].filter(p=>p.name.toLowerCase().includes(q)).sort((a,b)=>Number(b.name.toLowerCase()===q)-Number(a.name.toLowerCase()===q)||a.tier-b.tier||a.name.localeCompare(b.name));
  target.append(node('small',matches.length+' matches'));
  for(const p of matches.slice(0,12)){const b=node('button',p.name+' · '+p.kind+(p.lon===null?' · no coordinates':''));b.onclick=()=>pick(p.id);target.append(b);}
 };
 function row(target,label,value){const r=node('div');r.className='readout';r.append(node('span',label),node('strong',value));target.append(r);}
 function sync(next){
  context=next;if(!next.boundaries?.length)return null;
  if(!initialized&&next.annual.population?.matched.size&&next.annual.realGdp?.matched.size){
   initialized=true;queueMicrotask(()=>{$('worldYear').value='2023';$('worldYear').dispatchEvent(new Event('input'));const f=context.boundaries.find(f=>f.properties.iso3==='ESP');if(f)select(f.properties);tab();});
  }
  const tk=[next.boundaries,archives.places,archives.registry,archives.geology];
  if(tk.some((v,i)=>v!==lastTopo[i])){topology=buildWorldTopology(next.boundaries,archives.places,archives.registry,archives.geology);lastTopo=tk;lastState=[];objectId=null;}
  const sk=[topology,next.annual.year,...Object.values(next.catalogs),archives.trade,archives.electricity,next.resourceCatalog,archives.minerals,archives.development,archives.sectors,archives.carriers,archives.materials,archives.industry,archives.freshwater,archives.food,archives.foodBalance];
  if(sk.some((v,i)=>v!==lastState[i])){world=buildWorldState(topology,next.annual,{trade:archives.trade,electricity:archives.electricity,resources:next.resourceRows});
   if(archives.minerals){
    for(const g of archives.minerals.groups.values()){
     const m=mineralMap({catalog:archives.minerals,id:g.id,year:world.year,boundaries:next.boundaries});
     for(const [code,r] of m.rows){const t=world.territories.get(topology.byCode.get(code));if(t){if(!t.mineralRecords)t.mineralRecords=[];t.mineralRecords.push(r);}}
    }
   }
   attachDevelopment(world,archives.development);attachEnergyAccounts(world);attachSectorEnergy(world,archives.sectors);attachCarrierEnergy(world,archives.carriers);attachMaterialFlow(world,archives.materials);attachIndustry(world,archives.industry);attachFreshwater(world,archives.freshwater);attachFood(world,archives.food);attachFoodBalance(world,archives.foodBalance);
   lastState=sk;lastKey='';}
  if(archives.minerals&&referenceTopology!==topology){
   const records=new Map();
   for(const g of archives.minerals.groups.values())for(const [code,r] of mineralMap({catalog:archives.minerals,id:g.id,year:2025,boundaries:next.boundaries}).rows){
    const tid=topology.byCode.get(code);if(!tid)continue;if(!records.has(tid))records.set(tid,[]);records.get(tid).push(r);
   }
   referenceMinerals={year:2025,records};referenceTopology=topology;
  }
  const mineralReference=$('connectedMineralYear').value==='2025'?referenceMinerals:null;
  const id=next.boundaries.find(f=>f.properties===next.selected)?.id;
  if(objectId&&topology.objects.get(objectId)?.territory&&topology.objects.get(objectId).territory!==id)objectId=null;
  if(shockYear!==null&&shockYear!==world.year){shockTarget=null;shockYear=null;$('connectedShock').value='0';$('connectedFeedback').value='0';}
  if(energyYear!==null&&energyYear!==world.year){energyTarget=null;energyYear=null;$('connectedAdditionalDemand').value='0';$('connectedAdditionalSupply').value='0';}
  if(sectorYear!==null&&sectorYear!==world.year){sectorTarget=null;sectorYear=null;$('connectedSectorPercent').value='0';}
  if(carrierYear!==null&&carrierYear!==world.year){carrierTarget=null;carrierYear=null;$('connectedCarrierPercent').value='0';}
  if(materialYear!==null&&materialYear!==world.year){materialTarget=null;materialYear=null;$('connectedMaterialPercent').value='0';}
  if(industryYear!==null&&industryYear!==world.year){industryTarget=null;industryYear=null;$('connectedIndustryIncrement').value='0';}
  if(freshwaterYear!==null&&freshwaterYear!==world.year){freshwaterTarget=null;freshwaterYear=null;$('connectedFreshwaterPercent').value='0';}
  if(foodYear!==null&&foodYear!==world.year){foodTarget=null;foodYear=null;$('connectedFoodPercent').value='0';}
  if(balanceYear!==null&&balanceYear!==world.year){balanceTarget=null;balanceYear=null;balanceItem=null;$('connectedBalanceIncrement').value='0';$('connectedBalanceShare').value='25';}
  if(transitionYear!==null&&transitionYear!==world.year)clearTransition();
  if(simulation){
   const current=startSimulation(world.territories.get(simulation.target),world.year);
   if(!current||simulation.year!==world.year||JSON.stringify(current.base)!==JSON.stringify(simulation.base))simulation=null;
  }
  const transitionAssumptions={transport:Number($('worldTransitionTransport').value),industry:Number($('worldTransitionIndustry').value),renewables:Number($('worldTransitionRenewables').value)};
  const balanceInspect=$('connectedBalanceInspect').value,balanceIncrement=Number($('connectedBalanceIncrement').value),balanceShare=Number($('connectedBalanceShare').value);
  const foodPercent=Number($('connectedFoodPercent').value);
  const freshwaterSector=$('connectedFreshwaterSector').value,freshwaterPercent=Number($('connectedFreshwaterPercent').value);
  const industryIncrement=Number($('connectedIndustryIncrement').value),industryInspect=$('connectedIndustryInspect').value;
  const materialKey=$('connectedMaterialScenarioKey').value,materialPercent=Number($('connectedMaterialPercent').value),materialInspect=$('connectedMaterialInspect').value;
  const carrierSector=$('connectedCarrierSector').value,carrierPercent=Number($('connectedCarrierPercent').value),carrierInspect=$('connectedCarrierInspect').value;
  const sectorKey=$('connectedSectorKey').value,sectorPercent=Number($('connectedSectorPercent').value);
  const additionalDemand=Number($('connectedAdditionalDemand').value),additionalSupply=Number($('connectedAdditionalSupply').value);
  const fraction=Number($('connectedShock').value)/100;
  const target=shockTarget??id;
  const metricsEnabled=[['population','connectedPopulation'],['realGdp','connectedEconomy'],['generation','connectedEnergy'],['finalEnergy','connectedFinalEnergy'],['industryEnergy','connectedIndustryEnergy'],['transportEnergy','connectedTransportEnergy'],['oilFinal','connectedOil'],['gasFinal','connectedGas'],['primaryEnergy','connectedPrimaryEnergy'],['extraction','connectedExtraction'],['materialUse','connectedMaterialUse'],['fossilMass','connectedFossilMass'],['clinkerOutput','connectedClinker'],['cementSold','connectedCement'],['waterWithdrawal','connectedWaterWithdrawal'],['waterStress','connectedWaterStress'],['cerealProduction','connectedCerealProduction'],['cerealYield','connectedCerealYield'],['agriculturalLand','connectedAgriculturalLand'],['foodCalories','connectedFoodCalories'],['foodProtein','connectedFoodProtein'],['cerealFeed','connectedCerealFeed'],['electricityAccess','connectedAccess'],['internet','connectedInternet'],['ppp','connectedPPP'],['longevity','connectedLongevity'],['urban','connectedUrban']].filter(([,key])=>$(key).checked).map(([key])=>key);
  const placesEnabled=[['city','connectedObjects'],['airport','connectedAirports'],['port','connectedPorts'],['deposit','connectedGeology']].filter(([,key])=>$(key).checked).map(([key])=>key);
  const geologyCode=$('connectedGeologyCode').value||null;
  const k=JSON.stringify([simulation?.target,simulation?.steps,transitionTarget,transitionAssumptions,activePreset,$('connectedFeedback').value,balanceTarget,balanceItem,balanceInspect,balanceIncrement,balanceShare,foodTarget,foodPercent,freshwaterTarget,freshwaterSector,freshwaterPercent,water.revision,liveEarth.revision,industryTarget,industryIncrement,industryInspect,materialTarget,materialKey,materialPercent,materialInspect,carrierTarget,carrierSector,carrierPercent,carrierInspect,sectorTarget,sectorKey,sectorPercent,energyTarget,additionalDemand,additionalSupply,metricsEnabled,placesEnabled,geologyCode,$('connectedMineralLayer').checked,$('connectedMineralYear').value,$('connectedAllSymbols').checked,$('connectedSurface').value,id,objectId,fraction,target,$('connectedFlows').value,$('connectedGrid').checked,$('connectedObjects').checked,$('connectedMotion').checked,$('connectedGlobal').checked,loaded]);
  if(k===lastKey)return scene;lastKey=k;
  const scenario=target&&world.territories.has(target)?shockImports(world,target,fraction):null;
  const feedback=Number($('connectedFeedback').value)/100;
  const cascade=fraction>0&&target&&world.territories.has(target)?tradeCascade(world,target,fraction,feedback):null;
  const edges=selectWorldEdges(world,id,$('connectedFlows').value,5);
  if(cascade&&feedback>0&&['both','merchandise'].includes($('connectedFlows').value)){
   const top=world.edges.filter(e=>cascade.affected.has(e.id)).sort((a,b)=>cascade.affected.get(a.id).delta-cascade.affected.get(b.id).delta||a.id.localeCompare(b.id)).slice(0,20);
   for(const e of top)if(!edges.some(x=>x.id===e.id))edges.push(e);
   // Ensure the second-order network is visible rather than only the original shock.
   const indirect=world.edges.filter(e=>(cascade.affected.get(e.id)?.round??0)>0).sort((a,b)=>cascade.affected.get(a.id).delta-cascade.affected.get(b.id).delta).slice(0,8);
   for(const e of indirect)if(!edges.some(x=>x.id===e.id))edges.push(e);
  }
  const extra=fraction&&scenario?[...world.incident.get(id)??[]].filter(e=>['both','merchandise'].includes($('connectedFlows').value)&&scenario.affected.has(e.id)&&!edges.some(x=>x.id===e.id)):[];
  edges.push(...extra.slice(0,8));
  if($('connectedGlobal').checked)for(const kind of ['merchandise','electricity']){
   if($('connectedFlows').value!=='both'&&$('connectedFlows').value!==kind)continue;
   const major=world.edges.filter(e=>e.kind===kind&&edgeValue(e)>0).sort((a,b)=>edgeValue(b)-edgeValue(a)||a.id.localeCompare(b.id)).slice(0,18);
   for(const e of major)if(!edges.some(x=>x.id===e.id))edges.push(e);
  }
  const layers=composeWorldLayers(world,{selectedId:id,metrics:metricsEnabled,mineral:$('connectedMineralLayer').checked,places:placesEnabled,allSymbols:$('connectedAllSymbols').checked,objectId,mineralReference,geologyCode});
  const energyNode=world.territories.get(energyTarget),energyScenario=energyNode?.energyAccount&&(additionalDemand||additionalSupply)?energyExpansion(energyNode.energyAccount,{additionalDemandTWh:additionalDemand,additionalWindSolarTWh:additionalSupply}):null;
  if(energyScenario&&energyNode.anchor)for(const [key,v,color,offset] of [['modeledDemand',additionalDemand,0xffabce,-3],['modeledSupply',additionalSupply,0xc3ff96,-2]])if(v>0)layers.symbols.push({id:energyTarget+':'+key,territory:energyTarget,key,anchor:energyNode.anchor,value:v,unit:'TWh/year increment',color,offset,height:symbolHeight(v,1),year:world.year,kind:'hypothetical'});
  const sectorNode=world.territories.get(sectorTarget),sectorScenario=sectorNode?.sectorEnergy&&sectorPercent>0?sectorSaving(sectorNode.sectorEnergy,sectorKey,sectorPercent):null;
  if(sectorScenario&&sectorNode.anchor&&sectorScenario.totalSaved>0)layers.symbols.push({id:sectorTarget+':sectorSaving',territory:sectorTarget,key:'sectorSaving',anchor:sectorNode.anchor,value:sectorScenario.totalSaved,unit:'TWh/year saved',color:0xffe6a3,offset:-7,height:symbolHeight(sectorScenario.totalSaved,1),year:world.year,kind:'hypothetical'});
  const carrierNode=world.territories.get(carrierTarget),carrierScenario=carrierNode?.carrierEnergy&&carrierPercent>0?carrierSubstitution(carrierNode.carrierEnergy,carrierSector,carrierPercent):null;
  const materialNode=world.territories.get(materialTarget),materialScenario=materialNode?.materialFlow&&materialPercent>0?materialImportScenario(materialNode.materialFlow,materialKey,materialPercent):null;
  if(materialScenario&&materialNode.anchor&&materialScenario.importReduction>0)layers.symbols.push({id:materialTarget+':materialImportCut',territory:materialTarget,key:'materialImportCut',anchor:materialNode.anchor,value:materialScenario.importReduction,unit:'Mt/year reduction',color:0xf6a37b,offset:12,height:symbolHeight(materialScenario.importReduction,1),year:world.year,kind:'hypothetical'});
  const industryNode=world.territories.get(industryTarget),industryScenario=industryNode?.industry&&industryIncrement>0?clinkerExpansion(industryNode.industry,industryIncrement):null;
  if(industryScenario&&industryNode.anchor)for(const [key,v,unit,color,offset] of [['clinkerExtra',industryIncrement,'Mt/year',0xf3cb8a,15],['dryMixExtra',industryScenario.dryMixMt,'Mt/year',0xc7ad80,16],['thermalExtra',industryScenario.thermalTWh,'TWh/year',0xf58a68,17]])layers.symbols.push({id:industryTarget+':'+key,territory:industryTarget,key,anchor:industryNode.anchor,value:v,unit,color,offset,height:symbolHeight(v,1),year:world.year,kind:'hypothetical'});
  const freshwaterNode=world.territories.get(freshwaterTarget),freshwaterScenario=freshwaterNode?.freshwater&&freshwaterPercent>0?waterSaving(freshwaterNode.freshwater,freshwaterSector,freshwaterPercent):null;
  const foodNode=world.territories.get(foodTarget),foodScenario=foodNode?.food&&foodPercent!==0?yieldScenario(foodNode.food,foodPercent):null;
  const balanceNode=world.territories.get(balanceTarget),balanceBase=balanceNode?.foodBalance?.[balanceItem],balanceScenario=balanceBase&&balanceIncrement>0?additionalFoodSupply(balanceBase,balanceIncrement,balanceShare):null;
  const scenarioTarget=simulation?.target??transitionTarget,transitionNode=world.territories.get(scenarioTarget),transition=simulation?simulationResult(simulation):transitionNode?transitionScenario(transitionNode,world.year,transitionAssumptions):null;
  if(transition&&transitionNode.anchor){
   const add=(key,value,color,offset)=>{if(value>0)layers.symbols.push({id:scenarioTarget+':'+key,territory:scenarioTarget,key,anchor:transitionNode.anchor,value,unit:'TWh/year increment',color,offset,height:symbolHeight(value,1),year:world.year,kind:'hypothetical'});};
   add('transitionElectricity',Math.abs(transition.deltaDemand),0xf3b583,-2);
   add('transitionRenewables',transition.renewables,0x83dfaf,2);
  }
  scene={...layers,water:water.scene,liveEvents:liveEarth.records,surface:$('connectedSurface').value,terrain:archives.terrain??null,edges:edges.map(e=>({...e,start:world.territories.get(e.source).anchor,end:world.territories.get(e.target).anchor,modeled:cascade?.affected.get(e.id)??scenario?.affected.get(e.id)??null})),grid:$('connectedGrid').checked,motion:$('connectedMotion').checked,selectedId:id,world,cascade,transition,energyScenario,sectorScenario,carrierScenario,materialScenario,industryScenario,freshwaterScenario,foodScenario,balanceScenario};
  const t=world.territories.get(id),c=world.coverage;
  const counts=Object.entries(layers.counts).map(([key,v])=>key+': '+v.rendered+'/'+v.eligible);
  $('connectedLayerStatus').textContent=layers.objects.filter(p=>p.kind!=='deposit').length.toLocaleString('en')+' enabled place records · '+layers.objects.filter(p=>p.kind==='deposit').length.toLocaleString('en')+' enabled geological points · '+scene.edges.length+' displayed links · '+(counts.join(' · ')||'no territory symbols')+($('connectedMineralLayer').checked?' · USGS '+(mineralReference?.year??world.year)+' reference marks':'')+(scene.surface!=='reference'&&!scene.terrain?' · surface unavailable':'');
  $('connectedStatus').textContent=(loaded?(archiveFailures.length?'Unavailable archives: '+archiveFailures.join(', '):'World ready'):'Loading archives')+' · '+world.territories.size+' territories · '+topology.placeCount.toLocaleString('en')+' places · '+(topology.geology?topology.geology.records.length+topology.geology.unlocated.length:0).toLocaleString('en')+' geological records · '+world.edges.length.toLocaleString('en')+' links';
  $('connectedCaption').textContent='WORLD STATE / '+world.year+(scenario?.fraction?' / HYPOTHETICAL EXPOSURE':' / OBSERVATIONS');
  $('connectedName').textContent=t?.name??'Select a territory';
  const eligible=!!(t&&transitionScenario(t,world.year));
  $('worldTransitionStart').disabled=!eligible;
  $('worldTransitionStart').textContent=transitionTarget===id?'Restart transition here':'Run transition for selected country';
  $('worldTransitionStatus').textContent=transitionTarget?'Active: '+(transitionNode?.name??'Unavailable')+' · '+world.year:eligible?'Ready · matching annual energy accounts':'Requires matching Eurostat and Ember accounts for the selected year.';
  $('worldTransitionInputs').hidden=!transitionTarget;
  for(const [key,value,unit] of [['Transport',transitionAssumptions.transport,'%'],['Industry',transitionAssumptions.industry,'%'],['Renewables',transitionAssumptions.renewables,' TWh']])$('worldTransition'+key+'Value').textContent=value+unit;
  $('worldSimulationStart').disabled=!eligible;
  $('worldSimulationStatus').textContent=simulation?'Active · '+simulation.name+' · '+simulation.steps.length+' decisions':eligible?'Ready · start a sequential experiment':'Matching annual energy accounts required.';
  $('worldSimulationActions').hidden=!simulation;
  for(const b of doc.querySelectorAll('[data-simulation-action]'))b.disabled=!advanceSimulation(simulation,b.dataset.simulationAction);
  $('worldSimulationUndo').disabled=!simulation?.steps.length;
  renderSimulation($('worldSimulationTimeline'),simulation,simulation?transition:null);
  renderTransition($('worldTransitionResult'),transition,{active:!!transitionTarget||!!simulation});
  $('worldTransitionMap').hidden=!transition;
  if(transition){
   $('worldTransitionMapTarget').textContent=transition.name+' · '+world.year+(simulation?' · step '+simulation.steps.length:'');
   $('worldTransitionMapDemand').textContent=(transition.deltaDemand>0?'+':'')+n(transition.deltaDemand,'TWh');
   $('worldTransitionMapGeneration').textContent='+'+n(transition.renewables,'TWh');
   $('worldTransitionMapGap').textContent=n(transition.additionalSupplyNeeded||transition.incrementalExcess,'TWh');
   $('worldTransitionMapGapLabel').textContent=transition.additionalSupplyNeeded>0?'Additional annual supply required':'Incremental supply excess';
  }
  const foodMap=$('worldFoodMap');foodMap.hidden=!balanceScenario||!!transition||!!cascade?.affected.size;
  if(balanceScenario){
   $('worldFoodMapTarget').textContent=balanceNode.name+' · '+world.year;
   $('worldFoodMapFood').textContent=n(balanceScenario.additionalFood,'Mt');
   $('worldFoodMapFeed').textContent=n(balanceScenario.additionalFeed,'Mt');
   $('worldFoodMapSupply').textContent=n(balanceScenario.modeledSupply,'Mt');
   $('worldFoodMapAllocation').style.width=balanceShare+'%';
  }
  $('worldCouncilOpen').disabled=!t||!loaded;
  council.refresh();
  const impact=$('worldImpact');impact.hidden=!cascade?.affected.size;
  if(cascade?.affected.size){
   $('worldImpactTarget').textContent=world.territories.get(target)?.name+' · '+Math.round(fraction*100)+'% import reduction';
   $('worldImpactDirect').textContent=n(-cascade.direct.delta,'USD');
   $('worldImpactIndirect').textContent=n(cascade.indirect,'USD');
   $('worldImpactSuppliers').textContent=String(cascade.suppliers.size);
   $('worldImpactIndirectGroup').hidden=!feedback;
  }
  $('connectedFeedbackValue').textContent=Math.round(feedback*100)+'%';
  $('connectedFeedback').disabled=!fraction||!scenario?.affected.size;
  const brief=territoryBrief(world,t,activePreset);
  if(brief&&activePreset==='explore'&&t?.feature?.properties){
   brief.trends={};
   for(const [label,metric] of [['People','population'],['Economy','real-gdp'],['Electricity','generation']]){
    const history=briefHistory.query({boundaries:context.boundaries,catalogs:context.catalogs,metric,features:[t.feature.properties],first:Math.max(1960,world.year-9),last:world.year});
    brief.trends[label]=history.series[0]?.points??[];
   }
  }
  renderWorldBrief($('worldBrief'),brief,cascade,{targetName:world.territories.get(target)?.name,mode:key=>preset(key),peer:pid=>{const peer=world.territories.get(pid);if(peer){objectId=null;select(peer.feature.properties);focus(peer.anchor);}}});

  $('connectedShockValue').textContent=Math.round(fraction*100)+'%';
  $('connectedShock').disabled=!id||!world.incident.get(id)?.some(e=>e.kind==='merchandise'&&e.target===id);
  $('connectedShockSummary').textContent=fraction&&scenario?.affected.size?n(scenario.delta,'USD')+' direct gross supplier export exposure from '+world.territories.get(target).name+' import shock · '+scenario.suppliers.size+' mapped suppliers. Not GDP loss.':scenario?.affected.size?'Adjust the slider to test a reduction in mapped merchandise imports.':'No mapped merchandise observations; choose 2023.';
  $('connectedCoverage').textContent='BACI '+(c.merchandise.available?c.merchandise.mapped+'/'+c.merchandise.sourceRows+' positive edges placed':'unavailable')+' · Eurostat '+(c.electricity.available?c.electricity.mapped+'/'+c.electricity.sourceRows+' positive-report edges placed':'unavailable')+' · statistical links, not physical routes.';
  const metrics=$('connectedMetrics');metrics.replaceChildren();
  if(t)for(const [label,value,unit] of [['Population',t.metrics.population,'people'],['Real GDP',t.metrics.realGdp,'2015 USD'],['Generation',t.metrics.generation,'TWh'],['Demand',t.metrics.demand,'TWh'],['Generation − demand',t.derived.annualElectricityDifference,'TWh'],['Exports (goods/services)',t.metrics.exports,'USD'],['Imports (goods/services)',t.metrics.imports,'USD'],['Resource rents',t.resourceRents?.value,'% GDP']])row(metrics,label,n(value,unit));
  if(fraction&&scenario&&id!==target&&scenario.suppliers.has(id))row(metrics,'Modeled supplier export change',n(scenario.suppliers.get(id),'USD FOB'));
  const energy=$('connectedEnergyAccount');energy.replaceChildren();
  $('connectedAdditionalDemand').disabled=$('connectedAdditionalSupply').disabled=!t?.energyAccount;
  $('connectedEnergyAssumptions').textContent=(energyScenario?'Scenario for '+energyNode.name+' · '+world.year:'Select a territory with annual electricity observations')+' · demand +'+additionalDemand+' TWh · wind/solar +'+additionalSupply+' TWh.';
  const a=t?.energyAccount;
  if(a){
   energy.append(node('p',ENERGY_MEANING.story));
   const account=node('div');
   for(const [label,v,unit] of [['Generation',a.generation,'TWh'],['Reported net imports (signed)',a.netImports,'TWh'],['Reported demand',a.demand,'TWh'],['Generation + net imports − demand',a.balance,'TWh'],['Fuel-mix sum − reported generation',a.mixDifference,'TWh'],['Fossil generation',a.fossilTWh,'TWh'],['Low-carbon generation (incl. nuclear)',a.lowCarbonTWh,'TWh'],['Low-carbon share',a.lowCarbonShare,'%'],['Installed generation capacity',a.capacityGW,'GW'],['Generation emissions',a.emissionsMtCO2e,'MtCO2e'],['Generation carbon intensity',a.carbonIntensity,'gCO2e/kWh'],['Demand per person',a.demandPerPersonKWh,'kWh/person'],['Demand per real GDP',a.demandPerRealGdp,'kWh/2015 USD']])row(account,label,n(Math.abs(v??1)<1e-10?0:v,unit));
   energy.append(account);
   const mix=node('details');mix.append(node('summary','Fuel mix · nine source categories'));
   for(const [fuel,v] of Object.entries(a.mix))row(mix,fuel,n(v,'TWh'));energy.append(mix);
   const reports=node('details');reports.append(node('summary','Mapped bilateral reports · separate perspectives'));
   for(const [label,v] of [['Incoming · exporter report',a.bilateral.incomingExporter],['Incoming · importer report',a.bilateral.incomingImporter],['Outgoing · exporter report',a.bilateral.outgoingExporter],['Outgoing · importer report',a.bilateral.outgoingImporter]])row(reports,label,n(v,'TWh'));
   reports.append(node('small','Partial EU-27 mapped positive edges only. Reporter totals are distinct; not national net imports.'));energy.append(reports);
   const source=node('a','Ember yearly electricity data');source.href=ENERGY_MEANING.source;source.target='_blank';source.rel='noopener noreferrer';energy.append(source,node('p',ENERGY_MEANING.limits));
  }else energy.append(node('p','No admitted electricity observation for selected territory/year.'));
  const model=$('connectedEnergyScenario');model.replaceChildren();
  if(energyScenario){
   model.append(node('h3','Annual energy scenario · '+energyNode.name),node('p','Hypothetical increments; observed account unchanged.'));
   for(const [label,v,unit] of [['Additional demand',additionalDemand,'TWh'],['Additional wind/solar',additionalSupply,'TWh'],['Incremental supply required',energyScenario.incrementalSupplyRequiredTWh,'TWh'],['Incremental excess',energyScenario.incrementalExcessTWh,'TWh'],['Modeled generation',energyScenario.generationTWh,'TWh'],['Modeled demand',energyScenario.demandTWh,'TWh'],['Modeled annual residual',energyScenario.modeledResidualTWh,'TWh'],['Modeled low-carbon share',energyScenario.lowCarbonShare,'%']])row(model,label,n(Math.abs(v??1)<1e-10?0:v,unit));
   model.append(node('small',energyScenario.scope));
  }
  const sectors=$('connectedSectorAccount');sectors.replaceChildren();
  const sec=t?.sectorEnergy,sectorModel=$('connectedSectorScenario');sectorModel.replaceChildren();
  $('connectedSectorKey').disabled=$('connectedSectorPercent').disabled=!sec;
  $('connectedSectorState').textContent=sectorTarget&&sectorPercent?'Scenario target: '+sectorNode?.name+' · '+sectorPercent+'%':'Choose a sector and percentage reduction.';
  if(sec){
   sectors.append(node('p',SECTOR_MEANING.story),node('p',sec.year+' · All final energy: '+n(sec.rows.total.total,'TWh')+' · electricity: '+n(sec.rows.total.electricity,'TWh')));
   const total=sec.rows.total;
   row(sectors,'Electricity share of final energy',n(total.electricShare,'%'));
   row(sectors,'Other final energy',n(total.nonElectric,'TWh'));
   const chart=node('div');chart.className='sector-chart';
   for(const s of Object.values(sec.rows).slice(1)){
    const card=node('div');card.className='sector-row';
    const title=node('div',s.label+' · '+n(s.total,'TWh'));title.className='sector-label';card.append(title);
    const track=node('div');track.className='sector-track';
    const bar=node('div');bar.className='sector-bar';
    if(total.total>0&&s.total!==null){bar.style.width=Math.min(100,100*s.total/total.total)+'%';const electric=node('div');electric.className='sector-electric';if(s.electricShare!==null)electric.style.width=Math.min(100,s.electricShare)+'%';else {electric.hidden=true;bar.style.background='#596873';}bar.append(electric);track.append(bar);}
    card.append(track,node('small','Electricity '+n(s.electricity,'TWh')+' · '+n(s.electricShare,'%')+(s.status==='inconsistent_subset'?' · source inconsistency; share withheld':'')));chart.append(card);
   }
   sectors.append(chart,node('small','Teal = electricity within final energy; beige = other energy. Gray = subset comparison unavailable or inconsistent. Eurostat published zero may also represent negligible, missing or confidential quantities.'));
   const d=node('details');d.append(node('summary','Source accounting and scope'));row(d,'Final energy total − sectors',n(sec.totalResidual,'TWh'));row(d,'Electricity total − sectors',n(sec.electricityResidual,'TWh'));d.append(node('p',sec.scope),node('p',SECTOR_MEANING.limits));sectors.append(d);
   const source=node('a','Eurostat nrg_bal_c · source and terms');source.href=sec.source;source.target='_blank';source.rel='noopener noreferrer';sectors.append(source,node('small','Adapted from Eurostat. Eurostat is not responsible for the adaptation.'));
  }else sectors.append(node('p',archives.sectors?'No eligible EU27 member record for this territory/year. Coverage 1990–2024.':'Checking Eurostat sector archive…'));
  const eu=sectorAccount(archives.sectors,'EU27_2020',world.year);
  if(eu){const d=node('details');d.append(node('summary','Published EU27 aggregate · '+world.year));row(d,'Final energy',n(eu.rows.total.total,'TWh'));row(d,'Electricity',n(eu.rows.total.electricity,'TWh'));row(d,'Electricity share',n(eu.rows.total.electricShare,'%'));d.append(node('small','Publisher aggregate, not a sum of mapped territories.'));sectors.append(d);}
  if(sectorScenario){
   sectorModel.append(node('h3','Sector scenario · '+sectorNode.name),node('p',SECTORS.find(s=>s.key===sectorKey).label+' · '+sectorPercent+'% reduction'));
   for(const [label,v] of [['Final energy saved',sectorScenario.totalSaved],['Electricity saved (subset)',sectorScenario.electricitySaved],['Non-electric energy saved',sectorScenario.nonElectricSaved],['Modeled final energy total',sectorScenario.modeledTotal],['Modeled final electricity',sectorScenario.modeledElectricity]])row(sectorModel,label,n(v,'TWh'));
   sectorModel.append(node('small',sectorScenario.scope));
  }else if(sectorPercent>0&&sectorTarget)sectorModel.append(node('p','Scenario withheld: source subset or scope inconsistent.'));
  const carriers=$('connectedCarrierAccount');carriers.replaceChildren();
  const ca=t?.carrierEnergy,carrierModel=$('connectedCarrierScenario');carrierModel.replaceChildren();
  $('connectedCarrierSector').disabled=$('connectedCarrierPercent').disabled=!ca;
  if(ca){
   carriers.append(node('p',CARRIER_MEANING.story));
   const stages=node('div');stages.className='energy-stages';
   for(const [title,entries] of [
    ['01 · Supply',[['Primary production',ca.flows.PPRD.value],['Imports',ca.flows.IMP.value],['Exports',ca.flows.EXP.value],['Stock changes (signed)',ca.flows.STK_CHG.value],['Gross available energy',ca.flows.GAE.value],['After international bunkers / aviation',ca.netSupply]]],
    ['02 · Transformation',[['Transformation input (energy)',ca.flows.TI_E.value],['Transformation input (non-energy)',ca.flows.TI_NE.value],['Transformation output',ca.flows.TO.value],['Input − output',ca.transformationDifference],['Energy branch own use',ca.flows.NRG_E.value],['Distribution losses',ca.flows.DL.value]]],
    ['03 · Final use',[['Final non-energy use',ca.flows.FC_NE.value],['Final energy use',ca.flows.FC_E.value],['Statistical difference',ca.finalResidual]]]
   ]){
    const d=node('details');d.open=true;d.append(node('summary',title));for(const [label,v] of entries)row(d,label,n(Math.abs(v??1)<1e-10?0:v,'TWh'));stages.append(d);
   }
   carriers.append(stages,node('small','Stages are successive accounts, not additive. Transformation includes physical and statistical conversions. Residuals are retained.'));
   const mix=ca.sectors[carrierInspect],total=mix.TOTAL.value;
   carriers.append(node('h3','Final energy product mix · '+ca.year));
   for(const [key,label] of PRODUCTS.slice(1)){
    const o=mix[key],r=node('div');r.className='sector-row';
    r.append(node('div',label+' · '+n(o.value,'TWh')));
    const track=node('div');track.className='sector-track';
    if(o.value!==null&&total>0){const bar=node('div');bar.className='sector-bar';bar.style.width=Math.min(100,100*o.value/total)+'%';track.append(bar);}
    r.append(track);if(o.status!=='published')r.append(node('small',o.status.replaceAll('_',' ')));carriers.append(r);
   }
   const source=node('a','Eurostat methodology and source');source.href='https://ec.europa.eu/eurostat/statistics-explained/index.php?title=Energy_balance_-_new_methodology';source.target='_blank';source.rel='noopener noreferrer';
   carriers.append(source,node('p',CARRIER_MEANING.limits));
  }else carriers.append(node('p',archives.carriers?'No eligible exact-year EU27 account.':'Checking Eurostat product archive…'));
  $('connectedCarrierState').textContent=carrierTarget&&carrierPercent?'Scenario target: '+carrierNode?.name+' · '+carrierPercent+'%':'Choose a sector and oil substitution percentage.';
  if(carrierScenario){
   carrierModel.append(node('h3','Equal-energy substitution · '+carrierNode.name));
   for(const [label,v] of [['Oil before',carrierScenario.oilBefore],['Oil after',carrierScenario.oilAfter],['Electricity before',carrierScenario.electricBefore],['Electricity after',carrierScenario.electricAfter],['Energy transferred',carrierScenario.transfer],['Unchanged sector total',carrierScenario.sectorTotal]])row(carrierModel,label,n(v,'TWh'));
   carrierModel.append(node('small',carrierScenario.scope));
  }else if(carrierTarget&&carrierPercent)carrierModel.append(node('p','Scenario withheld: source quantities absent, ambiguous zero or inconsistent.'));
  const mat=$('connectedMaterialAccount'),matModel=$('connectedMaterialModel');mat.replaceChildren();matModel.replaceChildren();
  const ma=t?.materialFlow,selectedMaterial=ma?.materials[materialInspect];
  $('connectedMaterialScenarioKey').disabled=$('connectedMaterialPercent').disabled=!ma?.hasData;
  $('connectedMaterialState').textContent=materialTarget&&materialPercent?'Scenario target: '+materialNode?.name+' · '+materialPercent+'%':'Select a material and reduction in physical imports.';
  const names={DE:'Domestic extraction',IMP:'Physical imports',EXP:'Physical exports',DMC:'Domestic material consumption',DMI:'Direct material inputs',PTB:'Physical trade balance'};
  if(ma?.hasData&&selectedMaterial){
   mat.append(node('p',MATERIAL_MEANING.story),node('h3',selectedMaterial.label+' · '+ma.year));
   for(const f of FLOWS){const r=selectedMaterial.flows[f];row(mat,names[f],n(r.value,'Mt')+(r.flag?' ['+r.flag+']':''));if(r.status!=='published')mat.append(node('small',r.status));}
   row(mat,'Imports / direct material inputs',n(selectedMaterial.grossImportShare,'%'));
   row(mat,'Extraction + imports − exports − DMC',n(Math.abs(selectedMaterial.dmcResidual??1)<1e-10?0:selectedMaterial.dmcResidual,'Mt'));
   const graph=node('div');graph.className='material-graph';
   for(const [label,f] of [['Extraction','DE'],['Imports','IMP'],['Exports','EXP'],['Domestic use','DMC']]){
    const v=selectedMaterial.flows[f].value,r=node('div');r.className='sector-row';r.append(node('div',label+' · '+n(v,'Mt')));
    const track=node('div');track.className='sector-track';const max=Math.max(0,...['DE','IMP','EXP','DMC'].map(k=>selectedMaterial.flows[k].value??0));
    if(v!==null&&v>=0&&max>0){const bar=node('div');bar.className='sector-bar';bar.style.width=100*v/max+'%';bar.style.background=f==='EXP'?'#d8a57e':'#81c9bb';track.append(bar);}r.append(track);graph.append(r);
   }
   mat.append(graph);
   const contextBox=node('details');contextBox.append(node('summary','Related systems · same territory and year'));
   if(t.carrierEnergy)row(contextBox,'Final energy (separate energy account)',n(t.carrierEnergy.flows.FC_E.value,'TWh'));
   if(t.sectorEnergy)row(contextBox,'Industry final energy (separate account)',n(t.sectorEnergy.rows.industry.total,'TWh'));
   contextBox.append(node('p','Explore mineral geology and production in the resource inspector. Gross ore mass is not contained metal; no conversion recipe or industrial production response is assumed.'));
   mat.append(contextBox);
   const a=node('a','Eurostat material flow accounts · source and methods');a.href=MATERIAL_MEANING.source;a.target='_blank';a.rel='noopener noreferrer';mat.append(a,node('p',MATERIAL_MEANING.limits),node('small','Adapted from Eurostat; Eurostat is not responsible for the adaptation.'));
  }else mat.append(node('p',archives.materials?'No eligible material observation in selected territory/year.':'Checking Eurostat material archive…'));
  if(materialScenario){matModel.append(node('h3','Physical import scenario · '+materialNode.name),node('p',materialNode.materialFlow.materials[materialKey].label));for(const [label,v] of [['Import reduction',materialScenario.importReduction],['Modeled imports',materialScenario.modeledImports],['Baseline domestic material consumption',materialScenario.baselineDMC],['Modeled domestic material consumption',materialScenario.modeledDMC],['Modeled direct inputs',materialScenario.modeledInputs]])row(matModel,label,n(v,'Mt'));matModel.append(node('small',materialScenario.scope));}
  else if(materialTarget&&materialPercent)matModel.append(node('p','Scenario withheld: incomplete, flagged, inconsistent or negative modeled account.'));
  const ind=$('connectedIndustryAccount'),indModel=$('connectedIndustryModel');ind.replaceChildren();indModel.replaceChildren();
  const ia=t?.industry,ip=ia?.products[industryInspect];
  const base=ia?.products['23511100']?.actual;
  $('connectedIndustryIncrement').disabled=!base||base.value===null||base.flag!==null||base.roundingBase!==null;
  if(ia&&ip){
   ind.append(node('p',INDUSTRY_MEANING.story),node('h3',ip.label+' · '+ia.year));
   for(const [label,r] of [['Sold production',ip.sold],['Actual production',ip.actual],['Physical imports',ip.imports],['Physical exports',ip.exports],['Own-account production sold',ip.own],['Subcontracted production sold',ip.subcontracted]]){
    row(ind,label,n(r.value,'Mt')+(r.flag?' ['+r.flag+']':''));if(r.value===null||r.flag)ind.append(node('small',r.status+(r.roundingBase===null?'':' · source rounding base '+r.roundingBase)));
   }
   row(ind,'Sold production value',n(ip.soldValueEUR,'EUR')+(ip.soldValueFlag?' ['+ip.soldValueFlag+']':''));
   const chain=node('div');chain.className='industry-chain';
   for(const [code,label,field] of [['08112050','01 · Limestone for lime/cement','actual'],['23511100','02 · Clinker','actual'],['23511210','03 · Portland cement','sold']]){
    const p=ia.products[code],card=node('div');card.append(node('strong',label),node('p',n(p[field].value,'Mt')+' · '+field+' production'+(p[field].flag?' ['+p[field].flag+']':'')));chain.append(card);
   }
   ind.append(chain,node('small','Conceptual process sequence; national product quantities are not measured transfers between factories. No summed output across stages.'));
   if(t.materialFlow)row(ind,'Limestone & gypsum extraction (MFA, wider scope)',n(t.materialFlow.materials.MF36.flows.DE.value,'Mt'));
   if(t.sectorEnergy)row(ind,'All industry final energy (separate scope)',n(t.sectorEnergy.rows.industry.total,'TWh'));
   for(const [label,url] of [['Sold production / trade · PRODCOM DS-059358','https://ec.europa.eu/eurostat/databrowser/view/DS-059358/default/table'],['Actual production · DS-059359','https://ec.europa.eu/eurostat/databrowser/view/DS-059359/default/table']]){const a=node('a',label);a.href=url;a.target='_blank';a.rel='noopener noreferrer';ind.append(a,node('p',''));}
   ind.append(node('small',INDUSTRY_MEANING.limits),node('p','Adapted from Eurostat; Eurostat is not responsible for the adaptation.'));
  }else ind.append(node('p',archives.industry?'No eligible 2023–2024 PRODCOM record for this territory/year.':'Checking PRODCOM archive…'));
  $('connectedIndustryState').textContent=industryTarget&&industryIncrement?'Scenario target: '+industryNode?.name+' · +'+industryIncrement+' Mt clinker':'Add annual clinker output using illustrative process coefficients.';
  if(industryScenario){
   indModel.append(node('h3','Clinker expansion · '+industryNode.name));
   for(const [label,v,unit] of [['Baseline actual clinker',industryScenario.baselineMt,'Mt'],['Modeled clinker',industryScenario.modeledMt,'Mt'],['Additional dry raw mix',industryScenario.dryMixMt,'Mt'],['Additional kiln thermal energy',industryScenario.thermalTWh,'TWh']])row(indModel,label,n(v,unit));
   indModel.append(node('small',RECIPE.scope));
   for(const [label,url] of [[RECIPE.rawMixContext,RECIPE.rawMixSource],[RECIPE.thermalContext,RECIPE.thermalSource]]){const a=node('a',label);a.href=url;a.target='_blank';a.rel='noopener noreferrer';indModel.append(node('p',''),a);}
  }else if(industryTarget&&industryIncrement)indModel.append(node('p','Scenario withheld: actual clinker baseline absent, flagged or rounded.'));
  const fw=$('connectedFreshwaterAccount'),fwModel=$('connectedFreshwaterModel');fw.replaceChildren();fwModel.replaceChildren();
  const fa=t?.freshwater;
  $('connectedFreshwaterSector').disabled=$('connectedFreshwaterPercent').disabled=!fa?.consistent;
  if(fa?.hasData){
   fw.append(node('p',FRESHWATER_MEANING.story),node('h3','Freshwater · '+world.year));
   for(const [key,r] of Object.entries(fa.values)){
    row(fw,r.label,n(r.value,r.unit));
    if(r.value!==null&&['agriculture','domestic','industry'].includes(key)){
     row(fw,'Derived '+key+' withdrawals',n(fa.sectors[key],'km³/year'));
     if(fa.consistent){const track=node('div');track.className='sector-track';const bar=node('div');bar.className='sector-bar';bar.style.width=r.value+'%';bar.style.background='#65bdde';track.append(bar);fw.append(track);}
    }
   }
   if(!fa.consistent)fw.append(node('small','Sector volume calculation withheld: missing or inconsistent source shares / total.'));
   fw.append(node('p',FRESHWATER_MEANING.limits));
   for(const [key,label] of [['withdrawals','AQUASTAT / WDI withdrawals'],['stress','Published SDG water stress']]){const a=node('a',label);a.href=fa.values[key].source.url;a.target='_blank';a.rel='noopener noreferrer';fw.append(a,node('p',''));}
  }else fw.append(node('p',archives.freshwater?'No eligible freshwater observation for this exact year. Try 2022; no automatic carry-forward.':'Checking freshwater archive…'));
  $('connectedFreshwaterState').textContent=freshwaterTarget&&freshwaterPercent?'Scenario target: '+freshwaterNode?.name+' · '+freshwaterPercent+'%':'Choose sector and gross withdrawal reduction.';
  if(freshwaterScenario){
   fwModel.append(node('h3','Withdrawal scenario · '+freshwaterNode.name));
   for(const [label,v] of [['Sector withdrawal before',freshwaterScenario.sectorBefore],['Sector withdrawal after',freshwaterScenario.sectorAfter],['Withdrawal reduction',freshwaterScenario.saved],['Modeled total withdrawal',freshwaterScenario.totalAfter]])row(fwModel,label,n(v,'km³/year'));
   fwModel.append(node('small',freshwaterScenario.scope));
  }
  const food=$('connectedFoodAccount'),foodModel=$('connectedFoodModel');food.replaceChildren();foodModel.replaceChildren();
  const fa2=t?.food;
  $('connectedFoodPercent').disabled=!fa2?.consistent;
  if(fa2?.hasData){
   food.append(node('p',FOOD_MEANING.story),node('h3','Agriculture · '+world.year));
   for(const [key,r] of Object.entries(fa2.values))row(food,r.label,n(r.value,r.unit));
   row(food,'Derived irrigated agricultural area',n(fa2.irrigatedHa,'ha'));
   row(food,'Area × yield (calculated)',n(fa2.expected,'t'));
   row(food,'Reported production − calculated',n(fa2.residual,'t'));
   food.append(node('small',fa2.consistent?'Production identity consistent within stated rounding tolerance.':'Yield scenario withheld: missing or inconsistent production identity.'));
   const related=node('details');related.append(node('summary','Same-year resource context'));
   row(related,'Agriculture withdrawals (all agricultural uses)',n(t.freshwater?.sectors?.agriculture??null,'km³/year'));
   row(related,'Agriculture / forestry final energy (EU27)',n(t.sectorEnergy?.rows.agriculture?.total??null,'TWh'));
   row(related,'Population',n(t.metrics.population,'people'));
   related.append(node('small','These are wider national accounts, not cereal-specific inputs. No water productivity or crop-specific energy intensity inferred.'));
   food.append(related,node('p',FOOD_MEANING.limits));
   for(const key of ['production','yield','harvested','irrigation']){const a=node('a',fa2.values[key].label+' · FAO / WDI');a.href=fa2.values[key].source.url;a.target='_blank';a.rel='noopener noreferrer';food.append(a,node('p',''));}
  }else food.append(node('p',archives.food?'No eligible agriculture observation for this exact year.':'Checking FAO / WDI archive…'));
  $('connectedFoodState').textContent=foodTarget&&foodPercent?'Scenario target: '+foodNode?.name+' · '+foodPercent+'%':'Choose a yield change at fixed harvested area.';
  if(foodScenario){
   foodModel.append(node('h3','Cereal yield scenario · '+foodNode.name));
   for(const [label,v,unit] of [['Baseline production',foodScenario.baseline/1e6,'Mt'],['Modeled production',foodScenario.modeled/1e6,'Mt'],['Production change',foodScenario.delta/1e6,'Mt'],['Modeled yield',foodScenario.yieldAfter,'kg/ha']])row(foodModel,label,n(v,unit));
   foodModel.append(node('small',foodScenario.scope));
  }
  const fb=$('connectedBalanceAccount'),fbModel=$('connectedBalanceModel');fb.replaceChildren();fbModel.replaceChildren();
  const account=t?.foodBalance?.[balanceInspect],baselinePossible=account?additionalFoodSupply(account,0,25):null;
  $('connectedBalanceIncrement').disabled=$('connectedBalanceShare').disabled=!baselinePossible;
  if(account?.hasData){
   fb.append(node('p',FBS_MEANING.story),node('h3',account.label+' · '+world.year));
   for(const key of FBS_ELEMENTS){
    const r=account.values[key];if(balanceInspect==='2901'&&r.flag===null)continue;
    row(fb,r.label,n(r.value,r.unit)+(r.flag?' ['+r.flag+']':''));if(r.flag)fb.append(node('small',r.status));
   }
   if(balanceInspect!=='2901'){
    row(fb,'Supply identity residual',n(account.supplyResidual,'1000 t'));
    row(fb,'Supply minus known uses',n(account.useRemainder,'1000 t'));
    if(account.unknownUses.length)fb.append(node('small','Unknown use terms: '+account.unknownUses.map(k=>account.values[k].label).join(', ')+'. Not assumed zero.'));
    const total=account.values['5301'].value;
    if(total>0)for(const e of ['5142','5521','5527','5131','5123','5154']){
     const r=account.values[e];if(r.value===null||r.value<0)continue;
     const el=node('div');el.className='sector-row';el.append(node('div',r.label+' · '+n(r.value/1000,'Mt')));
     const track=node('div');track.className='sector-track';const bar=node('div');bar.className='sector-bar';bar.style.width=Math.min(100,100*r.value/total)+'%';bar.style.background=e==='5142'?'#81d8bb':e==='5521'?'#e1ba76':'#91a7bc';track.append(bar);el.append(track);fb.append(el);
    }
   }
   const a=node('a','FAOSTAT Food Balances · release 2026-11-23');a.href=FBS_MEANING.source;a.target='_blank';a.rel='noopener noreferrer';fb.append(a,node('p',FBS_MEANING.limits));
   fb.append(node('small','Source: FAO, FAOSTAT, Food Balances (2010–), accessed 8 Dec 2026. Adapted; CC BY 4.0 and FAO database terms.'));
  }else fb.append(node('p',archives.foodBalance?'No eligible exact-year FAOSTAT balance.':'Checking FAOSTAT archive…'));
  $('connectedBalanceState').textContent=balanceTarget&&balanceIncrement?'Scenario target: '+balanceNode?.name+' · '+balanceBase?.label+' · +'+balanceIncrement+' Mt; '+balanceShare+'% of increment to food':'Choose a cereal product, additional production and food/feed allocation.';
  if(balanceScenario){
   fbModel.append(node('h3','Food allocation · '+balanceNode.name));
   for(const [label,v] of [['Modeled production',balanceScenario.modeledProduction],['Modeled domestic supply',balanceScenario.modeledSupply],['Additional food',balanceScenario.additionalFood],['Additional feed',balanceScenario.additionalFeed],['Modeled food availability',balanceScenario.modeledFood],['Modeled feed',balanceScenario.modeledFeed]])row(fbModel,label,n(v,'Mt'));
   fbModel.append(node('small',balanceScenario.scope));
  }else if(balanceTarget&&balanceIncrement)fbModel.append(node('p','Scenario withheld: incomplete or inconsistent supply account.'));
  const dev=$('connectedDevelopment');dev.replaceChildren();
  if(t)for(const [key,spec] of Object.entries(DEVELOPMENT)){const r=t.development?.[key],card=node('details');card.append(node('summary',spec.label+' · '+n(r?.value,spec.unit)),node('p',world.year+' · '+(r?.status??'source unavailable').replaceAll('_',' ')));if(r?.source){card.append(node('p',r.source.comparability),node('small',r.source.attribution));const a=node('a','WDI indicator and source');a.href=r.source.indicator_url;a.target='_blank';a.rel='noopener noreferrer';card.append(a);}dev.append(card);}
  const stories=$('connectedStories');stories.replaceChildren();
  for(const s of territoryStories(world,t)){const c=s.contract,d=node('details');d.append(node('summary',c.question),node('p',c.story),node('p','Evidence: '+n(s.value,c.unit)+' · '+s.year));if(s.derived)d.append(node('p',s.derived.key+' · '+n(s.derived.value,s.derived.unit)+' · '+s.derived.formula));d.append(node('p','Related systems: '+c.dependsOn.join(' · ')),node('p','Scenario design: '+c.scenario),node('small','Limit: '+c.limits));stories.append(d);}
  const links=$('connectedLinks');links.replaceChildren();
  for(const e of scene.edges.filter(e=>e.source===id||e.target===id)){const peer=world.territories.get(e.source===id?e.target:e.source),b=node('button');b.className='connected-link '+e.kind;
   b.append(node('strong',(e.target===id?'← ':'→ ')+peer.name),node('small',e.kind==='merchandise'?'BACI · '+n(e.modeled?.modeled??edgeValue(e),'USD FOB')+(e.modeled&&fraction?' · modeled':''):'Eurostat · '+n(e.measures.exporter,'GWh')+' exporter / '+n(e.measures.importer,'GWh')+' importer'));
   b.onclick=()=>{objectId=null;focus(peer.anchor);select(peer.feature.properties);};links.append(b);
  }
  if(t?.energyMix){const mix=node('details');mix.append(node('summary','Electricity mix · TWh'));for(const [fuel,v] of Object.entries(t.energyMix))row(mix,fuel,n(v,'TWh'));metrics.append(mix);}
  const mineral=$('connectedMinerals');mineral.replaceChildren();
  const mineralRecords=mineralReference?mineralReference.records.get(id):t?.mineralRecords,mineralYear=mineralReference?.year??world.year;
  if(mineralRecords?.length){
   mineral.append(node('h3','Physical resources · '+mineralYear+' · '+mineralRecords.length+' source records'));
   if(mineralYear!==world.year)mineral.append(node('p','Separate reference vintage; excluded from '+world.year+' scenario calculations.'));
   const groups=new Map();for(const r of mineralRecords){if(!groups.has(r.commodity))groups.set(r.commodity,[]);groups.get(r.commodity).push(r);}
   for(const [commodity,records] of groups){const d=node('details');d.append(node('summary',commodity+' · '+records.length));for(const r of records){d.append(node('p',r.detail+' · '+r.raw+' '+r.unit+(r.estimate?' (estimated)':'')+' · '+r.status));if(r.notes)d.append(node('small',r.notes));}mineral.append(d);}
   const a=node('a','USGS MCS 2026 source');a.href='https://doi.org/10.5066/P1WKQ63T';a.target='_blank';a.rel='noopener noreferrer';mineral.append(a);
  }else if(t){mineral.append(node('h3','Physical resources'),node('p',archives.minerals?'No eligible USGS record in '+mineralYear+'.':'Checking USGS archive…'));}
  const obj=$('connectedObject');obj.replaceChildren();const p=topology.objects.get(objectId)??topology.unlocated.get(objectId);
  $('connectedSelectedPlace').hidden=!p; $('connectedSelectedPlace').textContent=p?p.name+' · '+p.kind:'';
  if(p?.kind==='deposit'){
   const a=p.attributes,tid=p.territory,records=mineralReference?mineralReference.records.get(tid):world.territories.get(tid)?.mineralRecords;
   const g=geologicalContext(topology,p,records??[]);obj.append(node('h3',p.name+' · geological occurrence'),node('p',a.publisher_area+' · '+a.label+' · '+a.class),node('p','Source commodity codes: '+a.codes.join(' · ')),node('p',p.locationStatus.replaceAll('_',' ')),node('p',GEOLOGY_MEANING.story),node('p',p.source.scope));
   if(a.detail)obj.append(node('p','Geological setting: '+a.detail));if(a.modelName)obj.append(node('p','Deposit model: '+a.modelName));
   if(g.cell){obj.append(node('p','Approximate H3 R4 context: '+g.cell),node('p',Object.entries(g.counts).map(([k,v])=>k+': '+v).join(' · ')),node('small',g.scope));}
   else obj.append(node('p','Source coordinates missing; retained in catalog, not placed on globe.'));
   if(g.concepts.length)obj.append(node('p','Reviewed commodity context: '+g.concepts.join(', ')));
   if(g.national.length){const d=node('details');d.append(node('summary','Related national statistics · '+(mineralReference?.year??world.year)));for(const r of g.national)d.append(node('p',r.commodity+' · '+r.detail+' · '+r.raw+' '+r.unit));d.append(node('small','Conditional polygon association only. These national records do not describe this deposit.'));obj.append(d);}
   const aLink=node('a','USGS source and metadata');aLink.href=p.source.url;aLink.target='_blank';aLink.rel='noopener noreferrer';obj.append(aLink,node('p','Source citation: '+a.citation));
   if(a.references.length){const d=node('details');d.append(node('summary','Bibliographic references'));for(const ref of a.references)d.append(node('p',ref));obj.append(d);}
  }else if(p){const cell=inspectWorldCell(world,p.cell);obj.append(node('h3',p.name+' · '+p.kind),node('p',p.association.replaceAll('_',' ')+' · H3 '+p.cell),node('p',n(cell.area_km2,'km²')+' · '+cell.records.length+' reference places'));if(archives.terrain)for(const sample of Object.values(describeTerrainCell(archives.terrain,p.cell)))if(sample)obj.append(node('p',sample.key+' · '+sample.label+' · '+sample.step+'° source context, not hex average'));const a=node('a','Natural Earth source');a.href=p.source.url;a.target='_blank';a.rel='noopener noreferrer';obj.append(a,node('small',topology.placeScope));}
  else if(t){obj.append(node('h3','Reference places · '+t.placeIds.filter(k=>topology.objects.get(k).kind!=='deposit').length),node('small','Reference geometry, not historical presence.'));for(const p of t.placeIds.map(k=>topology.objects.get(k)).filter(p=>p.kind!=='deposit').sort((a,b)=>a.tier-b.tier||a.name.localeCompare(b.name)).slice(0,8)){const b=node('button',p.name+' · '+p.kind);b.onclick=()=>pick(p.id);obj.append(b);}}
  const geo=$('connectedGeologyStatus');geo.textContent=topology.geology?'USGS historical compilation · 3,161 approximate points · 7 without coordinates · 120 source commodity codes. Filter a commodity or zoom.':'Geology archive unavailable or loading.';
  if(t&&!p&&topology.geology){const deposits=t.placeIds.map(k=>topology.objects.get(k)).filter(p=>p.kind==='deposit');const d=node('details');d.append(node('summary','Geological reference occurrences · '+deposits.length),node('p',GEOLOGY_MEANING.story));for(const p of deposits.slice(0,20)){const b=node('button',p.name+' · '+p.attributes.label);b.onclick=()=>pick(p.id);d.append(b);}if(deposits.length>20)d.append(node('small','First 20; use global search or commodity filter.'));obj.append(d);}
  return scene;
 }
 Promise.allSettled(Object.entries({places:loadStrategyPlaces,registry:loadIdentityRegistry,trade:loadBaciPairs,electricity:loadElectricityPairs,minerals:loadMinerals,terrain:loadStrategyTerrain,development:loadDevelopment,geology:loadGeology,sectors:loadSectorEnergy,carriers:loadCarrierEnergy,materials:loadMaterialFlow,industry:loadIndustry,freshwater:loadFreshwater,food:loadFood,foodBalance:loadFoodBalance}).map(async ([key,load])=>{archives[key]=await load();if(key==='geology'){for(const code of archives.geology.codes){const o=node('option',code);o.value=code;$('connectedGeologyCode').append(o);}}})).then(results=>{const keys=['places','registry','trade','electricity','minerals','terrain','development','geology','sectors','carriers','materials','industry','freshwater','food','foodBalance'];archiveFailures=results.flatMap((r,i)=>r.status==='rejected'?[keys[i]]:[]);loaded=true;invalidate();});
 return {sync,pick,inspectEvent:liveEarth.inspect,inspectWater:water.inspect,caption:()=>('WORLD STATE / '+(world?.year??'—')+(Number($('connectedShock').value)>0||scene?.energyScenario||scene?.sectorScenario||scene?.carrierScenario||scene?.materialScenario||scene?.industryScenario||scene?.freshwaterScenario||scene?.foodScenario||scene?.balanceScenario||scene?.transition?' / HYPOTHETICAL SCENARIO':' / OBSERVATIONS'))};
}
