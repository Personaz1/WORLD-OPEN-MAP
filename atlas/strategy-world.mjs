// H3 is a spatial reference index, not a model that allocates national totals to cells.
import * as h3 from '../vendor/h3-js.mjs';
const PIN={bytes:1126989,sha256:'35d84fffafc160f6168bc3cdcb73f982f760e1c8404e1443701f33e2319649db'};
const scope='Static Natural Earth v5.1.2 reference; not historical presence or operational status.';
const KINDS=Object.freeze(['city','airport','port']);
const expect=(v,m)=>{if(!v)throw Error(m);};
const finite=v=>typeof v==='number'&&Number.isFinite(v);
const validXY=(x,y)=>finite(x)&&finite(y)&&x>=-180&&x<=180&&y>=-90&&y<=90;
const hash=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');

export function decodeStrategyPlaces(doc){
 expect(doc?.schema==='civilization_os_strategy_places_v1'&&doc.release==='Natural Earth v5.1.2'&&doc.temporal_scope==='undated_cartographic_reference_not_historical_or_operational','Invalid place catalog');
 expect(doc.attribution==='Natural Earth (public domain)'&&doc.license_url==='https://www.naturalearthdata.com/about/terms-of-use/','Invalid license metadata');
 expect(Array.isArray(doc.records)&&JSON.stringify(doc.fields)===JSON.stringify(['id','kind','name','lon','lat','lod_tier','attributes']),'Invalid records');
 const records=[],ids=new Set(),counts={city:0,airport:0,port:0};
 for(const row of doc.records){
  expect(Array.isArray(row)&&row.length===7,'Invalid place row');
  const [id,kind,name,lon,lat,tier,attributes]=row;
  expect(typeof id==='string'&&/^ne:\d+$/.test(id)&&!ids.has(id)&&KINDS.includes(kind)&&typeof name==='string'&&name.trim()&&validXY(lon,lat)&&Number.isInteger(tier)&&tier>=0&&tier<=2&&attributes&&typeof attributes==='object'&&!Array.isArray(attributes),'Invalid place');
  expect(kind!=='airport'||['major','mid','small'].includes(attributes.class),'Non-civilian airport excluded');
  expect(kind!=='city'||!['Scientific station','Historic place','Meteorological Station'].includes(attributes.class),'Non-settlement excluded');
  const source=doc.sources?.[doc.layer_sources?.[kind]];
  expect(typeof source?.url==='string'&&/^https:\/\/raw\.githubusercontent\.com\/nvkelso\/natural-earth-vector\/v5\.1\.2\/geojson\/ne_[a-z0-9_]+\.geojson$/.test(source.url)&&/^[a-f0-9]{64}$/.test(source.sha256),'Missing source provenance');
  ids.add(id);counts[kind]++;
  records.push(Object.freeze({id,kind,name,lon,lat,tier,attributes:Object.freeze({...attributes}),source:Object.freeze({...source})}));
 }
 expect(KINDS.every(k=>counts[k]===doc.counts?.[k]),'Place counts mismatch');
 return Object.freeze({records:Object.freeze(records),counts:Object.freeze(counts),scope,attribution:doc.attribution,license_url:doc.license_url});
}
export async function loadStrategyPlaces(fetcher=fetch){
 const r=await fetcher(new URL('./samples/strategy-places.json',import.meta.url),{redirect:'error'});
 expect(r.ok&&r.body,'Place archive unavailable');
 const bytes=new Uint8Array(PIN.bytes);const reader=r.body.getReader();let offset=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;expect(offset+value.length<=bytes.length,'Place archive exceeds pin');bytes.set(value,offset);offset+=value.length;}}finally{await reader.cancel();reader.releaseLock();}
 expect(offset===PIN.bytes&&await hash(bytes)===PIN.sha256,'Place archive checksum mismatch');
 return decodeStrategyPlaces(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes)));
}

