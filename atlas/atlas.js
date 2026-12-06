import {historyAt, historyExtent, energyJoin} from './temporal.mjs';
const $ = id => document.getElementById(id);
const canvas = $('canvas'), ctx = canvas.getContext('2d');
const kinds = {boundaries:'geojson', energy:'json', airports:'geojson', earthquakes:'geojson', history:'geojson'};
const limit = 32 * 1024 * 1024;
let data = null, manifest = null, scale = 1, pan = [0,0], hits = [], drag = null, generation = 0;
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
function draw() {
  const rect=canvas.getBoundingClientRect();canvas.width=Math.max(1,Math.round(rect.width));canvas.height=Math.max(1,Math.round(rect.height));hits=[];
  ctx.fillStyle='#132434';ctx.fillRect(0,0,canvas.width,canvas.height);
  $('timeline').hidden=!data||$('layer').value!=='history';
  if(!data){$('legend').textContent='';return;}
  const key=$('layer').value, joined=energyJoin(data.boundaries,data.energy);
  const year=$('allYears').checked||$('year').disabled?null:Number($('year').value);
  const history=key==='history'?historyAt(data.history,year,$('unknownDates').checked):null;
  $('yearValue').textContent=year===null?'All':String(year);
  let matched=0;
  for(const f of data.boundaries){const p=f.properties, path=polygon(f), row=joined.matched.get(p.iso3);const v=row?.value;
    const valid=typeof v==='number'&&Number.isFinite(v)&&v>=0;if(valid)matched++;
    ctx.fillStyle=key==='energy'?(valid?`hsl(165 65% ${25+Math.min(50,Math.log10(1+v)*12)}%)`:'#42505c'):'#314e55';ctx.fill(path,'evenodd');ctx.strokeStyle='#7b9294';ctx.lineWidth=.5;ctx.stroke(path);hits.push({path,detail:{...p,...(key==='energy'?{energy:valid?row:'Unmatched / missing'}:{})}});
  }
  if(!['boundaries','energy'].includes(key)){
    const bins=new Map();for(const f of (history?history.visible:data[key])){const p=f.geometry?.coordinates;if(f.geometry?.type!=='Point'||!Array.isArray(p)||p.length<2||!p.slice(0,2).every(Number.isFinite))continue;const [x,y]=project(p);if(x<0||y<0||x>canvas.width||y>canvas.height)continue;const k=`${Math.floor(x/12)},${Math.floor(y/12)}`;const b=bins.get(k);if(b)b.count++;else bins.set(k,{x,y,count:1,detail:f.properties});}
    for(const b of bins.values()){const path=new Path2D();path.arc(b.x,b.y,Math.min(10,3+Math.log2(b.count)),0,Math.PI*2);ctx.fillStyle=({airports:'#79c8f1',earthquakes:'#ff9d71',history:'#e5cc81'})[key];ctx.fill(path);hits.push({path,detail:b.count===1?b.detail:{visible_grid_count:b.count,note:'Screen-space aggregation; zoom to inspect individual objects'}});}
  }
  $('legend').textContent=key==='energy'?`Total generation, TWh (log color). Gray = missing. Exact overview matches: ${matched}/${joined.total}. Held rows: ${joined.held.length}. Footprints not certified equivalent.`:key==='boundaries'?'Natural Earth cartographic boundaries; not a sovereignty determination.':key==='history'?`Source-date filter: ${history.visible.length}/${history.total} places; ${history.unknown} unknown intervals. Present-day reference boundaries, not historical borders.`:'Points aggregated into 12-pixel screen cells. Zoom to inspect.';
  const e=manifest.layers[key];$('source').textContent=`Research only · ${e.records} records · ${e.license||'License unknown'} · ${e.source_url||''} · checked ${e.last_validated_epoch?new Date(e.last_validated_epoch*1000).toISOString():'unknown'} · ${e.cache_status||'unknown cache status'}`;
}
$('folder').onchange=async e=>{const token=++generation;data=null;manifest=null;$('layer').disabled=true;draw();status('Verifying local files…');try{const [m,d]=await load(e.target.files);if(token!==generation)return;manifest=m;data=d;const extent=historyExtent(d.history);$('allYears').checked=true;$('unknownDates').checked=false;$('year').disabled=true;if(extent){$('year').min=extent[0];$('year').max=extent[1];$('year').value=extent[0];} $('allYears').disabled=!extent;$('layer').disabled=false;status(`Verified local research bundle: ${m.snapshot}`);draw();}catch(err){if(token===generation)status(`Rejected: ${err.message}`);}};
$('allYears').onchange=()=>{$('year').disabled=$('allYears').checked;draw();};$('year').oninput=draw;$('unknownDates').onchange=draw;
$('layer').onchange=()=>{$('detail').textContent='Click a map object to inspect it.';draw();};$('reset').onclick=()=>{scale=1;pan=[0,0];draw();};
canvas.addEventListener('wheel',e=>{e.preventDefault();scale=Math.max(1,Math.min(40,scale*Math.exp(-e.deltaY*.001)));draw();},{passive:false});
canvas.onpointerdown=e=>{drag={x:e.clientX,y:e.clientY,moved:false};canvas.setPointerCapture(e.pointerId);};canvas.onpointermove=e=>{if(!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(dx||dy){drag.moved=true;pan[0]+=dx;pan[1]+=dy;drag.x=e.clientX;drag.y=e.clientY;draw();}};canvas.onpointercancel=()=>{drag=null;};canvas.onpointerup=e=>{if(drag&&!drag.moved){const r=canvas.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;const hit=hits.slice().reverse().find(h=>ctx.isPointInPath(h.path,x,y,'evenodd'));$('detail').textContent=hit?JSON.stringify(hit.detail,null,2):'No object selected.';}drag=null;};
new ResizeObserver(draw).observe(canvas);draw();
