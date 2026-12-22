// Regional narrative inside the existing Earth, not a second map or a measured flow model.
// Rounded public-place reference anchors; no engineering alignment, route geometry or individual movement.
import {MUNICIPAL_POPULATION,POPULATION_SOURCE,populationSummary,populationDiameter,formatPopulation} from './regional-population.mjs';
import {HOTEL_SOURCE,WATER_PEAK,hotelSeason,waterEquivalent,scenarioWaterDemand} from './regional-season.mjs';
import {WATER_PLAN,annualWaterBudget} from './regional-water-budget.mjs';
const BUS='https://turismo.torrevieja.es/es/planifica/como-desplazarse',AENA='https://www.aena.es/es/alicante-elche-miguel-hernandez/como-llegar/autobus.html',SALT='https://turismo.torrevieja.es/es/que-hacer/las-salinas',PARK='https://turismo.torrevieja.es/es/poi/parque-natural-de-las-lagunas-de-la-mata-torrevieja',AIR='https://www.aena.es/es/aerolineas/aeropuertos-y-destinos/nuestros-aeropuertos/alicante-elche-miguel-hernandez.html';
const WATER='https://www.chsegura.es/es/confederacion/prensa-publicaciones-y-difusion/noticias/La-CHS-tramita-la-peticion-de-la-MCT-de-20-hm3-de-agua-para-abastecimiento-procedentes-de-la-desaladora-de-Torrevieja/',DESAL='https://www.acuamed.es/actuaciones/alicante-planta-desaladora-para-garantizar-los-regadios-del-trasvase-tajo-segura-torrevieja/',RIVER='https://www.orihuela.es/servicios-basicos/medio-ambiente/el-rio-segura/',RETURN='https://www.chsegura.es/va/confederacion/prensa-publicaciones-y-difusion/noticias/La-CHS-ha-venido-actuando-en-la-desembocadura-del-Rio-Segura-como-una-muestra-mas-del-compromiso-del-organismo-de-cuenca-con-la-Vega-Baja./';
export const WATER_ALLOCATION=Object.freeze({year:2023,authorized:40,requested:20,released:20,unit:'hm³',source:WATER});
export const REGION=Object.freeze({
 id:'costa-blanca',title:'Costa Blanca',center:[-.61,38.17],radius:28000,
 nodes:{
  alicante:{name:'Alicante',xy:[-.48,38.35],kind:'city',role:'Regional urban and transport hub',source:AENA},
  airport:{name:'Alicante–Elche airport',xy:[-.56,38.28],kind:'gateway',role:'International passenger gateway in Elche municipality',source:AIR},
  elche:{name:'Elche',xy:[-.70,38.27],kind:'city',role:'City connected to the airport by bus',source:AENA},
  guardamar:{name:'Guardamar',xy:[-.65,38.09],kind:'city',role:'Coastal municipality connected to the airport',source:AENA},
  torrevieja:{name:'Torrevieja',xy:[-.68,37.98],kind:'city',role:'Coastal city with regular intercity bus connections',source:BUS},
  orihuela:{name:'Orihuela',xy:[-.95,38.08],kind:'city',role:'Inland city in the lower Segura agricultural plain',source:RIVER},
  mata:{name:'La Mata lagoon',xy:[-.70,38.04],kind:'nature',role:'Concentration stage of the salt system',source:SALT},
  rosa:{name:'Pink lagoon',xy:[-.72,38.00],kind:'nature',role:'Crystallisation and extraction; protected wetland',source:SALT}
 },
 links:[
  {id:'airport-alicante',a:'airport',b:'alicante',type:'bus',label:'C-6 · airport ↔ Alicante',source:AENA},
  {id:'airport-elche',a:'airport',b:'elche',type:'bus',label:'R11 · airport ↔ Elche',source:AENA},
  {id:'airport-guardamar',a:'airport',b:'guardamar',type:'bus',label:'Airport ↔ Guardamar connection',source:AENA},
  {id:'airport-torrevieja',a:'airport',b:'torrevieja',type:'bus',label:'Direct airport bus connection',source:BUS},
  {id:'alicante-torrevieja',a:'alicante',b:'torrevieja',type:'bus',label:'Regular intercity connection',source:BUS},
  {id:'salt',a:'mata',b:'rosa',type:'process',label:'Concentration → crystallisation',source:SALT},
  {id:'river',a:'orihuela',b:'guardamar',type:'river',label:'Lower Segura valley → Mediterranean (schematic)',source:RIVER}
 ],
 stories:{
  overview:{title:'Regional network · overview',steps:[
   {title:'01 / One region, connected systems',focus:'torrevieja',links:['airport-alicante','airport-elche','airport-guardamar','airport-torrevieja','alicante-torrevieja','salt','river'],text:'The airport and intercity buses connect the coastal cities. The lower Segura ties the agricultural plain to the coast. The lagoons illustrate a distinct salt-production process. Select a place or a connection to trace its role.',fact:'8 reference places · 7 documented relationships · separate system boundaries',source:BUS,view:{center:[-.715,38.17],radius:34000}}
  ]},
  season:{title:'Torrevieja · seasonal pressure',steps:[
   {title:'01 / Hotel season, observed nights',focus:'torrevieja',links:[],season:'hotel',text:'Published hotel nights reveal seasonal demand in covered establishments. Missing months remain unknown. Hotels are only one part of local tourism; the figures do not count second-home residents or all visitors.',fact:'2025 · 7 of 12 published months · INE EOH via secondary source',source:HOTEL_SOURCE.url,view:{center:[-.68,37.98],radius:8200}},
   {title:'02 / The summer water peak',focus:'torrevieja',links:[],season:'water',text:'In its October 2024 report, the municipality identified 12 August as the highest daily consumption recorded that year to date. A water-equivalent population depends on an assumed consumption rate and is not a head count.',fact:'12 Aug 2024 · approximately 47,000 m³ supplied in one day',source:WATER_PEAK.source,view:{center:[-.685,37.995],radius:10500}},
   {title:'03 / Water demand sensitivity',focus:'torrevieja',links:[],season:'scenario',text:'Change the assumed demand-equivalent population and per-person daily use. This arithmetic scenario is independent of observed hotel nights; it is not a forecast, plant capacity estimate or measured service deficit.',fact:'Hypothetical scenario · no inferred tourist counts or supply allocation',source:WATER_PEAK.source,view:{center:[-.685,37.995],radius:10500}}
  ]},
  metabolism:{title:'Water · energy · agriculture',steps:[
   {title:'01 / Shared regional resource',focus:'torrevieja',links:[],budget:true,text:'The 2023 expansion decision specifies 80 to 120 hm³/year design capacity. Explore annual water and energy accounting under explicit assumptions. No allocation to individual municipalities or farms is inferred.',fact:'Dated design reference · scenario outputs, not live operations',source:WATER_PLAN.capacitySource,view:{center:[-.715,38.17],radius:34000}}
  ]},
  population:{title:'Population · municipal scale',steps:[
   {title:'01 / Five municipalities, different scales',focus:'torrevieja',links:[],population:true,text:'Compare registered populations on 1 January 2025. Circle area represents municipal population, not urban density, visitor flows or the physical extent of a city. Select a municipality for its count and source.',fact:'Five selected municipalities · Padrón, 1 Jan 2025 · secondary transcription',source:POPULATION_SOURCE.retrieval,view:{center:[-.715,38.17],radius:34000}}
  ]},
  coast:{title:'The coast and its gateway',steps:[
   {title:'01 / Arrive in Costa Blanca',focus:'airport',links:['airport-alicante','airport-elche'],text:'The airport links the region to international travel. The C-6 and R11 connect its terminal with Alicante and Elche.',fact:'≈20 million passenger movements · 2025',source:AIR},
   {title:'02 / Travel down the coast',focus:'guardamar',links:['airport-guardamar','airport-torrevieja','alicante-torrevieja'],text:'Regular public transport connects the airport and regional cities with the southern coast. Torrevieja is linked directly to the airport and Alicante.',fact:'Documented bus services · no passenger counts by connection',source:BUS},
   {title:'03 / A coastal destination',focus:'torrevieja',links:['airport-torrevieja','alicante-torrevieja'],text:'Torrevieja is part of the wider urban and tourism system. Explore its buildings and coast at street scale; actual visitor distribution is not known here.',fact:'Reference city · not a measured tourist flow',source:BUS}
  ]},
  water:{title:'Water, cities and agriculture',steps:[
   {title:'01 / The lower Segura valley',focus:'orihuela',links:['river'],text:'The lower Segura crosses the Vega Baja agricultural plain before reaching the Mediterranean near Guardamar. The river connects inland landscape and coast; the line is a schematic geographic relationship, not its channel.',fact:'Lower Segura · Orihuela → Guardamar',source:RIVER,view:{center:[-.80,38.085],radius:17000}},
   {title:'02 / Turning seawater into a resource',focus:'torrevieja',links:[],text:'Desalination in Torrevieja provides complementary water for public supply and irrigation across the wider Segura system. Its output is not assigned to individual towns or farms here.',fact:'Complementary supply and irrigation · Acuamed project objective',source:DESAL,view:{center:[-.685,37.995],radius:7600}},
   {title:'03 / One resource, competing uses',focus:'torrevieja',links:[],text:'On 26 April 2023 CHS reported a request for 20 hm³ for public supply from an authorized annual maximum of 40 hm³. The other 20 hm³ were identified for transfer-dependent irrigation. CHS later reported the authorization reduction on 14 June 2023; a further concession entered public consultation in July 2025. None of these figures measures deliveries.',fact:'April 2023 request · June 2023 authorization change',source:WATER,allocation:true,view:{center:[-.77,38.045],radius:15500}},
   {title:'04 / Water returns to the coast',focus:'guardamar',links:['river'],text:'CHS describes the old river channel near Guardamar as receiving irrigation return water through drainage channels. This connects agriculture and the coastal environment, without quantifying or mapping individual flows.',fact:'CHS · 7 September 2021',source:RETURN,view:{center:[-.73,38.09],radius:13000}}
  ]},
  salt:{title:'Salt, sun and protected wetlands',steps:[
   {title:'01 / Two connected lagoons',focus:'mata',links:['salt'],text:'La Mata and Torrevieja lagoons form a protected wetland system. Their ecological value coexists with salt production.',fact:'3,700 ha natural park · tourism authority reference',source:PARK},
   {title:'02 / Concentration and crystallisation',focus:'rosa',links:['salt'],text:'Water evaporation concentrates brine in La Mata; crystallisation and salt extraction take place in the Torrevieja lagoon. The line explains the process, not a mapped pipeline.',fact:'≈500,000 tonnes salt per year · undated indicative estimate',source:SALT}
  ]}
 }
});
export const storyStep=(story,index)=>REGION.stories[story]?.steps[index]??null;
export function validateRegion(r=REGION){
 const ids=new Set();
 for(const n of Object.values(r.nodes))if(!n.xy.every(Number.isFinite)||n.xy[0]<-1||n.xy[0]>0||n.xy[1]<37.8||n.xy[1]>38.5||!n.source.startsWith('https://'))throw Error('Invalid regional reference');
 for(const e of r.links){if(ids.has(e.id)||!r.nodes[e.a]||!r.nodes[e.b]||e.a===e.b||!['bus','process','river'].includes(e.type))throw Error('Invalid regional link');ids.add(e.id);}
 for(const s of Object.values(r.stories))for(const step of s.steps)if(!r.nodes[step.focus]||step.links.some(id=>!ids.has(id)))throw Error('Invalid story');
 return true;
}
export function chapterView(story,index){
 const s=storyStep(story,index);if(!s)return null;
 if(s.view)return s.view;
 if(story==='salt')return {center:[-.70,38.015],radius:7200};
 if(index===0)return {center:[-.60,38.32],radius:17000};
 if(index===2)return {center:[-.69,38.02],radius:11500};
 return {center:REGION.center,radius:REGION.radius};
}
export function allocationSegments(a=WATER_ALLOCATION){
 if(![a.authorized,a.requested,a.released].every(v=>Number.isFinite(v)&&v>=0)||a.authorized<=0||Math.abs(a.authorized-a.requested-a.released)>1e-8)throw Error('Invalid water allocation');
 return [{label:'Public supply requested',value:a.requested,share:a.requested/a.authorized,color:'#74cfe5'},{label:'Released for irrigation',value:a.released,share:a.released/a.authorized,color:'#b3d38e'}];
}
// Explicit relation graph: no invented link quantities or transportation routes.
export function regionalConnections(node,region=REGION){
 return region.links.filter(e=>e.a===node||e.b===node).map(e=>({...e,peer:e.a===node?e.b:e.a,direction:e.type==='bus'?'both':e.a===node?'out':'in'}));
}
export function frameRegion(story,index,region=REGION){
 const step=storyStep(story,index);if(!step)return null;
 if(story==='overview')return {center:[-.715,38.17],radius:34000};
 return chapterView(story,index);
}
export function playbackAllowed({active,playing,visible,city,regional,reduced}){
 return !!(active&&playing&&visible&&!city&&regional&&!reduced);
}
export class RegionalStory{
 constructor(view){
  this.view=view;this.C=view.C;this.active=false;this.story='coast';this.index=0;this.playing=false;this.last=0;this.motion=[];this.frameTimer=null;this.elapsed=0;this.clock=null;
  const $=id=>document.getElementById(id);this.$=$;
  this.root=$('regionalStory');this.toggle=$('worldRegion');this.toggle.disabled=false;
  const opts={signal:view.events.signal};
  document.addEventListener('visibilitychange',()=>{this.clock=null;this.queueFrame();},opts);
  view.scene.camera.changed.addEventListener(()=>{if(this.active)this.queueFrame();});
  const overview=document.createElement('button');overview.type='button';overview.textContent='Show all regional connections';overview.id='regionalOverview';overview.style.cssText='width:100%;margin-top:7px';$('regionalStorySelect').after(overview);
  overview.addEventListener('click',()=>{this.story='overview';this.index=0;this.playing=false;menu.value=this.story;this.render(true);},opts);
  // Derive story menu from the catalog; one regional renderer for every narrative.
  const menu=$('regionalStorySelect');menu.replaceChildren();
  for(const [id,story] of Object.entries(REGION.stories)){const o=document.createElement('option');o.value=id;o.textContent=story.title;menu.append(o);}
  menu.value=this.story;
  const allocation=document.createElement('div');allocation.id='regionalAllocation';allocation.hidden=true;
  allocation.style.cssText='margin-top:12px;padding:10px;border:1px solid #45696b;border-radius:8px;background:#10252d';
  $('regionalFact').after(allocation);this.allocation=allocation;
  const population=document.createElement('div');population.id='regionalPopulation';population.hidden=true;population.style.cssText='margin-top:12px;padding:10px;border:1px solid #45696b;border-radius:8px;background:#10252d';allocation.after(population);this.population=population;
  const season=document.createElement('div');season.id='regionalSeason';season.hidden=true;season.style.cssText='margin-top:12px;padding:10px;border:1px solid #45696b;border-radius:8px;background:#10252d';population.after(season);this.season=season;
  const budget=document.createElement('div');budget.id='regionalWaterBudget';budget.hidden=true;budget.style.cssText='margin-top:12px;padding:10px;border:1px solid #45696b;border-radius:8px;background:#10252d';season.after(budget);this.budget=budget;
  const nav=document.createElement('div');nav.id='regionalPlaces';nav.style.cssText='display:flex;flex-wrap:wrap;gap:5px;margin-top:8px';
  $('regionalNode').after(nav);this.nav=nav;
  const connections=document.createElement('div');connections.id='regionalConnections';connections.style.cssText='display:grid;gap:6px;margin-top:8px';nav.after(connections);this.connections=connections;
  const focusButton=document.createElement('button');focusButton.type='button';focusButton.textContent='Focus selected place';focusButton.hidden=true;focusButton.style.cssText='width:100%;margin-top:7px';nav.after(focusButton);this.focusButton=focusButton;
  focusButton.addEventListener('click',()=>{if(!this.selectedNode)return;this.playing=false;this.renderPlayback();if(this.view.cityActive)this.view.city.close();const xy=REGION.nodes[this.selectedNode].xy;this.view.scene.camera.flyTo({destination:this.C.Cartesian3.fromDegrees(...xy,18000),orientation:{heading:0,pitch:-Math.PI/2,roll:0},duration:matchMedia('(prefers-reduced-motion: reduce)').matches?0:1.2});},opts);
  this.toggle.addEventListener('click',()=>this.active?this.close():this.open(),opts);
  $('regionalClose').addEventListener('click',()=>this.close(),opts);
  $('regionalStorySelect').addEventListener('change',e=>{this.story=e.target.value;this.index=0;this.render(true);},opts);
  $('regionalPrev').addEventListener('click',()=>this.move(-1),opts);
  $('regionalNext').addEventListener('click',()=>this.move(1),opts);
  $('regionalPlay').addEventListener('click',()=>{this.playing=!this.playing;this.clock=null;this.renderPlayback();this.queueFrame();this.view.schedule();},opts);
  $('regionalExplore').addEventListener('click',()=>{const n=REGION.nodes[storyStep(this.story,this.index).focus];this.playing=false;this.clock=null;this.render(false);view.openCity(n.kind==='nature'?REGION.nodes.torrevieja.xy:n.xy);},opts);
 }
 open(){if(this.active)return;this.active=true;document.documentElement.setAttribute('data-region-active','');this.root.hidden=false;this.$('legend').textContent='Regional reference · teal: bus · pink: salt · blue: river relationship · illustrative links.';document.querySelector('.territory-panel').scrollTop=0;this.toggle.setAttribute('aria-pressed','true');this.view.enableDetail(true);if(this.view.cityActive)this.view.city.close();this.render(true);}
 close(){this.active=false;this.clock=null;this.cancelFrame();document.documentElement.removeAttribute('data-region-active');this.playing=false;this.root.hidden=true;this.toggle.setAttribute('aria-pressed','false');this.layer?.removeAll();this.motion=[];this.$('legend').textContent='Gold markers: reference cities · lines: annual statistical links, not live movement. Select countries or places.';this.view.schedule();}
 move(delta){const steps=REGION.stories[this.story].steps;this.index=(this.index+delta+steps.length)%steps.length;this.elapsed=0;this.clock=null;this.render(true);}
 focus(id){
  const n=REGION.nodes[id],C=this.C;if(!n)return;
  if(this.view.cityActive)this.view.city.close();
  const {center,radius}=frameRegion(this.story,this.index);
  this.view.scene.camera.flyToBoundingSphere(new C.BoundingSphere(C.Cartesian3.fromDegrees(...center,0),radius),{offset:new C.HeadingPitchRange(C.Math.toRadians(-12),C.Math.toRadians(-67),radius*3.1),duration:matchMedia('(prefers-reduced-motion: reduce)').matches?0:1.25});
 }
 inspect(id){if(!this.active||!REGION.nodes[id])return false;const n=REGION.nodes[id];this.selectedNode=id;this.focusButton.hidden=false;const p=MUNICIPAL_POPULATION[id],populationMode=storyStep(this.story,this.index).population;this.$('regionalNode').textContent=n.name+' · '+n.role+(populationMode&&p?' · '+formatPopulation(p.value)+' registered residents (1 Jan 2025)':'');this.$('regionalNodeSource').href=populationMode&&p?POPULATION_SOURCE.retrieval:n.source;this.$('regionalNodeSource').hidden=false;this.renderConnections(id);return true;}
 render(fly){
  if(!this.active)return;
  const s=storyStep(this.story,this.index),$=this.$;
  $('regionalTitle').textContent=s.title;$('regionalText').textContent=s.text;$('regionalFact').textContent=s.fact;$('regionalSource').href=s.source;$('regionalSource').hidden=this.story==='overview';
  $('regionalStep').textContent=(this.index+1)+' / '+REGION.stories[this.story].steps.length;
  $('regionalExplore').textContent=REGION.nodes[s.focus].kind==='nature'?'Explore nearby Torrevieja in 3D':'Explore this place in 3D';
  this.elapsed=0;this.clock=null;this.renderAllocation(s);this.renderPopulation(s);this.renderSeason(s);this.renderBudget(s);this.$('legend').textContent=s.budget?'Annual water balance · hypothetical values, dated design reference.':s.season?'Torrevieja · dated tourism and water evidence · no measured regional flows.':s.population?'Population · circle area ∝ municipal Padrón, 1 Jan 2025 · not density or traffic.':'Regional reference · teal: bus · pink: salt · blue: river relationship · illustrative links.';this.connections.replaceChildren();this.selectedNode=null;this.focusButton.hidden=true;this.nav.replaceChildren();
  for(const id of this.contextNodes(s)){const b=document.createElement('button');b.type='button';b.textContent=REGION.nodes[id].name;b.style.cssText='font-size:10px;padding:5px 7px';b.addEventListener('click',()=>this.inspect(id));this.nav.append(b);}
  $('regionalNode').textContent='Select a map marker or place below';$('regionalNodeSource').hidden=true;
  this.build(s);this.renderPlayback();if(fly)this.focus(s.focus);this.queueFrame();this.view.schedule();
 }
 contextNodes(step){
  if(step.budget)return new Set(['torrevieja','orihuela','guardamar']);
  if(step.season)return new Set(['torrevieja']);
  if(step.population)return new Set(Object.keys(MUNICIPAL_POPULATION));
  const ids=new Set(this.story==='overview'?Object.keys(REGION.nodes):this.story==='coast'?['alicante','airport','elche','guardamar','torrevieja']:this.story==='water'?['orihuela','guardamar','torrevieja']:['mata','rosa','torrevieja']);
  ids.add(step.focus);for(const e of REGION.links)if(step.links.includes(e.id)){ids.add(e.a);ids.add(e.b);}return ids;
 }
 renderConnections(id){
  const root=this.connections;root.replaceChildren();
  for(const e of regionalConnections(id)){
   const b=document.createElement('button');b.type='button';b.style.cssText='text-align:left;padding:7px;font-size:11px;border-color:#48696d';
   b.textContent=(e.direction==='both'?'↔ ':e.direction==='out'?'→ ':'← ')+REGION.nodes[e.peer].name+' · '+e.label;
   b.onclick=()=>{this.playing=false;this.story='overview';this.index=0;this.$('regionalStorySelect').value=this.story;this.render(false);this.inspectLink(e.id);};root.append(b);
  }
  if(!root.childElementCount){const p=document.createElement('small');p.textContent='No documented connection in this regional graph.';root.append(p);}
 }
 inspectLink(id){
  const e=REGION.links.find(x=>x.id===id);if(!this.active||!e)return false;
  this.playing=false;this.clock=null;this.renderPlayback();this.selectedNode=null;this.focusButton.hidden=true;this.$('regionalNode').textContent=REGION.nodes[e.a].name+(e.type==='bus'?' ↔ ':' → ')+REGION.nodes[e.b].name+' · '+e.label;
  this.$('regionalNodeSource').href=e.source;this.$('regionalNodeSource').hidden=false;this.connections.replaceChildren();
  if(this.view.cityActive)this.view.city.close();
  const C=this.C,points=[e.a,e.b].map(id=>C.Cartesian3.fromDegrees(...REGION.nodes[id].xy,0));
  const sphere=C.BoundingSphere.fromPoints(points);sphere.radius=Math.max(sphere.radius,3000);
  this.view.scene.camera.flyToBoundingSphere(sphere,{offset:new C.HeadingPitchRange(0,-Math.PI/2,sphere.radius*3.1),duration:matchMedia('(prefers-reduced-motion: reduce)').matches?0:1.2});
  return true;
 }
 cancelFrame(){if(this.frameTimer!==null){clearTimeout(this.frameTimer);this.frameTimer=null;}}
 queueFrame(){
  this.cancelFrame();
  if(!this.active||!this.playing||document.hidden||this.view.cityActive||this.view.root.hidden||this.view.scene.camera.positionCartographic.height>=500000){this.clock=null;return;}
  // Limit extra requestRender calls from regional playback to 15 Hz. No GPU work while paused.
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(reduced&&REGION.stories[this.story].steps.length===1)return;
  this.frameTimer=setTimeout(()=>{this.frameTimer=null;if(this.active&&this.playing)this.view.schedule();},reduced?250:67);
 }
 renderPlayback(){
  this.$('regionalPlay').textContent=this.playing?'Pause':'Play';this.$('regionalPlay').setAttribute('aria-pressed',String(this.playing));
  for(const p of this.motion)p.point.show=this.playing&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(!this.playing)this.cancelFrame();
 }
 renderAllocation(step){
  const root=this.allocation;root.hidden=!step.allocation;root.replaceChildren();if(!step.allocation)return;
  const node=(tag,t)=>{const e=document.createElement(tag);e.textContent=t;return e;};
  const heading=node('strong','40 hm³ authorized annual maximum');heading.style.cssText='display:block;color:#e8d5b3;font-size:12px';root.append(heading);
  const bar=node('div','');bar.style.cssText='display:flex;height:12px;border-radius:5px;overflow:hidden;margin:10px 0';
  const labels=node('div','');labels.style.cssText='display:grid;grid-template-columns:1fr 1fr;gap:8px';
  for(const part of allocationSegments()){
   const seg=node('div','');seg.style.cssText='background:'+part.color+';width:'+part.share*100+'%';bar.append(seg);
   const item=node('div',''),value=node('strong',part.value+' hm³');value.style.cssText='display:block;color:'+part.color+';font-size:18px';const label=node('small',part.label);label.style.cssText='color:#c3d6d5;font-size:10px';item.append(value,label);labels.append(item);
  }
  root.append(bar,labels,node('small','Administrative allocation, 26 Apr 2023. Not measured delivery.'));

 }
 renderSeason(step){
  const root=this.season;root.hidden=!step.season;root.replaceChildren();if(!step.season)return;
  const node=(tag,t)=>{const el=document.createElement(tag);el.textContent=t;return el;};
  const metric=t=>{const el=node('strong',t);el.style.cssText='display:block;color:#e8d5b3;font-size:20px;margin:6px 0';root.append(el);return el;};
  const source=(url,label)=>{const a=node('a',label);a.href=url;a.target='_blank';a.rel='noopener noreferrer';a.style.cssText='display:block;margin-top:8px;font-size:11px';root.append(a);};
  if(step.season==='hotel'){
   const data=hotelSeason();metric(formatPopulation(data.total)+' hotel nights');root.append(node('small','Seven published months, not an annual total.'));const detail=node('small','Select a month to inspect mean occupied hotel places.');
   for(const row of data.rows){const b=node('button','');b.type='button';b.disabled=row.nights===null;b.style.cssText='display:grid;grid-template-columns:30px 1fr 55px;gap:6px;align-items:center;width:100%;margin-top:4px;padding:4px;font-size:10px;text-align:left';const name=node('span',new Intl.DateTimeFormat('en',{month:'short',timeZone:'UTC'}).format(new Date(Date.UTC(2025,row.month-1,1))));const track=node('div','');track.style.cssText='height:7px;background:#203c43;border-radius:3px;overflow:hidden';if(row.nights!==null){const fill=node('div','');fill.style.cssText='height:100%;background:#7de0ce;width:'+100*row.nights/data.max+'%';track.append(fill);}b.append(name,track,node('span',row.nights===null?'N/A':formatPopulation(row.nights)));b.onclick=()=>{detail.textContent=name.textContent+': '+formatPopulation(Math.round(row.meanOccupiedPlaces))+' mean occupied hotel places per night (nights ÷ days).';};root.append(b);}
   root.append(detail);source(HOTEL_SOURCE.primary,'INE source catalogue');source(HOTEL_SOURCE.url,'Secondary transcription · monthly observations');return;
  }
  if(step.season==='water'){
   metric('≈47,000 m³/day');root.append(node('small','12 Aug 2024 · supplied water, municipal report.'));
   metric('>460,000 water-equivalent people');root.append(node('small','Reported estimate uses 100 L/person/day. Rounded volume implies approximately '+formatPopulation(waterEquivalent(WATER_PEAK.waterM3,100))+' equivalents. Not actual head count.'));source(WATER_PEAK.source,'Municipal report · 3 Oct 2024');return;
  }
  const output=metric('');const assumptions=node('small','Hypothetical demand, not actual water use.');root.append(assumptions);
  const control=(name,min,max,step,value)=>{const label=node('label','');label.style.cssText='display:block;margin-top:10px;font-size:11px';const caption=node('span','');const input=node('input','');input.type='range';input.min=min;input.max=max;input.step=step;input.value=value;input.style.width='100%';label.append(caption,input);root.append(label);return {input,caption,name};};
  const people=control('Demand-equivalent people',50000,500000,10000,300000),rate=control('Litres/person/day',50,250,10,100);
  const update=()=>{const p=Number(people.input.value),l=Number(rate.input.value),d=scenarioWaterDemand(p,l);people.caption.textContent=people.name+': '+formatPopulation(p);rate.caption.textContent=rate.name+': '+l;output.textContent=formatPopulation(d)+' m³/day';assumptions.textContent='Hypothetical volume: '+(d/WATER_PEAK.waterM3*100).toFixed(1)+'% of the rounded historical peak, not capacity utilisation.';};
  people.input.oninput=rate.input.oninput=update;update();source(WATER_PEAK.source,'Historical comparison reference');
 }
 renderBudget(step){
  const root=this.budget;root.hidden=!step.budget;root.replaceChildren();if(!step.budget)return;
  const node=(tag,t)=>{const el=document.createElement(tag);el.textContent=t;return el;};
  const add=t=>{const el=node('div',t);el.style.cssText='font-size:12px;margin:6px 0';root.append(el);return el;};
  add('Planning scenario · annual volumes, not current deliveries');
  const select=node('select','');for(const [v,label] of [[80,'80 hm³/year · reference design'],[120,'120 hm³/year · expansion plan']]){const opt=node('option',label);opt.value=v;select.append(opt);}root.append(select);
  const slider=(name,min,max,step,value)=>{const label=node('label','');label.style.cssText='display:block;margin-top:8px;font-size:11px';const caption=node('span','');const input=node('input','');input.type='range';input.min=min;input.max=max;input.step=step;input.value=value;input.style.width='100%';label.append(caption,input);root.append(label);return {input,caption,name};};
  const volume=slider('Annual production assumed',0,80,1,80),share=slider('Public supply share assumed',0,100,1,25),energy=slider('Electricity intensity assumed (kWh/m³)',2,6,.1,4);
  const flow=add(''),split=add(''),electric=add('');
  const bar=node('div','');bar.style.cssText='display:flex;height:12px;border-radius:4px;overflow:hidden';const publicBar=node('div',''),irrigationBar=node('div','');publicBar.style.background='#74cfe5';irrigationBar.style.background='#b3d38e';bar.append(publicBar,irrigationBar);root.append(bar);
  const fmt=v=>v.toLocaleString('en-GB',{maximumFractionDigits:1});
  const update=()=>{const cap=Number(select.value);volume.input.max=cap;const prod=Math.min(cap,Number(volume.input.value));volume.input.value=prod;const p=Number(share.input.value),e=Number(energy.input.value),b=annualWaterBudget({capacityHm3:cap,productionHm3:prod,publicHm3:prod*p/100,recovery:WATER_PLAN.referenceRecovery,energyKwhPerM3:e});volume.caption.textContent=volume.name+': '+prod+' hm³';share.caption.textContent=share.name+': '+p+'%';energy.caption.textContent=energy.name+': '+e.toFixed(1);flow.textContent=fmt(b.seawaterHm3)+' hm³ seawater = '+fmt(b.productionHm3)+' hm³ product + '+fmt(b.brineHm3)+' hm³ brine (45% design recovery)';split.textContent=fmt(b.publicHm3)+' hm³ public supply + '+fmt(b.irrigationHm3)+' hm³ irrigation (assumed split)';electric.textContent=fmt(b.energyGwh)+' GWh/year calculated electricity demand';publicBar.style.width=(prod?p:0)+'%';irrigationBar.style.width=(prod?100-p:0)+'%';};
  select.onchange=volume.input.oninput=share.input.oninput=energy.input.oninput=update;update();
  add('No evidence of actual municipal deliveries, environmental impact or crop yields. Intensity defaults to an illustrative 4 kWh/m³, not a measured plant value. Design recovery: BOE 2022.');
  for(const [url,label] of [[WATER_PLAN.environmentalSource,'BOE 2022 · environmental design'],[WATER_PLAN.capacitySource,'MITECO 2023 · capacity plan'],[WATER_PLAN.allocationSource,'CHS 2024 · authorization history']]){const a=node('a',label);a.href=url;a.target='_blank';a.rel='noopener noreferrer';a.style.cssText='display:block;margin-top:6px;font-size:11px';root.append(a);}
 }
 renderPopulation(step){
  const root=this.population;root.hidden=!step.population;root.replaceChildren();if(!step.population)return;
  const {total,rows}=populationSummary();
  const title=document.createElement('strong');title.textContent=formatPopulation(total)+' registered residents';title.style.cssText='display:block;color:#e8d5b3;font-size:18px';root.append(title);
  const sub=document.createElement('small');sub.textContent='Sum of five selected municipalities only · 1 Jan 2025';root.append(sub);
  for(const row of rows){const b=document.createElement('button');b.type='button';b.style.cssText='display:block;width:100%;margin-top:7px;text-align:left;padding:7px';const label=document.createElement('span');label.style.cssText='display:flex;justify-content:space-between;gap:6px;font-size:11px';const name=document.createElement('span');name.textContent=REGION.nodes[row.id].name;const value=document.createElement('strong');value.textContent=formatPopulation(row.value);label.append(name,value);const track=document.createElement('div');track.style.cssText='height:5px;margin-top:5px;background:#203c43;border-radius:3px;overflow:hidden';const fill=document.createElement('div');fill.style.cssText='height:100%;background:#7de0ce;width:'+100*row.relative+'%';track.append(fill);b.append(label,track);b.onclick=()=>this.inspect(row.id);root.append(b);}
  const a=document.createElement('a');a.href=POPULATION_SOURCE.table;a.target='_blank';a.rel='noopener noreferrer';a.textContent='INE table 2856 (primary reference)';a.style.cssText='display:block;margin-top:9px;font-size:11px';root.append(a);
  const note=document.createElement('small');note.textContent='Counts transcribed from INEstats; direct INE download not verified. Not a complete regional total.';root.append(note);
 }
 build(step){
  const v=this.view,C=this.C;
  if(!this.layer)this.layer=v.scene.primitives.add(new C.PrimitiveCollection());
  this.layer.removeAll();this.motion=[];
  const points=this.layer.add(new C.PointPrimitiveCollection()),labels=this.layer.add(new C.LabelCollection({scene:v.scene})),lines=this.layer.add(new C.PolylineCollection());
  const ids=this.contextNodes(step),populationMax=step.population?populationSummary().max:0;
  for(const [id,n] of Object.entries(REGION.nodes)){
   if(!ids.has(id))continue;
   const linked=id===step.focus||REGION.links.some(e=>step.links.includes(e.id)&&(e.a===id||e.b===id));
   const color=id===step.focus?0xffd49a:!linked?0xa8bec5:n.kind==='nature'?0xe4a2d0:n.kind==='gateway'?0xf1c778:0x7de0ce;
   const position=C.Cartesian3.fromDegrees(...n.xy,450);
   const p=step.population?MUNICIPAL_POPULATION[id]:null,size=p?populationDiameter(p.value,populationMax):id===step.focus?15:linked?10:7;
   points.add({position,pixelSize:size,color:v.color(color),outlineColor:v.color(0x10232e),outlineWidth:3,id:{regional:id},disableDepthTestDistance:Infinity});
   labels.add({position,text:p?n.name+' · '+formatPopulation(p.value):n.name,font:'bold 13px sans-serif',fillColor:v.color(color),showBackground:true,backgroundColor:v.color(0x09212a,.88),backgroundPadding:new C.Cartesian2(7,4),pixelOffset:new C.Cartesian2(0,-Math.max(15,size/2+5)),verticalOrigin:C.VerticalOrigin.BOTTOM,disableDepthTestDistance:Infinity,id:{regional:id}});
  }
  for(const e of REGION.links.filter(e=>step.links.includes(e.id))){
   const a=C.Cartographic.fromDegrees(...REGION.nodes[e.a].xy),b=C.Cartographic.fromDegrees(...REGION.nodes[e.b].xy),g=new C.EllipsoidGeodesic(a,b),pos=[];
   for(let i=0;i<=40;i++){const f=i/40,p=g.interpolateUsingFraction(f);pos.push(C.Cartesian3.fromRadians(p.longitude,p.latitude,450+Math.min(2300,g.surfaceDistance*.085)*Math.sin(Math.PI*f)));}
   const color=e.type==='process'?0xe4a2d0:e.type==='river'?0x74cfe5:0x70e2ce;
   lines.add({id:{regionalLink:e.id},positions:pos,width:6,material:C.Material.fromType('Color',{color:v.color(0x10232e,.75)})});
   lines.add({id:{regionalLink:e.id},positions:pos,width:4,material:C.Material.fromType('PolylineGlow',{color:v.color(color,.95),glowPower:.27,taperPower:1})});
   const point=points.add({position:pos[0],pixelSize:9,color:v.color(color),outlineColor:v.color(0xffffff,.8),outlineWidth:1,show:this.playing&&!matchMedia('(prefers-reduced-motion: reduce)').matches});
   this.motion.push({point,pos,bidirectional:e.type==='bus'});
  }
  this.layer.show=!v.cityActive;
 }
 tick(){
  if(!this.active)return;
  if(this.layer)this.layer.show=!this.view.cityActive&&this.view.scene.camera.positionCartographic.height<500000;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const eligible=this.active&&this.playing&&!this.view.cityActive&&!document.hidden&&!this.view.root.hidden&&!!this.layer?.show;
  if(!eligible){this.clock=null;this.cancelFrame();return;}
  const now=performance.now();if(this.clock!==null)this.elapsed+=Math.min(250,now-this.clock);this.clock=now;
  if(this.elapsed>=8000&&REGION.stories[this.story].steps.length>1){this.move(1);return;}
  const animate=playbackAllowed({active:this.active,playing:this.playing,visible:!document.hidden&&!this.view.root.hidden,city:this.view.cityActive,regional:!!this.layer?.show,reduced});
  for(const [i,p] of this.motion.entries()){
   p.point.show=animate;if(!animate)continue;
   let f=(this.elapsed/2400+i*.19)%1;if(p.bidirectional)f=1-Math.abs(2*f-1);
   const x=f*(p.pos.length-1),k=Math.min(p.pos.length-2,Math.floor(x));p.point.position=this.C.Cartesian3.lerp(p.pos[k],p.pos[k+1],x-k,new this.C.Cartesian3());
  }
  this.queueFrame();
 }
}