export function strategyResolution(scale){
 expect(finite(scale)&&scale>=1&&scale<=120,'Invalid zoom');
 return scale<2?1:scale<5?2:scale<12?3:scale<28?4:scale<65?5:6;
}
export function cameraBounds({width,height,scale,pan}){
 const unit=Math.min(width/360,height/180)*scale;
 if(!(unit>0)||!Array.isArray(pan)||!pan.every(finite))return null;
 const west=Math.max(-180,(-width/2-pan[0])/unit),east=Math.min(180,(width/2-pan[0])/unit);
 const south=Math.max(-90,(-height/2+pan[1])/unit),north=Math.min(90,(height/2+pan[1])/unit);
 return west<east&&south<north?{west,east,south,north,unit}:null;
}
export function screenLonLat(x,y,camera){
 const unit=Math.min(camera.width/360,camera.height/180)*camera.scale;
 if(!(unit>0))return null;
 const lon=(x-camera.width/2-camera.pan[0])/unit,lat=(camera.height/2+camera.pan[1]-y)/unit;
 return validXY(lon,lat)?[lon,lat]:null;
}
const coarse=new Map();
export function visibleCells(camera){
 const res=strategyResolution(camera.scale),bounds=cameraBounds(camera);
 if(!bounds)return {res,cells:[],limited:false};
 if(res===1){
  if(!coarse.has(res))coarse.set(res,h3.getRes0Cells().flatMap(c=>h3.cellToChildren(c,res)).sort());
  return {res,cells:coarse.get(res),limited:false};
 }
 // Split longitude strips to avoid antimeridian ambiguity in polygon fill.
 const {west,east,south,north}=bounds,found=new Set();
 const pad=0.00001;
 for(let a=west;a<east;a+=60){
  const b=Math.min(east,a+60);
  const w=Math.max(-180+pad,a),e=Math.min(180-pad,b),s=Math.max(-90+pad,south),n=Math.min(90-pad,north);
  if(w>=e||s>=n)continue;
  for(const id of h3.polygonToCells([[s,w],[s,e],[n,e],[n,w]],res))found.add(id);
 }
 // Center inclusion omits cells touching the viewport. Include one neighbor ring.
 const centers=[...found];for(const id of centers)for(const peer of h3.gridDisk(id,1))found.add(peer);
 for(const lon of [west,(west+east)/2,east])for(const lat of [south,(south+north)/2,north])
  for(const id of h3.gridDisk(h3.latLngToCell(lat,lon,res),1))found.add(id);
 const cells=[...found].sort();
 return {res,cells:cells.slice(0,10000),limited:cells.length>10000};
}
export function cellAt(lon,lat,res){
 expect(validXY(lon,lat)&&Number.isInteger(res)&&res>=1&&res<=6,'Invalid tile selection');
 return h3.latLngToCell(lat,lon,res);
}
export function describeCell(id,catalog){
 expect(h3.isValidCell(id)&&h3.getResolution(id)>=1&&h3.getResolution(id)<=6,'Invalid H3 cell');
 const res=h3.getResolution(id),[lat,lon]=h3.cellToLatLng(id);
 const records=catalog?.records.filter(p=>cellAt(p.lon,p.lat,res)===id)??[];
 const counts=catalog?Object.fromEntries(KINDS.map(k=>[k,records.filter(p=>p.kind===k).length])):null;
 return {id,res,center:[lon,lat],area_km2:h3.cellArea(id,h3.UNITS.km2),parent:res>0?h3.cellToParent(id,res-1):null,
  neighbors:h3.gridDisk(id,1).filter(c=>c!==id).sort(),records,counts,scope:catalog?.scope??'Reference catalog unavailable'};
}

