// Strategy workspace is an optional presentation of the existing World Command.
import {loadStrategyPlaces,strategyResolution,screenLonLat,cameraBounds,cellAt,describeCell,drawGrid,drawPlaces} from './strategy-world.mjs';
import {loadStrategyTerrain,TERRAIN_LAYERS,terrainLegend,describeTerrainCell,createTerrainRaster,drawTerrainRaster} from './strategy-terrain.mjs';

export function createStrategyWorld(doc,{redraw,zoomTo}){
 const $=id=>doc.getElementById(id),toggle=$('strategyWorldToggle'),tab=doc.querySelector('[data-dossier-tab="tiles"]');
 const controls=$('strategyWorldControls'),status=$('strategyWorldStatus'),tilePanel=$('strategyTilePanel');
 const number=new Intl.NumberFormat('en',{maximumFractionDigits:2});
 let enabled=false,visible=false,catalog=null,loadState='idle',imagery=null,selection=null,lastTile=null,lastCatalog=null,lastPlace=null;
 let terrain=null,terrainState='idle',lastTerrain=null;const rasters=new Map();
 const node=(tag,text='')=>{const el=doc.createElement(tag);el.textContent=text;return el;};
 function kinds(){return [['city','strategyCities'],['airport','strategyAirports'],['port','strategyPorts']].filter(([,id])=>$(id).checked).map(([k])=>k);}
 function load(){
  if(loadState!=='idle')return;
  loadState='loading';
  loadStrategyPlaces().then(d=>{catalog=d;loadState='ready';lastTile=null;search();redraw();},()=>{loadState='failed';redraw();});
  terrainState='loading';loadStrategyTerrain().then(d=>{terrain=d;terrainState='ready';lastTile=null;redraw();},()=>{terrainState='failed';redraw();});
  const image=new Image();image.onload=()=>{imagery=image;redraw();};image.src='../vendor/earth.jpg';
 }
 function showTab(){if(enabled)tab.click();}
 function setSelection(lon,lat,place=null){selection={lon,lat,place};lastTile=null;}
 function selectPlace(place){
  if(!enabled)return;
  $(place.kind==='city'?'strategyCities':place.kind==='airport'?'strategyAirports':'strategyPorts').checked=true;
  setSelection(place.lon,place.lat,place.id);showTab();zoomTo([place.lon,place.lat],Math.max(28,place.tier===2?65:28));
 }
 function search(){
  const target=$('strategySearchResults');target.replaceChildren();
  const q=$('strategySearch').value.trim().toLocaleLowerCase();
  if(!q||!catalog)return;
  const matches=catalog.records.filter(p=>p.name.toLocaleLowerCase().includes(q)).sort((a,b)=>Number(b.name.toLocaleLowerCase()===q)-Number(a.name.toLocaleLowerCase()===q)||a.tier-b.tier||a.name.localeCompare(b.name));
  target.append(node('small',matches.length+' matches · first 12'));
  for(const p of matches.slice(0,12)){
   const button=node('button',p.name+' · '+p.kind+(p.attributes.publisher_area?' · '+p.attributes.publisher_area:''));
   button.type='button';button.addEventListener('click',()=>selectPlace(p));target.append(button);
  }
 }
 function toggleMode(){
  enabled=!enabled;toggle.setAttribute('aria-pressed',String(enabled));toggle.textContent=enabled?'Exit strategy':'Strategy';
  controls.hidden=!enabled;tab.disabled=!enabled;
  if(enabled){
   load();
   if($('cameraMode').value!=='flat'){$('cameraMode').value='flat';$('cameraMode').dispatchEvent(new Event('change'));}
   showTab();
  }else{
   selection=null;lastTile=null;visible=false;
   if(!tilePanel.hidden)doc.querySelector('[data-dossier-tab="overview"]').click();
  }
  redraw();
 }
 toggle.addEventListener('click',toggleMode);
 for(const id of ['strategyGrid','strategyCities','strategyAirports','strategyPorts'])$(id).addEventListener('change',redraw);
 $('strategyTerrain').addEventListener('change',()=>{if(Object.hasOwn(TERRAIN_LAYERS,$('strategyTerrain').value)&&$('layer').value!=='boundaries'){$('layer').value='boundaries';$('layer').dispatchEvent(new Event('change'));}else redraw();});
 $('strategySearch').addEventListener('input',search);
 $('strategyZoomTile').addEventListener('click',()=>{if(selection)zoomTo([selection.lon,selection.lat],null);});
 function renderTile(res){
  if(!selection){
   $('strategyTileIdentity').textContent='Select a hexagonal cell or search for a place.';
   $('strategyTileFacts').replaceChildren();$('strategyTileTerrain').replaceChildren();$('strategyTileObjects').replaceChildren();$('strategyZoomTile').disabled=true;
   return;
  }
  const id=cellAt(selection.lon,selection.lat,res);
  if(lastTile===id&&lastCatalog===catalog&&lastPlace===selection.place&&lastTerrain===terrain)return;
  lastTile=id;lastCatalog=catalog;lastPlace=selection.place;lastTerrain=terrain;
  const d=describeCell(id,catalog),facts=$('strategyTileFacts'),objects=$('strategyTileObjects');
  $('strategyTileIdentity').textContent=id+' · H3 resolution '+res;
  $('strategyZoomTile').disabled=res>=6;
  facts.replaceChildren();
  const entries=[['Cell area',number.format(d.area_km2)+' km²'],['Center',d.center.map(v=>number.format(v)).join(', ')+' (lon, lat)'],['Parent cell',d.parent??'—'],['Neighbors',String(d.neighbors.length)]];
  for(const [label,value] of entries){const row=node('div');row.className='readout';row.append(node('span',label),node('strong',value));facts.append(row);}
  const detail=node('details');detail.append(node('summary','Adjacent H3 cells'),node('p',d.neighbors.join(' · ')));facts.append(detail);
  renderTerrainTile(id);
  objects.replaceChildren();
  objects.append(node('p',d.counts?'Reference places: '+d.counts.city+' settlements · '+d.counts.airport+' airports · '+d.counts.port+' ports':'Reference place catalog unavailable.'));
  const places=[...d.records].sort((a,b)=>Number(b.id===selection.place)-Number(a.id===selection.place)||a.tier-b.tier||a.name.localeCompare(b.name));
  for(const p of places.slice(0,60)){
   const card=node('details');card.className='strategy-place-card';card.open=p.id===selection.place;
   card.append(node('summary',p.name+' · '+p.kind),node('p','Natural Earth · '+p.id),node('p','Coordinates: '+p.lon+', '+p.lat),node('p','Source class: '+p.attributes.class));
   if(p.attributes.publisher_area)card.append(node('p','Publisher area: '+p.attributes.publisher_area));
   if(p.attributes.iata)card.append(node('p','IATA: '+p.attributes.iata));
   const link=node('a','Pinned source dataset');link.href=p.source.url;link.target='_blank';link.rel='noopener noreferrer';
   card.append(link,node('p','SHA-256: '+p.source.sha256));
   const focus=node('button','Focus place');focus.type='button';focus.addEventListener('click',()=>selectPlace(p));card.append(focus);objects.append(card);
  }
  if(places.length>60)objects.append(node('small','First 60 of '+places.length+' reference places. Zoom or search for others.'));
 }
 function renderTerrainTile(id){
  const target=$('strategyTileTerrain');target.replaceChildren();
  target.append(node('small','Source context at the H3 center; not an average or land-use share of the hexagon.'));
  if(!terrain){target.append(node('p',terrainState==='failed'?'Physical archive rejected.':'Verifying physical archive…'));return;}
  for(const [key,sample] of Object.entries(describeTerrainCell(terrain,id))){
   const row=node('div');row.className='terrain-source';
   row.append(node('small',TERRAIN_LAYERS[key].label),node('p',sample.label),node('p','Source '+sample.step+'° · '+sample.coordinate.join(', ')+' (lon, lat)'));
   if(!sample.center_inside_selected_hex)row.append(node('p','Source node / pixel center is outside this hexagon; context only.'));
   const detail=node('details');detail.append(node('summary','Source and scope'),node('p',sample.attribution),node('p',sample.scope),node('p','Method: '+sample.method),node('p','SHA-256: '+sample.source_sha256));
   const link=node('a','Pinned source data');link.href=sample.source_url;link.target='_blank';link.rel='noopener noreferrer';detail.append(link);row.append(detail);target.append(row);
  }
 }
 let lastLegend=null;
 function syncTerrainLegend(){
  const key=$('strategyTerrain').value,active=Object.hasOwn(TERRAIN_LAYERS,key),paused=active&&$('layer').value!=='boundaries';
  const signature=key+':'+terrainState+':'+paused;
  if(signature===lastLegend)return;lastLegend=signature;
  const target=$('strategyTerrainLegend'),caption=$('strategyTerrainStatus');target.replaceChildren();
  if(!active){caption.textContent=key==='reference'?'Reference image only; no measured land-cover inference.':'Physical background off.';return;}
  caption.textContent=paused?'Physical raster paused while a national thematic map is selected.':terrainState==='ready'?TERRAIN_LAYERS[key].label+' · source grid '+TERRAIN_LAYERS[key].step+'° · independent of world year.':terrainState==='failed'?'Physical archive rejected.':'Verifying physical archive…';
  if(paused||terrainState!=='ready')return;
  for(const item of terrainLegend(key)){const row=node('div'),swatch=node('span');row.className='terrain-key';swatch.className='terrain-swatch';swatch.style.backgroundColor=item.color;row.append(swatch,node('span',item.label));target.append(row);}
  target.append(node('small',key==='elevation'?'Negative elevations do not by themselves establish water coverage.':'Historical natural vegetation / cultivation reference (original 1983 publication), not modern land cover.'));
 }
 function prepare(camera,modeled,globe){
  visible=enabled&&!modeled&&!globe;
  if(!enabled)return;
  if(!visible){status.textContent=modeled?'Strategy observations paused in hypothetical scenario.':'Switch to flat map to explore H3 and infrastructure.';return;}
  const res=strategyResolution(camera.scale);
  $('mapModeTitle').textContent='STRATEGY / H3 R'+res+' / OBSERVED REFERENCE';
  $('map').classList.add('strategy-active');
  status.textContent='H3 R'+res+' · '+(loadState==='ready'?number.format(catalog.records.length)+' reference places admitted':loadState==='failed'?'Place catalog rejected':'Verifying place catalog')+'.';
  syncTerrainLegend();renderTile(res);
 }
 function background(ctx,camera,project){
  if(!visible)return false;
  const key=$('strategyTerrain').value;
  if(Object.hasOwn(TERRAIN_LAYERS,key)){
   if(!terrain||$('layer').value!=='boundaries')return false;
   if(!rasters.has(key))rasters.set(key,createTerrainRaster(doc,terrain,key));
   return drawTerrainRaster(ctx,rasters.get(key),camera,project)?'terrain':false;
  }
  if(key!=='reference'||!imagery)return false;
  const bounds=cameraBounds(camera);if(!bounds)return false;
  const {west,east,south,north}=bounds;
  const [x,y]=project([west,north]),[right,bottom]=project([east,south]);
  const sx=(west+180)/360*imagery.naturalWidth,sy=(90-north)/180*imagery.naturalHeight;
  const sw=(east-west)/360*imagery.naturalWidth,sh=(north-south)/180*imagery.naturalHeight;
  ctx.save();ctx.drawImage(imagery,sx,sy,sw,sh,x,y,right-x,bottom-y);ctx.fillStyle='rgba(8,19,28,.32)';ctx.fillRect(x,y,right-x,bottom-y);ctx.restore();
  return 'imagery';
 }
 function overlay(ctx,camera,project,flow){
  if(!visible)return [];
  const res=strategyResolution(camera.scale),id=selection?cellAt(selection.lon,selection.lat,res):null;
  let grid=null;
  if($('strategyGrid').checked)grid=drawGrid(ctx,camera,project,id);
  if(flow){
   const [x,y]=project(flow.start),[u,v]=project(flow.end);
   ctx.save();ctx.strokeStyle=flow.mode==='cbpf'?'#ffd18a':'#91e2ee';ctx.lineWidth=2;ctx.setLineDash([6,4]);
   ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke();ctx.setLineDash([]);
   const a=Math.atan2(v-y,u-x);ctx.beginPath();ctx.moveTo(u,v);ctx.lineTo(u-10*Math.cos(a-.45),v-10*Math.sin(a-.45));ctx.lineTo(u-10*Math.cos(a+.45),v-10*Math.sin(a+.45));ctx.closePath();ctx.fillStyle=ctx.strokeStyle;ctx.fill();ctx.restore();
  }
  const places=drawPlaces(ctx,catalog,{camera,project,kinds:kinds(),selected:selection?.place});
  status.textContent='H3 R'+res+(grid?' · '+grid.cells.length+' cells'+(grid.limited?' (display cap)':''):' · grid hidden')+' · '+(catalog?places.visible.length+' visible · '+places.hidden+' overlap-hidden · '+number.format(catalog.records.length)+' reference places':loadState==='failed'?'catalog rejected':'catalog loading')+'.';
  return places.hits;
 }
 function inspect(x,y,camera,hit){
  if(!visible)return false;
  const place=hit?.detail&&['city','airport','port'].includes(hit.detail.kind)&&typeof hit.detail.id==='string'&&catalog?.records.find(p=>p.id===hit.detail.id);
  const pos=place?[place.lon,place.lat]:screenLonLat(x,y,camera);
  if(!pos)return false;
  setSelection(...pos,place?place.id:null);showTab();renderTile(strategyResolution(camera.scale));return true;
 }
 return Object.freeze({enabled:()=>enabled,prepare,background,overlay,inspect});
}
