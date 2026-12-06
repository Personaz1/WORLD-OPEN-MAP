import {historyAt, historyExtent, energyJoin} from './temporal.mjs'; import {loadGlobal} from './demography.mjs'; import {countrySystem, scenario, eventFeed} from './systems.mjs'; import {normalizeLegacyBoundaries} from './globe-geo.mjs'; import {sampleFlow} from './flow-sample.mjs';
const $ = id => document.getElementById(id);
const canvas = $('canvas'), ctx = canvas.getContext('2d');
const kinds = {boundaries:'geojson', energy:'json', airports:'geojson', earthquakes:'geojson', history:'geojson'};
const limit = 32 * 1024 * 1024;
let data = null, manifest = null, scale = 1, pan = [0,0], hits = [], drag = null, generation = 0;
let demographics=null, selected=null, wdiGeneration=0, joined=null, globe=null, preview=false, flowDoc=null;
const status = s => $('status').textContent = s;
async function read(file, max, hash) {
  if (!file || file.size > max) throw Error('Missing or oversized artifact');
  const bytes = await file.arrayBuffer();
  if (hash) {
    const digest = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)), b=>b.toString(16).padStart(2,'0')).join('');
    if (digest !== hash) throw Error('Checksum mismatch');
  }
  return JSON.parse(new TextDecoder().decode(bytes));
}
async function load(files) {
  const paths = new Map(Array.from(files, f => [f.webkitRelativePath.split('/').slice(1).join('/'), f]));
  const m = await read(paths.get('manifest.json'), 1024*1024);
  if (m.format !== 'civilization-os-research-static-v1' || m.not_public_install !== true || !/^[a-f0-9]{22}$/.test(m.snapshot) || Object.keys(m.layers||{}).sort().join() !== Object.keys(kinds).sort().join()) throw Error('Unsupported research manifest');
  const out = {};
  for (const [key,ext] of Object.entries(kinds)) {
    const entry = m.layers[key], path = `snapshots/${m.snapshot}/${key}.${ext}`, file = paths.get(path);
    if (entry.path !== path || !/^[a-f0-9]{64}$/.test(entry.sha256) || file?.size !== entry.bytes) throw Error(`Invalid artifact: ${key}`);
    const parsed = await read(file,limit,entry.sha256);
    const records = ext==='geojson' ? parsed.features : parsed.records;
    if ((ext==='geojson' && parsed.type!=='FeatureCollection') || !Array.isArray(records) || records.length!==entry.records) throw Error(`Invalid records: ${key}`);
    out[key] = records;
  }
  const path = `snapshots/${m.snapshot}/crosswalk.json`;
  if (m.crosswalk?.path!==path || !/^[a-f0-9]{64}$/.test(m.crosswalk.sha256)) throw Error('Invalid crosswalk reference');
  out.crosswalk = await read(paths.get(path),limit,m.crosswalk.sha256);
  return [m,out];
}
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
function updateDossier(){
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
  const values=[['Territories',data?.boundaries.length],['Energy matches',joined&&!preview?joined.matched.size+'/'+joined.total:null],['Civil airports',preview?null:data?.airports.length],['Recorded quakes',preview?null:data?.earthquakes.length],['Historic places',preview?null:history?history.visible.length:data?.history.length]];
  for(const [name,value] of values){const card=textNode('div','','metric');card.append(textNode('small',name),textNode('strong',typeof value==='number'?fmt(value):value??'—'));$('planetMetrics').append(card);}
  if(data)for(const feature of eventFeed(data.earthquakes)){const p=feature.properties,li=textNode('li','');li.append(textNode('strong','M'+fmt(p.magnitude)),textNode('div',p.event_at_utc||'Event time unknown'));li.append(textNode('small','Source: USGS · recorded event'));$('feed').append(li);}
  updateDossier();
}
function updateFlow(){const mode=$('flowMode').value;if(!flowDoc){return null;}const flow=sampleFlow(flowDoc,mode);$('flowInfo').textContent=flow?'FR → ES · '+fmt(flow.gwh)+' GWh · '+(mode==='cbpf'?'physical net-positive component':'scheduled net-positive component')+' · 15 Jan 2025, 00:00–02:00 UTC · 8/8 intervals · rectangle integral · Energy-Charts.info / Fraunhofer ISE · CC BY 4.0'+($('cameraMode').value==='flat'?' · switch to 3D globe to see link.':''):'Pinned historical example available; choose a mode.';return flow;}
function draw() {
  const rect=canvas.getBoundingClientRect();canvas.width=Math.max(1,Math.round(rect.width));canvas.height=Math.max(1,Math.round(rect.height));hits=[];
  ctx.fillStyle='#132434';ctx.fillRect(0,0,canvas.width,canvas.height);
  const key=$('layer').value, overlays=new Set();
  if(key!=='boundaries'&&key!=='energy')overlays.add(key);
  for(const [id,k] of [['showAirports','airports'],['showQuakes','earthquakes'],['showHistory','history']])if($(id).checked)overlays.add(k);
  $('timeline').hidden=!data||!overlays.has('history');
  if(!data){joined=null;$('legend').textContent='Loading local reference geography, or select a research bundle.';updateWorld(null);globe?.setWorld([],new Map(),null,false,[]);return;}
  joined=energyJoin(data.boundaries,data.energy);
  const year=$('allYears').checked||$('year').disabled?null:Number($('year').value);
  const history=overlays.has('history')?historyAt(data.history,year,$('unknownDates').checked):null;
  $('yearValue').textContent=year===null?'All':String(year);
  updateWorld(history);
  const flow=updateFlow();
  let matched=joined.matched.size;
  const useGlobe=globe&&$('cameraMode').value==='globe';
  if(useGlobe){globe.setWorld(data.boundaries,joined.matched,selected,key==='energy',[...overlays].map(k=>({key:k,features:k==='history'?history.visible:data[k]})),flow);}
  else {
  matched=0;
  for(const f of data.boundaries){const p=f.properties, path=polygon(f), row=joined.matched.get(p.iso3);const v=row?.value;
    const valid=typeof v==='number'&&Number.isFinite(v)&&v>=0;if(valid)matched++;
    ctx.fillStyle=key==='energy'?(valid?`hsl(165 65% ${25+Math.min(50,Math.log10(1+v)*12)}%)`:'#42505c'):'#314e55';ctx.fill(path,'evenodd');ctx.strokeStyle=selected===p?'#efcb88':'#7b9294';ctx.lineWidth=selected===p?2:.5;ctx.stroke(path);hits.push({path,country:p,detail:{...p,...(key==='energy'?{energy:valid?row:'Unmatched / missing'}:{})}});
  }
  for(const overlay of overlays){
    const bins=new Map();for(const f of (overlay==='history'?history.visible:data[overlay])){const p=f.geometry?.coordinates;if(f.geometry?.type!=='Point'||!Array.isArray(p)||p.length<2||!p.slice(0,2).every(Number.isFinite))continue;const [x,y]=project(p);if(x<0||y<0||x>canvas.width||y>canvas.height)continue;const k=`${Math.floor(x/12)},${Math.floor(y/12)}`;const b=bins.get(k);if(b)b.count++;else bins.set(k,{x,y,count:1,detail:f.properties});}
    for(const b of bins.values()){const path=new Path2D();path.arc(b.x,b.y,Math.min(10,3+Math.log2(b.count)),0,Math.PI*2);ctx.fillStyle=({airports:'#79c8f1',earthquakes:'#ff9d71',history:'#e5cc81'})[overlay];ctx.fill(path);hits.push({path,detail:b.count===1?b.detail:{visible_grid_count:b.count,note:'Screen-space aggregation; zoom to inspect individual objects'}});}
  }
  }
  $('legend').textContent=key==='energy'?`Total generation, TWh (log color). Gray = missing. Exact overview matches: ${matched}/${joined.total}. Held rows: ${joined.held.length}. Footprints not certified equivalent.`:key==='boundaries'?'Natural Earth cartographic boundaries; not a sovereignty determination.':key==='history'?`Source-date filter: ${history.visible.length}/${history.total} places; ${history.unknown} unknown intervals. Present-day reference boundaries, not historical borders.`:'Points aggregated into 12-pixel screen cells. Zoom to inspect.';
  if(preview){$('legend').textContent='Local Natural Earth reference geography · other layers require a private world bundle.';$('source').textContent='Natural Earth 1:110m repository snapshot · public domain per DATA-LICENSES.md · not a current sovereignty statement. No live observations loaded.';return;}
  if(useGlobe&&overlays.size)$('legend').textContent='Globe points are visual overlays; use Flat map to inspect individual points. '+$('legend').textContent;
  const active=[...new Set(['boundaries',key,...overlays])];$('legend').textContent+=' · Overlays: '+([...overlays].join(', ')||'none');if(history&&key!=='history')$('legend').textContent+=' · '+history.visible.length+' historic places in source-date filter.';
  $('source').textContent=active.map(k=>{const e=manifest.layers[k];return `Research only · ${e.records} records · ${e.license||'License unknown'} · ${e.source_url||''} · checked ${e.last_validated_epoch?new Date(e.last_validated_epoch*1000).toISOString():'unknown'} · ${e.cache_status||'unknown cache status'}`;}).join(' | ');
}
$('folder').onchange=async e=>{const token=++generation;data=null;manifest=null;selected=null;preview=false;$('layer').disabled=true;for(const id of ['showAirports','showQuakes','showHistory']){$(id).checked=false;$(id).disabled=true;}draw();status('Verifying local files…');try{const [m,d]=await load(e.target.files);if(token!==generation)return;manifest=m;data=d;const extent=historyExtent(d.history);$('allYears').checked=true;$('unknownDates').checked=false;$('year').disabled=true;if(extent){$('year').min=extent[0];$('year').max=extent[1];$('year').value=extent[0];} $('allYears').disabled=!extent;$('layer').value='boundaries';for(const opt of $('layer').options)opt.disabled=false;$('layer').disabled=false;for(const id of ['showAirports','showQuakes','showHistory'])$(id).disabled=false;status(`Verified local research bundle: ${m.snapshot}`);draw();}catch(err){if(token===generation)status(`Rejected: ${err.message}`);}};
$('allYears').onchange=()=>{$('year').disabled=$('allYears').checked;draw();};$('year').oninput=draw;$('unknownDates').onchange=draw;
$('wdiFolder').onchange=async e=>{const token=++wdiGeneration;demographics=null;updateDossier();$('wdiStatus').textContent='Checking WDI export…';try{const d=await loadGlobal(e.target.files);if(token!==wdiGeneration)return;demographics=d;$('wdiStatus').textContent='WDI verified · '+d.index.size+' entries · '+d.provenance.last_updated_as_reported;updateDossier();}catch(err){if(token===wdiGeneration)$('wdiStatus').textContent='Rejected: '+err.message;}};
for(const id of ['showAirports','showQuakes','showHistory'])$(id).onchange=draw;
$('supply').oninput=updateDossier;$('population').oninput=updateDossier;
$('layer').onchange=()=>{$('detail').textContent='Click a map object to inspect it.';draw();};$('reset').onclick=()=>{scale=1;pan=[0,0];globe?.reset();draw();};
canvas.addEventListener('wheel',e=>{e.preventDefault();scale=Math.max(1,Math.min(40,scale*Math.exp(-e.deltaY*.001)));draw();},{passive:false});
canvas.onpointerdown=e=>{drag={x:e.clientX,y:e.clientY,moved:false};canvas.setPointerCapture(e.pointerId);};canvas.onpointermove=e=>{if(!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(dx||dy){drag.moved=true;pan[0]+=dx;pan[1]+=dy;drag.x=e.clientX;drag.y=e.clientY;draw();}};canvas.onpointercancel=()=>{drag=null;};canvas.onpointerup=e=>{if(drag&&!drag.moved){const r=canvas.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;const hit=hits.slice().reverse().find(h=>ctx.isPointInPath(h.path,x,y,'evenodd'));$('detail').textContent=hit?JSON.stringify(hit.detail,null,2):'No object selected.';if(hit?.country){selected=hit.country;$('supply').value=0;$('population').value=0;draw();}}drag=null;};
function setCamera(){
  const enabled=!!globe&&$('cameraMode').value==='globe';
  canvas.hidden=enabled;$('globeCanvas').hidden=!enabled;draw();if(enabled)globe.schedule();
}
$('cameraMode').onchange=setCamera;
async function initCamera(){
  try{
    const {GlobeView}=await import('./globe.mjs');
    globe=new GlobeView($('globeCanvas'),p=>{selected=p;$('detail').textContent=JSON.stringify(p,null,2);$('supply').value=0;$('population').value=0;draw();});
    $('cameraMode').value='globe';$('cameraStatus').textContent='Local WebGL · drag to rotate';setCamera();
  }catch(err){
    $('cameraMode').options[1].disabled=true;$('cameraMode').value='flat';$('cameraStatus').textContent='WebGL unavailable; flat map remains available.';setCamera();
  }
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
new ResizeObserver(draw).observe(canvas);draw();initCamera();loadLocalOverview();loadFlowSample();
