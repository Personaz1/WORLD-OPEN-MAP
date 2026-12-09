import {createConnectedPanel} from './connected-ui.mjs';
import {createPresentation} from './presentation.mjs';
import {createScenarioMapControl,scenarioMapRows,scenarioMapColor,SCENARIO_METRICS} from './scenario-map.mjs';
import {createTerritoryScenarioPanel} from './territory-scenario-ui.mjs';
import {createHistoryPanel} from './territory-history-ui.mjs';
import {RESOURCE_VIEWS,isResourceView,loadResourceRents,resourceRows,resourceColor} from './resources.mjs';
import {createMineralPanel} from './minerals-ui.mjs';
import {mineralColor,MINERAL_SCOPE} from './mineral-map.mjs';
import {createWorkspace} from './workspace.mjs';
import {STRATEGY_METRICS,strategicTokens,drawStrategyTokens,territoryAnchor} from './strategy-map.mjs';
import {createStrategyWorld} from './strategy-world-ui.mjs';
import {createAdvisorPanel} from './advisor-panel.mjs';
import {loadTrade,TRADE_VIEWS,isTradeView,tradeView,tradeColor} from './wdi-trade.mjs';
import {loadEmberYearly,ELECTRICITY_VIEWS,isElectricityView,electricityView,electricityViewColor} from './ember-yearly.mjs';
import {loadGdpReference,gdpColor} from './gdp-reference.mjs';
import {loadRealGdpReference,realGdpColor} from './real-gdp-reference.mjs';
import {annualExtent,annualSnapshot} from './annual-state.mjs';
import {createCameraController} from './camera-controller.mjs';
import {loadPopulationReference} from './population-reference.mjs';
import {populationColor} from './population-map.mjs';
import {modelSkillRows,modelSkillColor} from './model-skill-map.mjs';
import {loadComputeCatalog,territoryCompute} from './compute-catalog.mjs';
import {loadBundle as load} from './bundle.mjs';
import {historyAt, historyExtent, energyJoin} from './temporal.mjs'; import {loadGlobal} from './demography.mjs'; import {countrySystem, scenario, eventFeed} from './systems.mjs'; import {normalizeLegacyBoundaries} from './globe-geo.mjs'; import {sampleFlow} from './flow-sample.mjs';
const $ = id => document.getElementById(id);
const canvas = $('canvas'), ctx = canvas.getContext('2d');
let data = null, manifest = null, scale = 1, pan = [0,0], hits = [], drag = null, generation = 0;
let demographics=null, selected=null, wdiGeneration=0, joined=null, globe=null, preview=false, flowDoc=null,computeCatalog=null,computeState="loading",mapPopulation=null,populationMatches=null,mapGdp=null,gdpMatches=null,gdpState='loading',mapRealGdp=null,realGdpMatches=null,realGdpState='loading',mapElectricity=null,electricityMatches=null,electricityState='loading',conditionalElectricityIntensity=null,mapTrade=null,tradeMatches=null,tradeState="loading";
let resourceCatalog=null,resourceState='loading';
for(const [key,spec] of Object.entries(RESOURCE_VIEWS)){const o=document.createElement('option');o.value=key;o.textContent=spec.label+' ('+spec.unit+')';o.disabled=true;$('resourceViews').append(o);}
const status = s => $('status').textContent = s;
function currentCamera(){return {width:canvas.width,height:canvas.height,scale,pan};}
function project([lon,lat]) {const unit=Math.min(canvas.width/360,canvas.height/180)*scale;return [canvas.width/2+lon*unit+pan[0],canvas.height/2-lat*unit+pan[1]];}
function polygon(feature) {
  const g=feature.geometry, polys=g.type==='Polygon'?[g.coordinates]:g.type==='MultiPolygon'?g.coordinates:[];
  const path=new Path2D();
  for(const poly of polys) for(const ring of poly) {if(!ring.length)continue;ring.forEach((p,i)=>{const [x,y]=project(p);i?path.lineTo(x,y):path.moveTo(x,y)});path.closePath();}
  return path;
}
function uniqueIndex(rows,key) {const map=new Map(), duplicate=new Set();for(const row of rows){const id=row[key];if(!id)continue;if(map.has(id))duplicate.add(id);map.set(id,row);}for(const id of duplicate)map.delete(id);return map;}
const fmt = value => value == null ? '—' : new Intl.NumberFormat('en',{maximumFractionDigits:1}).format(value);
function textNode(tag,text,cls){const node=document.createElement(tag);node.textContent=text;if(cls)node.className=cls;return node;}
function updateComputeDossier(){
  const target=$('computeDossier');
  if(computeState==='loading'){target.textContent='Checking pinned national samples…';return;}
  if(computeState==='failed'){target.textContent='National compute samples unavailable or rejected.';return;}
  const r=territoryCompute(computeCatalog,selected,data?.boundaries);
  if(r.status!=='code_match_only'){
    target.textContent=({no_selection:'Select a territory.',no_sample:'No national sample for this code; not zero.',ambiguous_geography:'Association withheld: ambiguous or stale map code.',unavailable:'National samples unavailable.'})[r.status];
    return;
  }
  const {series:s,latest:v}=r;
  target.textContent=(v.value===null?'Unavailable':fmt(v.value)+' GWh')+' · '+v.year+' · '+v.release_status.replaceAll('_',' ')+' · '+s.attribution+' · '+s.license+'. '+s.scope+'. Unique ISO3 code match only; geographic footprint equivalence not established.';
}
function updatePopulationDossier(){
  const target=$('populationDossier');
  if(!mapPopulation){target.textContent='Historical population archive not loaded.';return;}
  if(!selected){target.textContent='Select a territory.';return;}
  const year=Number($('worldYear').value),r=populationMatches?.matched.get(selected.iso3);
  const scope=mapPopulation.reference?'World Bank WDI via pinned DataHub mirror; source status flags unavailable':'Direct local WDI export';
  target.textContent=r?fmt(r.value)+' persons · '+year+' · '+scope+'. Unique publisher-code association; footprint equivalence unverified.':year+' · No eligible matched observation (not zero). '+scope+'.';
}
function updateGdpDossier(){
  const target=$('gdpDossier');
  if(!mapGdp){target.textContent=gdpState==='loading'?'Checking historical GDP archive…':'Historical GDP archive unavailable or rejected.';return;}
  if(!selected){target.textContent='Select a territory.';return;}
  const year=Number($('worldYear').value),r=gdpMatches?.matched.get(selected.iso3);
  target.textContent=(r?fmt(r.value)+' current USD': 'No eligible matched observation (not zero)')+' · '+year+' · WDI via pinned DataHub mirror; source status flags unavailable. Unique publisher-code association; footprint equivalence unverified.';
}
function updateRealGdpDossier(){
  const target=$('realGdpDossier');
  if(!mapRealGdp){target.textContent=realGdpState==='loading'?'Checking direct WDI archive…':'Real GDP archive unavailable or rejected.';return;}
  if(!selected){target.textContent='Select a territory.';return;}
  const year=Number($('worldYear').value),r=realGdpMatches?.matched.get(selected.iso3);
  const growth=r?.growthPercent;
  target.textContent=(r?fmt(r.value)+' constant 2015 USD · annual real change '+(growth===null?'unavailable':fmt(growth)+'%'):'No eligible matched observation (not zero)')+' · '+year+' · World Bank WDI · updated '+mapRealGdp.provenance.last_updated_as_reported+'. Unique publisher-code association; footprint equivalence unverified.';
}
function updateElectricityDossier(){
  const target=$('electricityDossier'),mix=$('electricityMix');mix.replaceChildren();
  if(!mapElectricity){target.textContent=electricityState==='loading'?'Checking Ember archive…':'Ember archive unavailable or rejected.';return;}
  if(!selected){target.textContent='Select a territory.';return;}
  const year=Number($('worldYear').value),r=electricityMatches?.matched.get(selected.iso3);
  if(!r){target.textContent=year+' · No eligible matched observation (not zero). Ember · CC BY 4.0.';return;}
  const format=(v,unit)=>v===null?'Unavailable':new Intl.NumberFormat('en',{maximumFractionDigits:3}).format(v)+' '+unit;
  target.textContent=year+' · Ember · CC BY 4.0. Unique publisher-code association; footprint equivalence unverified.';
  const ratio=conditionalElectricityIntensity?.get(selected.iso3);
  const ratioLine=textNode('p','Conditional demand / real GDP: '+(ratio?new Intl.NumberFormat('en',{maximumFractionDigits:4}).format(ratio.value)+' kWh per constant 2015 USD':'Unavailable')+'. Ember / WDI; same year, independent vintages; geographic footprints unverified. Not primary-energy intensity or PPP.', 'muted');
  mix.append(ratioLine);
  for(const [label,value,unit] of [['Generation',r.value,'TWh'],['Demand',r.demand,'TWh'],['Net imports',r.netImports,'TWh'],['Installed capacity',r.capacityGW,'GW'],['Generation emissions',r.emissionsMtCO2e,'MtCO2e'],['Generation carbon intensity',r.carbonIntensity,'gCO2e/kWh'],...Object.entries(r.mix).map(([k,v])=>[k,v,'TWh'])]){
    const row=textNode('div','','readout');row.append(textNode('span',label),textNode('strong',format(value,unit)));mix.append(row);
  }
}
function updateTradeDossier(){
  const target=$('tradeDossier'),values=$('tradeValues');values.replaceChildren();
  if(!mapTrade){target.textContent=tradeState==='loading'?'Checking WDI trade archive…':'Trade archive unavailable or rejected.';return;}
  if(!selected){target.textContent='Select a territory.';return;}
  const year=Number($('worldYear').value),r=tradeMatches?.matched.get(selected.iso3);
  target.textContent=year+' · World Bank WDI · updated '+mapTrade.provenance.last_updated_as_reported+'. Unique publisher-code association; footprint equivalence unverified.';
  if(!r){target.textContent+=' No eligible matched observation (not zero).';return;}
  for(const [label,value] of [['Exports',r.exports],['Imports',r.imports],['Trade balance',r.balance]]){
    const row=textNode('div','','readout');row.append(textNode('span',label),textNode('strong',value===null?'Unavailable':fmt(value)+' current USD'));values.append(row);
  }
}
function annualCatalogs(){return {population:mapPopulation,nominalGdp:mapGdp,realGdp:mapRealGdp,electricity:mapElectricity,trade:mapTrade};}
function syncAnnualLayers(){
  for(const [key,catalog] of [['model-skill',mapPopulation?.reference?mapPopulation:null],['population',mapPopulation],['gdp',mapGdp],['real-gdp',mapRealGdp],...Object.keys(ELECTRICITY_VIEWS).map(key=>[key,mapElectricity]),...Object.keys(TRADE_VIEWS).map(key=>[key,mapTrade]),...Object.entries(RESOURCE_VIEWS).map(([key,s])=>[key,s.kind==='rent'?resourceCatalog:mapElectricity])]){
    const opt=[...$('layer').options].find(o=>o.value===key);
    opt.disabled=!data||!catalog;
    if(opt.disabled&&$('layer').value===key)$('layer').value='boundaries';
  }
  $('layer').querySelector('option[value=minerals]').disabled=!data||!mineralPanel.ready();
  const extent=annualExtent(annualCatalogs()),slider=$('worldYear');
  $('worldYearPanel').hidden=!extent;
  if(extent){
    const old=Number(slider.value);
    slider.min=extent[0];slider.max=extent[1];slider.value=Math.max(extent[0],Math.min(extent[1],old));
  }
}
function installPopulation(d){mapPopulation=d;}
async function loadReferencePopulation(){
  const token=++wdiGeneration;demographics=null;mapPopulation=null;
  $('wdiStatus').textContent='Checking historical population archive…';draw();
  try{
    const d=await loadPopulationReference();if(token!==wdiGeneration)return;installPopulation(d);
    $('wdiStatus').textContent='WDI-derived archive · '+fmt(d.observationCount)+' values · 1960–2025';
    draw();
  }catch(err){if(token===wdiGeneration){$('wdiStatus').textContent='Historical archive rejected: '+err.message;draw();}}
}
function updateResourceDossier(){
 const target=$('resourceDossier'),rents=$('resourceValues'),fuels=$('fuelValues'),ranking=$('resourceRanking');
 if($('resourcePanel').hidden)return;
 rents.replaceChildren();fuels.replaceChildren();ranking.replaceChildren();
 const year=Number($('worldYear').value),boundaries=data?.boundaries??[],code=selected?.iso3,active=$('layer').value;
 const fmtResource=v=>new Intl.NumberFormat('en',{maximumFractionDigits:4}).format(v);
 target.textContent=year+' · '+(resourceCatalog?'WDI release '+resourceCatalog.provenance.last_updated_as_reported+'; last numeric year 2021.':resourceState==='failed'?'WDI resource archive rejected.':'Verifying WDI resource archive…')+' Conditional map associations only.';
 const query=view=>resourceRows({boundaries,catalog:resourceCatalog,electricity:electricityMatches,year,view});
 for(const [view,spec] of Object.entries(RESOURCE_VIEWS)){
  const result=query(view),value=result.rows.get(code)?.value;
  const row=textNode('div','','readout');
  const label=textNode('span',spec.label);const a=textNode('a',' source');
  a.href=spec.kind==='rent'?'https://data.worldbank.org/indicator/'+spec.indicator:'https://ember-energy.org/data/yearly-electricity-data/';
  a.target='_blank';a.rel='noopener noreferrer';label.append(a);
  row.append(label,textNode('strong',value==null?'Unavailable':fmtResource(value)+' '+spec.unit));
  (spec.kind==='rent'?rents:fuels).append(row);
 }
 const view=isResourceView(active)?active:'rent-total',result=query(view),names=new Map(boundaries.map(f=>[f.properties.iso3,f.properties.name]));
 $('resourceRankingScope').textContent=result.spec.label+' · '+year+' · '+result.rows.size+'/'+result.total+' matched reference features. Missing and held excluded; not a world total.';
 const ordered=[...result.rows.values()].sort((a,b)=>b.value-a.value||a.code.localeCompare(b.code)).slice(0,12);
 for(const r of ordered){const button=textNode('button',(names.get(r.code)??r.code)+' · '+fmtResource(r.value)+' '+r.unit);button.type='button';button.onclick=()=>{const f=boundaries.find(f=>f.properties.iso3===r.code);if(f){selected=f.properties;$('detail').textContent=JSON.stringify({...r,provenance:result.spec.kind==='rent'?resourceCatalog?.provenance:mapElectricity?.provenance},null,2);draw();}};ranking.append(button);}
}
function updateOverview(){
  $('territoryYear').textContent='World year '+$('worldYear').value;
  const panel=$('territoryOverview');panel.replaceChildren();
  if(!selected){panel.append(textNode('p','Choose a territory on the map or in the command bar.','muted'));return;}
  const code=selected.iso3,p=populationMatches?.matched.get(code),g=gdpMatches?.matched.get(code),r=realGdpMatches?.matched.get(code),e=electricityMatches?.matched.get(code),t=tradeMatches?.matched.get(code);
  const measures=[['Population',p?.value,'persons'],['Nominal GDP',g?.value,'current USD'],['Real GDP',r?.value,'constant 2015 USD'],['Real annual growth',r?.growthPercent,'%'],['Generation',e?.value,'TWh'],['Electricity demand',e?.demand,'TWh'],['Trade balance',t?.balance,'current USD']];
  for(const [name,value,unit] of measures){const row=textNode('div','','readout');row.append(textNode('span',name),textNode('strong',value==null?'Unavailable':fmt(value)+' '+unit));panel.append(row);}
}
function updateDossier(){
  updateOverview();
  updateComputeDossier();updatePopulationDossier();updateGdpDossier();updateRealGdpDossier();updateElectricityDossier();updateTradeDossier();
  $('countryName').textContent=selected?.name||'Select a territory';
  $('dossier').replaceChildren();$('scenarioPanel').hidden=true;
  $('scope').textContent=selected?'No matched data.':'No territory selected.';
  if(!selected)return;
  const system=countrySystem(selected.iso3,joined?.matched,demographics);
  for(const [label,value] of [['Generation',system.twh===null?'—':fmt(system.twh)+' TWh'],['Population estimate',fmt(system.population)],['Conditional generation/person',system.kwhPerPerson===null?'—':fmt(system.kwhPerPerson)+' kWh']]){
    const row=textNode('div','','readout');row.append(textNode('span',label),textNode('strong',value));$('dossier').append(row);
  }
  $('scope').textContent=system.scope+'. Generation per person is not electricity consumption. Reference year 2024; no imputation.';
  if(system.kwhPerPerson===null)return;
  $('scenarioPanel').hidden=false;
  const a=Number($('supply').value),b=Number($('population').value),result=scenario(system,a,b);
  $('supplyLabel').textContent=a+'%';$('populationLabel').textContent=b+'%';
  $('scenarioResult').textContent=result?fmt(result.kwhPerPerson)+' kWh/person':'—';
}
function updateWorld(history){
  $('planetMetrics').replaceChildren();$('feed').replaceChildren();
  const coverage=(catalog,m)=>catalog&&data?m.matched.size+'/'+m.total:null;
  const values=[['Map territories',data?.boundaries.length],['Population coverage',coverage(mapPopulation,populationMatches)],['Real GDP coverage',coverage(mapRealGdp,realGdpMatches)],['Electricity coverage',coverage(mapElectricity,electricityMatches)],['Trade coverage',coverage(mapTrade,tradeMatches)]];
  for(const [name,value] of values){const card=textNode('div','','metric');card.append(textNode('small',name),textNode('strong',typeof value==='number'?fmt(value):value??'—'));$('planetMetrics').append(card);}
  if(data)for(const feature of eventFeed(data.earthquakes)){const p=feature.properties,li=textNode('li','');li.append(textNode('strong','M'+fmt(p.magnitude)),textNode('div',p.event_at_utc||'Event time unknown'));li.append(textNode('small','Source: USGS · recorded event'));$('feed').append(li);}
  updateDossier();workspace.sync({boundaries:data?.boundaries??null,selected});updateResourceDossier();
  mineralPanel.sync({boundaries:data?.boundaries??emptyBoundaries,selected,mapYear:Number($('worldYear').value),active:$('layer').value==='minerals'});
  advisorPanel.sync({boundaries:data?.boundaries??emptyBoundaries,catalogs:annualCatalogs(),selected,year:Number($('worldYear').value)});
  historyPanel.sync({boundaries:data?.boundaries??emptyBoundaries,catalogs:annualCatalogs(),selected,year:Number($('worldYear').value),first:Number($('worldYear').min),last:Number($('worldYear').max)});
  return scenarioMapControl.sync(territoryScenarioPanel.sync({boundaries:data?.boundaries??emptyBoundaries,catalogs:annualCatalogs(),selected,year:Number($('worldYear').value)}));
}
function updateFlow(){const mode=$('flowMode').value;if(!flowDoc){return null;}const flow=sampleFlow(flowDoc,mode);$('flowInfo').textContent=flow?'FR → ES · '+fmt(flow.gwh)+' GWh · '+(mode==='cbpf'?'physical net-positive component':'scheduled net-positive component')+' · 15 Jan 2025, 00:00–02:00 UTC · 8/8 intervals · rectangle integral · Energy-Charts.info / Fraunhofer ISE · CC BY 4.0'+($('cameraMode').value==='flat'?' · switch to 3D globe to see link.':''):'Pinned historical example available; choose a mode.';return flow;}
function draw() {
  const rect=canvas.getBoundingClientRect();canvas.width=Math.max(1,Math.round(rect.width));canvas.height=Math.max(1,Math.round(rect.height));hits=[];
  ctx.fillStyle='#132434';ctx.fillRect(0,0,canvas.width,canvas.height);
  syncAnnualLayers();
  const key=$('layer').value, overlays=new Set();
  const skillView=key==='model-skill',skillHorizon=Number($('modelSkillHorizon').value);
  $('modelSkillControls').hidden=!skillView;
  if(!['boundaries','energy','population','gdp','real-gdp','model-skill'].includes(key)&&!isElectricityView(key)&&!isTradeView(key)&&!isResourceView(key)&&key!=='minerals')overlays.add(key);
  const popYear=Number($('worldYear').value),gdpYear=popYear;$('worldYearValue').textContent=String(popYear);$('annualPairs').href='electricity-pairs.html?year='+popYear;$('merchandisePairs').href='merchandise-pairs.html?year='+popYear;$('civilGraph').href='civil-graph.html?year='+popYear;
  const state=annualSnapshot(data?.boundaries||[],annualCatalogs(),popYear);
  presentation?.sync({state,selected,boundaries:data?.boundaries});
  const connectedScene=connectedPanel?.sync({boundaries:data?.boundaries,annual:state,catalogs:annualCatalogs(),selected,resourceCatalog,resourceRows:resourceCatalog&&data?resourceRows({boundaries:data.boundaries,catalog:resourceCatalog,year:popYear,view:'rent-total'}).rows:null});
  populationMatches=state.population;gdpMatches=state.nominalGdp;realGdpMatches=state.realGdp;electricityMatches=state.electricity;conditionalElectricityIntensity=state.conditionalDemandPerRealGdp;tradeMatches=state.trade;
  for(const [id,k] of [['showAirports','airports'],['showQuakes','earthquakes'],['showHistory','history']])if($(id).checked)overlays.add(k);
  $('timeline').hidden=!data||!overlays.has('history');
  if(!data){joined=null;$('legend').textContent='Loading local reference geography, or select a research bundle.';updateWorld(null);globe?.setWorld([],new Map(),null,false,[]);return;}
  joined=energyJoin(data.boundaries,data.energy);
  const year=$('allYears').checked||$('year').disabled?null:Number($('year').value);
  const history=overlays.has('history')?historyAt(data.history,year,$('unknownDates').checked):null;
  $('yearValue').textContent=year===null?'All':String(year);
  const modeled=updateWorld(history);
  $('map').classList.remove('strategy-active');
  strategyWorld.prepare(currentCamera(),modeled,$('cameraMode').value==='globe');
  $('strategyStatus').textContent=modeled?'Paused in hypothetical scenario.':$('cameraMode').value==='globe'?'Flat map only; switch camera to inspect tokens.':$('strategyTokens').checked?'Preparing territory totals…':'Flat map only. Symbols represent country totals, not sites.';
  if(skillView){
    const rows=modelSkillRows(data.boundaries,mapPopulation,skillHorizon);
    const use3D=globe&&$('cameraMode').value==='globe'&&!useCesium;
    if(useCesium&&$('cameraMode').value==='globe'){cameraController.sync();return;}
    globe?.setConnected(null);
    if(use3D)globe.setWorld(data.boundaries,rows,selected,'model-skill',[],null);
    else for(const f of data.boundaries){const p=f.properties,path=polygon(f),row=rows.get(p.iso3);ctx.fillStyle=modelSkillColor(row?.value);ctx.fill(path,'evenodd');ctx.strokeStyle=selected===p?'#ffe9b0':'#71808a';ctx.lineWidth=selected===p?2:.5;ctx.stroke(path);hits.push({path,country:p,detail:{...p,modelSkill:row??null}});}
    const h=rows.get(selected?.iso3);
    $('modelSkillDossier').textContent=h?skillHorizon+' yr · '+h.count+' paired windows · constant MAE '+fmt(h.baselineMAE)+' · growth MAE '+fmt(h.modelMAE)+' · relative improvement '+(h.value===null?'Unavailable':fmt(h.value*100)+'%'):'Select a matched territory.';
    $('legend').textContent='MODEL INTELLIGENCE · '+skillHorizon+' yr · Green: growth better by >5%; red: worse by >5%; sand: small difference; gray: unavailable. Fixed historical cutoffs 1985–2015; independent of world year.';
    $('source').textContent='Pinned WDI-derived population mirror; original observation status flags unavailable. Retrospective same-vintage comparison; overlapping windows, no live forecast validation.';
    return;
  }
  if(modeled){
    globe?.setConnected(null);
    const {result,year,metric}=modeled,rows=scenarioMapRows(result,data.boundaries,selected,year,metric),spec=SCENARIO_METRICS[metric];
    if(globe&&$('cameraMode').value==='globe')globe.setWorld(data.boundaries,rows,selected,'scenario:'+metric,[],null);
    else for(const f of data.boundaries){
      const p=f.properties,path=polygon(f),row=rows.get(p.iso3);
      ctx.fillStyle=scenarioMapColor(row?.value,metric);ctx.fill(path,'evenodd');
      ctx.strokeStyle=selected===p?'#ffe9b0':'#71808a';ctx.lineWidth=selected===p?2:.5;ctx.stroke(path);
      hits.push({path,country:p,detail:{...p,scenario:row??'Unmodeled territory'}});
    }
    const value=rows.get(selected?.iso3)?.value;
    $('legend').textContent='HYPOTHETICAL · '+result.baseline.label+' · '+year+' · '+spec.label+': '+(value==null?'Unavailable':fmt(value)+' '+spec.unit)+'. Gray = unmodeled. No forecast or grid adequacy. Observed base year '+result.baseline.year+'.';
    $('source').textContent='Hypothetical scenario using conditional publisher-code matches from WDI and Ember. Independent source vintages. Observed overlays hidden; other territories are not simulated.';
    return;
  }
  const flow=updateFlow();
  let matched=joined.matched.size;
  const historicalElectricity=isElectricityView(key),electricityRows=historicalElectricity?electricityView(electricityMatches,key):null;
  const historicalTrade=isTradeView(key),tradeRows=historicalTrade?tradeView(tradeMatches,key):null;
  const mineralView=key==='minerals',mineral=mineralView?mineralPanel.snapshot(data.boundaries,popYear):null;
  const resourceView=isResourceView(key),resource=resourceView?resourceRows({boundaries:data.boundaries,catalog:resourceCatalog,electricity:electricityMatches,year:popYear,view:key}):null;
  const useGlobe=globe&&$('cameraMode').value==='globe';
  if(connectedScene){$('worldCameraFlat').textContent=useGlobe?'2D':'3D';$('worldCameraPlay').setAttribute('aria-pressed',String($('connectedMotion').checked));}
  if(connectedScene&&!useGlobe)$('connectedCaption').textContent='WORLD STATE / '+popYear+' / Flat reference map (3D layers not drawn)';
  if(useGlobe&&connectedScene){$('source').textContent='Annual reference archives · source attribution in dossiers · optional external terrain / imagery / USGS observations have separate source clocks and terms.';$('connectedCaption').textContent=connectedPanel.caption();$('mapModeTitle').textContent=useCesium?'CONNECTED EARTH / CESIUM':'CONNECTED EARTH / 3D';globe.setWorld(data.boundaries,new Map(),selected,false,[],null,connectedScene);globe.setConnected(connectedScene,connectedPanel.pick,connectedPanel.inspectEvent,connectedPanel.inspectWater);$('legend').textContent=globe.regional?.active?'Regional reference · teal: bus · pink: salt · blue: river relationship · illustrative links.':'Gold markers: reference cities · lines: annual statistical links, not live movement. '+(connectedScene.liveEvents?.length?'USGS recent earthquakes (separate current clock). ':'')+'Select countries or places.';return;}
  if(useGlobe){globe.setConnected(null);globe.setWorld(data.boundaries,mineralView?mineral.rows:resourceView?resource.rows:historicalTrade?tradeRows:historicalElectricity?electricityRows:key==='real-gdp'?realGdpMatches.matched:key==='gdp'?gdpMatches.matched:key==='population'?populationMatches.matched:joined.matched,selected,mineralView?{kind:'minerals',max:mineral.max}:resourceView?key:historicalTrade?key:historicalElectricity?key:key==='real-gdp'?'real-gdp':key==='gdp'?'gdp':key==='population'?'population':key==='energy',[...overlays].map(k=>({key:k,features:k==='history'?history.visible:data[k]})),flow);}
  else {
  matched=0;
  const referenceImage=strategyWorld.background(ctx,currentCamera(),project);
  for(const f of data.boundaries){const p=f.properties, path=polygon(f), row=joined.matched.get(p.iso3);const v=row?.value;
    const valid=typeof v==='number'&&Number.isFinite(v)&&v>=0;if(valid)matched++;
    ctx.fillStyle=mineralView?mineralColor(mineral.rows.get(p.iso3),mineral.max):resourceView?resourceColor(resource.rows.get(p.iso3)?.value,key):historicalTrade?tradeColor(tradeRows.get(p.iso3)?.value,key):historicalElectricity?electricityViewColor(electricityRows.get(p.iso3)?.value,key):key==='real-gdp'?realGdpColor(realGdpMatches.matched.get(p.iso3)?.value):key==='gdp'?gdpColor(gdpMatches.matched.get(p.iso3)?.value):key==='population'?populationColor(populationMatches.matched.get(p.iso3)?.value):key==='energy'?(valid?`hsl(165 65% ${25+Math.min(50,Math.log10(1+v)*12)}%)`:'#42505c'):'#314e55';if(referenceImage!=='terrain'){if(referenceImage)ctx.globalAlpha=.48;ctx.fill(path,'evenodd');ctx.globalAlpha=1;}ctx.strokeStyle=selected===p?'#efcb88':'#7b9294';ctx.lineWidth=selected===p?2:.5;ctx.stroke(path);hits.push({path,country:p,detail:{...p,...(mineralView?{mineral:mineral.rows.get(p.iso3)??{status:'no_eligible_record'},source:mineral.source,source_sha256:mineral.sourceSha}:resourceView?{resource:resource.rows.get(p.iso3)??{status:resource.held.get(p.iso3)??'unavailable'},provenance:resource.spec.kind==='rent'?resourceCatalog?.provenance:mapElectricity?.provenance}:historicalTrade?{trade:tradeMatches.matched.get(p.iso3)??"Unmatched / missing"}:historicalElectricity?{electricity:electricityMatches.matched.get(p.iso3)??'Unmatched / missing'}:key==='real-gdp'?{realGdp:realGdpMatches.matched.get(p.iso3)??'Unmatched / missing'}:key==='gdp'?{gdp:gdpMatches.matched.get(p.iso3)??'Unmatched / missing'}:key==='population'?{population:populationMatches.matched.get(p.iso3)??'Unmatched / missing'}:key==='energy'?{energy:valid?row:'Unmatched / missing'}:{})}});
  }
  for(const overlay of overlays){
    const bins=new Map();for(const f of (overlay==='history'?history.visible:data[overlay])){const p=f.geometry?.coordinates;if(f.geometry?.type!=='Point'||!Array.isArray(p)||p.length<2||!p.slice(0,2).every(Number.isFinite))continue;const [x,y]=project(p);if(x<0||y<0||x>canvas.width||y>canvas.height)continue;const k=`${Math.floor(x/12)},${Math.floor(y/12)}`;const b=bins.get(k);if(b)b.count++;else bins.set(k,{x,y,count:1,detail:f.properties});}
    for(const b of bins.values()){const path=new Path2D();path.arc(b.x,b.y,Math.min(10,3+Math.log2(b.count)),0,Math.PI*2);ctx.fillStyle=({airports:'#79c8f1',earthquakes:'#ff9d71',history:'#e5cc81'})[overlay];ctx.fill(path);hits.push({path,detail:b.count===1?b.detail:{visible_grid_count:b.count,note:'Screen-space aggregation; zoom to inspect individual objects'}});}
  }
  if($('strategyTokens').checked){
    const metric=$('strategyMetric').value,spec=STRATEGY_METRICS[metric];
    const tokens=strategicTokens({boundaries:data.boundaries,state,metric});
    const result=drawStrategyTokens(ctx,tokens,project,canvas.width,canvas.height,selected,metric,annualCatalogs()[spec.catalog]?.provenance);
    hits.push(...result.hits);
    $('strategyStatus').textContent=spec.label+' · '+popYear+' · '+spec.unit+' · '+result.visible.length+' visible, '+result.culled+' overlap-hidden. ? = unavailable. Select or zoom to inspect exact values. Tokens are territory totals, not locations.';
  }
  hits.push(...strategyWorld.overlay(ctx,currentCamera(),project,flow));
  }
  $('legend').textContent=mineralView?((mineral.group?.commodity??'USGS')+' · '+(mineral.group?.detail??'No selected series')+' · '+popYear+' · '+(mineral.group?.unit??'')+' · '+mineral.rows.size+'/'+mineral.total+' mapped; '+mineral.unmapped.length+' held/unmapped. Gold = numeric magnitude (fixed log scale across years within selected series); slate = zero; purple = withheld; amber = bounds/range; blue = qualitative/small; gray = unavailable. '+MINERAL_SCOPE):resourceView?(resource.spec.label+' · '+popYear+' · '+resource.spec.unit+' · '+resource.rows.size+'/'+resource.total+' matched. Dark gray = missing/held; slate = observed zero. '+(resource.spec.kind==='rent'?'WDI staff estimates; last numeric year 2021. Not physical reserves or production.':'Ember annual generation, not capacity.')+' Conditional publisher-code associations.'):historicalTrade?('Historical '+TRADE_VIEWS[key].label+' '+popYear+', current USD. '+(key==='trade-balance'?'Green = surplus; red = deficit; light gray = zero. ':'')+'Dark gray = missing or held. Code matches: '+tradeRows.size+'/'+tradeMatches.total+' features. WDI; modern reference boundaries.'):historicalElectricity?('Historical electricity '+ELECTRICITY_VIEWS[key].label+' '+popYear+', '+ELECTRICITY_VIEWS[key].unit+'. Gray = missing or held. Code matches: '+electricityRows.size+'/'+electricityMatches.total+' features. Ember; modern reference boundaries.') :key==='real-gdp'?('Real GDP '+gdpYear+', constant 2015 USD (fixed logarithmic color). Gray = missing or held. Code matches: '+realGdpMatches.matched.size+'/'+realGdpMatches.total+' features. Modern reference boundaries; statistical footprints unverified.'):key==='gdp'?`Nominal GDP ${gdpYear}, current USD (fixed logarithmic color). Gray = missing or held. Code matches: ${gdpMatches.matched.size}/${gdpMatches.total} features. Not real output. Modern reference boundaries; statistical footprints unverified.`:key==='population'?`Population ${popYear}, persons (fixed logarithmic color). Gray = missing or held. Code matches: ${populationMatches.matched.size}/${populationMatches.total} features. Modern reference boundaries; statistical footprints unverified.`:key==='energy'?`Total generation, TWh (log color). Gray = missing. Exact overview matches: ${matched}/${joined.total}. Held rows: ${joined.held.length}. Footprints not certified equivalent.`:key==='boundaries'?'Natural Earth cartographic boundaries; not a sovereignty determination.':key==='history'?`Source-date filter: ${history.visible.length}/${history.total} places; ${history.unknown} unknown intervals. Present-day reference boundaries, not historical borders.`:'Points aggregated into 12-pixel screen cells. Zoom to inspect.';
  if(preview){if(!['population','gdp','real-gdp'].includes(key)&&!isElectricityView(key)&&!isTradeView(key)&&!isResourceView(key)&&key!=='minerals')$('legend').textContent='Local Natural Earth reference geography · historical population, both GDP measures, electricity and trade available when loaded; other layers require a private world bundle.';$('source').textContent='Natural Earth 1:110m repository snapshot · public domain per DATA-LICENSES.md · not a current sovereignty statement. No live observations loaded.'+(mapPopulation?' | '+mapPopulation.provenance.attribution+' · '+(mapPopulation.provenance.source_url||mapPopulation.provenance.indicator_glossary_url||'World Bank WDI'):'')+(mapGdp?' | '+mapGdp.provenance.attribution+' · '+mapGdp.provenance.license_url+' · '+mapGdp.provenance.source_url:'')+(mapRealGdp?' | '+mapRealGdp.provenance.attribution+' · '+mapRealGdp.provenance.license_url+' · '+mapRealGdp.provenance.source_url+' · updated '+mapRealGdp.provenance.last_updated_as_reported:'')+(mapElectricity?' | '+mapElectricity.provenance.attribution+' · '+mapElectricity.provenance.license_url+' · '+mapElectricity.provenance.source_url+' · HTTP Last-Modified '+mapElectricity.provenance.source_http_last_modified:'')+(mapTrade?' | '+mapTrade.provenance.attribution+' · '+mapTrade.provenance.license_url+' · '+Object.values(mapTrade.provenance.source_urls).join(' · ')+' · updated '+mapTrade.provenance.last_updated_as_reported:'')+(resourceView&&resource.spec.kind==='rent'&&resourceCatalog?' | '+resourceCatalog.provenance.attribution+' · '+resourceCatalog.provenance.license_url+' · '+resourceCatalog.provenance.sources[resource.spec.indicator].api_url:'')+(mineralView?' | USGS MCS 2026 · CC0 · '+mineral.source+' · '+mineral.sourceSha:'');return;}
  if(useGlobe&&overlays.size)$('legend').textContent='Globe points are visual overlays; use Flat map to inspect individual points. '+$('legend').textContent;
  const active=[...new Set(['boundaries',key,...overlays])].filter(k=>!['population','gdp','real-gdp'].includes(k)&&!isElectricityView(k)&&!isTradeView(k)&&!isResourceView(k)&&k!=='minerals');$('legend').textContent+=' · Overlays: '+([...overlays].join(', ')||'none');if(history&&key!=='history')$('legend').textContent+=' · '+history.visible.length+' historic places in source-date filter.';
  $('source').textContent=active.map(k=>{const e=manifest.layers[k];return `Research only · ${e.records} records · ${e.license||'License unknown'} · ${e.source_url||''} · checked ${e.last_validated_epoch?new Date(e.last_validated_epoch*1000).toISOString():'unknown'} · ${e.cache_status||'unknown cache status'}`;}).join(' | ')+(mapPopulation?' | '+mapPopulation.provenance.attribution+' · '+(mapPopulation.provenance.source_url||mapPopulation.provenance.indicator_glossary_url||'World Bank WDI'):'')+(mapGdp?' | '+mapGdp.provenance.attribution+' · '+mapGdp.provenance.license_url+' · '+mapGdp.provenance.source_url:'')+(mapRealGdp?' | '+mapRealGdp.provenance.attribution+' · '+mapRealGdp.provenance.license_url+' · '+mapRealGdp.provenance.source_url+' · updated '+mapRealGdp.provenance.last_updated_as_reported:'')+(mapElectricity?' | '+mapElectricity.provenance.attribution+' · '+mapElectricity.provenance.license_url+' · '+mapElectricity.provenance.source_url+' · HTTP Last-Modified '+mapElectricity.provenance.source_http_last_modified:'')+(mapTrade?' | '+mapTrade.provenance.attribution+' · '+mapTrade.provenance.license_url+' · '+Object.values(mapTrade.provenance.source_urls).join(' · ')+' · updated '+mapTrade.provenance.last_updated_as_reported:'')+(resourceView&&resource.spec.kind==='rent'&&resourceCatalog?' | '+resourceCatalog.provenance.attribution+' · '+resourceCatalog.provenance.license_url+' · '+resourceCatalog.provenance.sources[resource.spec.indicator].api_url:'')+(mineralView?' | USGS MCS 2026 · CC0 · '+mineral.source+' · '+mineral.sourceSha:'');
}
$('folder').onchange=async e=>{const token=++generation;data=null;manifest=null;selected=null;preview=false;$('layer').disabled=true;for(const id of ['showAirports','showQuakes','showHistory']){$(id).checked=false;$(id).disabled=true;}draw();status('Verifying local files…');try{const [m,d]=await load(e.target.files);if(token!==generation)return;manifest=m;data=d;const extent=historyExtent(d.history);$('allYears').checked=true;$('unknownDates').checked=false;$('year').disabled=true;if(extent){$('year').min=extent[0];$('year').max=extent[1];$('year').value=extent[0];} $('allYears').disabled=!extent;$('layer').value='boundaries';for(const opt of $('layer').options)opt.disabled=false;$('layer').disabled=false;for(const id of ['showAirports','showQuakes','showHistory'])$(id).disabled=false;status(`Verified local research bundle: ${m.snapshot}`);draw();}catch(err){if(token===generation)status(`Rejected: ${err.message}`);}};
$('allYears').onchange=()=>{$('year').disabled=$('allYears').checked;draw();};$('year').oninput=draw;$('unknownDates').onchange=draw;
$('wdiFolder').onchange=async e=>{const token=++wdiGeneration;demographics=null;mapPopulation=null;draw();$('wdiStatus').textContent='Checking WDI export…';try{const d=await loadGlobal(e.target.files);if(token!==wdiGeneration)return;demographics=d;installPopulation(d);$('wdiStatus').textContent='WDI verified · '+d.index.size+' entries · '+d.provenance.last_updated_as_reported;draw();}catch(err){if(token===wdiGeneration){$('wdiStatus').textContent='Rejected: '+err.message;draw();}}};
$('strategyTokens').onchange=draw;$('strategyMetric').onchange=draw;
$('modelSkillHorizon').onchange=draw;
$('populationReference').onclick=loadReferencePopulation;$('worldYear').oninput=draw;
for(const id of ['showAirports','showQuakes','showHistory'])$(id).onchange=draw;
$('supply').oninput=updateDossier;$('population').oninput=updateDossier;
$('layer').onchange=()=>{$('detail').textContent='Click a map object to inspect it.';cameraController.sync();};$('reset').onclick=()=>{scale=1;pan=[0,0];globe?.reset();draw();};
canvas.addEventListener('wheel',e=>{e.preventDefault();scale=Math.max(1,Math.min(strategyWorld.enabled()?120:40,scale*Math.exp(-e.deltaY*.001)));draw();},{passive:false});
canvas.onpointerdown=e=>{drag={x:e.clientX,y:e.clientY,moved:false};canvas.setPointerCapture(e.pointerId);};canvas.onpointermove=e=>{if(!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(dx||dy){drag.moved=true;pan[0]+=dx;pan[1]+=dy;drag.x=e.clientX;drag.y=e.clientY;draw();}};canvas.onpointercancel=()=>{drag=null;};canvas.onpointerup=e=>{if(drag&&!drag.moved){const r=canvas.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;const hit=hits.slice().reverse().find(h=>ctx.isPointInPath(h.path,x,y,'evenodd'));$('detail').textContent=hit?JSON.stringify(hit.detail,null,2):'No object selected.';if(hit?.country){selected=hit.country;$('supply').value=0;$('population').value=0;}const tile=strategyWorld.inspect(x,y,currentCamera(),hit);if(hit?.country||tile)draw();}drag=null;};
const useCesium=new URLSearchParams(location.search).get('world')==='1'&&new URLSearchParams(location.search).get('renderer')==='cesium';
const cameraController=createCameraController({
  flatCanvas:canvas,globeCanvas:$(useCesium?'cesiumCanvas':'globeCanvas'),mode:$('cameraMode'),status:$('cameraStatus'),
  redraw:draw,onGlobe:view=>{globe=view;},
  allowGlobe:()=>!(useCesium&&$('layer').value==='model-skill'),
  createGlobe:async()=>{
    const select=p=>{selected=p;$('detail').textContent=JSON.stringify(p,null,2);$('supply').value=0;$('population').value=0;draw();};
    if(useCesium){const {CesiumWorld}=await import('./cesium-world.mjs');return CesiumWorld.create($('cesiumCanvas'),select);}
    const {GlobeView}=await import('./globe.mjs');return new GlobeView($('globeCanvas'),select);
  }
});
if(new URLSearchParams(location.search).get('world')==='1'){
  $('worldCameraBar').hidden=false;
  $('worldCameraHome').onclick=()=>$('reset').click();
  $('worldCameraFocus').onclick=()=>{const f=data?.boundaries.find(f=>f.properties===selected);if(f){const xy=territoryAnchor(f);if(!xy)return;if(globe&&$('cameraMode').value==='globe')globe.focus(xy);else{scale=3;const unit=Math.min(canvas.width/360,canvas.height/180)*scale;pan=[-xy[0]*unit,xy[1]*unit];draw();}}};
  $('worldCameraZoomIn').onclick=()=>{if(globe&&$('cameraMode').value==='globe'){globe.zoomBy?.(0.55);}else{scale=Math.min(40,scale*1.6);draw();}};
  $('worldCameraZoomOut').onclick=()=>{if(globe&&$('cameraMode').value==='globe'){globe.zoomBy?.(1.8);}else{scale=Math.max(1,scale/1.6);draw();}};
  $('worldCameraFlat').onclick=()=>{const mode=$('cameraMode');if(mode.value==='globe'){globe?.regional?.close();if(globe?.cityActive)globe.city.close();mode.value='flat';}else if(![...mode.options].find(o=>o.value==='globe').disabled){mode.value='globe';}else{location.reload();return;}mode.dispatchEvent(new Event('change'));};
  $('worldCameraWide').onclick=()=>{const on=document.documentElement.toggleAttribute('data-wide-world');$('worldCameraWide').setAttribute('aria-pressed',String(on));requestAnimationFrame(()=>{globe?.schedule();draw();});};
  $('worldCameraPlay').onclick=()=>{const e=$('connectedMotion');e.checked=!e.checked;e.dispatchEvent(new Event('change'));};
}
async function loadLocalOverview(){
  const token=generation;
  try{
    const response=await fetch('../data/ne110.countries.json');if(!response.ok)throw Error('Local geometry unavailable');
    const boundaries=normalizeLegacyBoundaries(await response.json());
    if(token!==generation||data)return;
    data={boundaries,energy:[],airports:[],earthquakes:[],history:[]};preview=true;
    $('layer').value='boundaries';for(const opt of $('layer').options)opt.disabled=opt.value!=='boundaries';
    $('layer').disabled=false;status('Local reference map · '+boundaries.length+' features · select bundle for observations.');draw();
  }catch(err){if(token===generation&&!data)status('Select a local world bundle. Reference map unavailable.');}
}
$('flowMode').onchange=draw;
async function loadFlowSample(){
  try{
    const response=await fetch('./samples/electricity-integral-minimal.json');if(!response.ok)throw Error('Sample unavailable');
    const doc=await response.json();sampleFlow(doc,'cbpf');sampleFlow(doc,'cbet');
    flowDoc=doc;$('flowMode').disabled=false;updateFlow();draw();
  }catch(err){$('flowInfo').textContent='Historical sample unavailable or rejected.';}
}
async function initGdp(){
  try{mapGdp=await loadGdpReference();gdpState='ready';}
  catch(err){mapGdp=null;gdpState='failed';}
  draw();
}
async function initRealGdp(){
  try{mapRealGdp=await loadRealGdpReference();realGdpState='ready';}
  catch(err){mapRealGdp=null;realGdpState='failed';}
  draw();
}
async function initElectricity(){
  try{mapElectricity=await loadEmberYearly();electricityState='ready';}
  catch(err){mapElectricity=null;electricityState='failed';}
  draw();
}
async function initTrade(){
  try{mapTrade=await loadTrade();tradeState='ready';}
  catch(err){mapTrade=null;tradeState='failed';}
  draw();
}
async function initResources(){try{resourceCatalog=await loadResourceRents();resourceState='ready';}catch{resourceCatalog=null;resourceState='failed';}draw();}
async function initCompute(){
  try{computeCatalog=await loadComputeCatalog();computeState='ready';}
  catch(err){computeCatalog=null;computeState='failed';}
  updateComputeDossier();
}
const mineralPanel=createMineralPanel(document,{
 onReady:draw,
 onMap:year=>{if(!Number.isInteger(year))return;$('layer').value='minerals';$('worldYear').value=String(year);draw();},
 onChange:year=>{if($('layer').value==='minerals'&&Number.isInteger(year))$('worldYear').value=String(year);draw();}
});
const workspace=createWorkspace({document,onSelect:p=>{selected=p;$('detail').textContent=JSON.stringify(p,null,2);$('supply').value=0;$('population').value=0;draw();}});
const strategyWorld=createStrategyWorld(document,{redraw:draw,zoomTo:([lon,lat],target)=>{scale=Math.min(120,target??Math.max(2,scale*2.5));const unit=Math.min(canvas.width/360,canvas.height/180)*scale;pan=[-lon*unit,lat*unit];draw();}});
const emptyBoundaries=Object.freeze([]),historyPanel=createHistoryPanel(document),advisorPanel=createAdvisorPanel(document),territoryScenarioPanel=createTerritoryScenarioPanel(document,draw),scenarioMapControl=createScenarioMapControl(document,draw);
const presentation=createPresentation();
const connectedPanel=createConnectedPanel(document,{redraw:draw,select:p=>{selected=p;draw();},focus:xy=>globe?.focus(xy)});
if(connectedPanel){$('cameraMode').value='globe';}
new ResizeObserver(draw).observe(canvas);draw();cameraController.init();loadLocalOverview();loadFlowSample();initCompute();loadReferencePopulation();initGdp();initRealGdp();initElectricity();initTrade();initResources();
document.querySelector('[data-dossier-tab=resources]').addEventListener('click',updateResourceDossier);