// Each edge is drawn independently and duplicated at the dateline. No artificial
// world-spanning segment, and no flat-map claim of equal projected area.
export function cellEdges(id){
 const boundary=h3.cellToBoundary(id,true);const result=[];
 for(let i=0;i<boundary.length-1;i++){
  const [lon,lat]=boundary[i],[next,y]=boundary[i+1];
  let end=next;while(end-lon>180)end-=360;while(end-lon< -180)end+=360;
  for(const shift of [-360,0,360]){
   const a=lon+shift,b=end+shift;
   if(Math.max(a,b)<-180||Math.min(a,b)>180)continue;
   // Clip in lon/lat before projection.
   let x1=a,x2=b,y1=lat,y2=y;
   if(x1< -180||x1>180){const lim=x1< -180?-180:180;y1=lat+(y-lat)*(lim-a)/(b-a);x1=lim;}
   if(x2< -180||x2>180){const lim=x2< -180?-180:180;y2=lat+(y-lat)*(lim-a)/(b-a);x2=lim;}
   result.push([[x1,y1],[x2,y2]]);
  }
 }
 return result;
}
export function drawGrid(ctx,camera,project,selection){
 const grid=visibleCells(camera);ctx.save();ctx.beginPath();
 for(const id of grid.cells)for(const [a,b] of cellEdges(id)){ctx.moveTo(...project(a));ctx.lineTo(...project(b));}
 ctx.lineWidth=.65;ctx.strokeStyle='rgba(166,212,210,.26)';ctx.stroke();
 if(selection){
  ctx.beginPath();for(const [a,b] of cellEdges(selection)){ctx.moveTo(...project(a));ctx.lineTo(...project(b));}
  ctx.lineWidth=2.5;ctx.strokeStyle='#ffe2a1';ctx.stroke();
 }
 ctx.restore();return grid;
}

// Decluttering is view-dependent, not a statement that hidden places do not exist.
export function placeLayout(catalog,{camera,project,kinds,selected=null}){
 if(!catalog)return {visible:[],hidden:0,eligible:0};
 const res=strategyResolution(camera.scale),tier=res===1?0:res<=3?1:2;
 const rows=catalog.records.filter(p=>kinds.includes(p.kind)&&p.tier<=tier);
 const occupied=new Set(),visible=[];let hidden=0,eligible=0;
 const sorted=[...rows].sort((a,b)=>Number(b.id===selected)-Number(a.id===selected)||a.tier-b.tier||Number(b.attributes.capital===true)-Number(a.attributes.capital===true)||a.id.localeCompare(b.id));
 for(const p of sorted){
  const [x,y]=project([p.lon,p.lat]);
  if(x<8||y<8||x>camera.width-8||y>camera.height-8)continue;
  eligible++;
  const key=Math.floor(x/28)+':'+Math.floor(y/22);
  if(occupied.has(key)){hidden++;continue;}occupied.add(key);
  visible.push({...p,x,y});
 }
 return {visible,hidden,eligible};
}
export function drawPlaces(ctx,catalog,options){
 const layout=placeLayout(catalog,options),hits=[];ctx.save();ctx.textBaseline='middle';
 for(const p of layout.visible){
  const {x,y}=p,path=new Path2D(),size=p.attributes.capital===true?5:3.5;
  if(p.kind==='city'){path.arc(x,y,size,0,Math.PI*2);ctx.fillStyle='#ffe5ad';}
  else if(p.kind==='airport'){path.moveTo(x,y-5);path.lineTo(x+5,y+4);path.lineTo(x-5,y+4);path.closePath();ctx.fillStyle='#8cccf7';}
  else{path.rect(x-4,y-4,8,8);ctx.fillStyle='#68dacd';}
  ctx.fill(path);ctx.lineWidth=1.5;ctx.strokeStyle='#152331';ctx.stroke(path);
  const hit=new Path2D();hit.arc(x,y,8,0,Math.PI*2);
  if(options.camera.scale>=5||p.attributes.capital===true&&options.camera.scale>=2){
   ctx.font='10px system-ui';ctx.lineWidth=3;ctx.strokeStyle='#142332';ctx.fillStyle='#eff4f1';ctx.strokeText(p.name,x+7,y-5);ctx.fillText(p.name,x+7,y-5);
  }
  hits.push({path:hit,detail:{...p,temporal_scope:scope,license_url:catalog.license_url}});
 }
 ctx.restore();return {...layout,hits};
}
