// Cartographic water geometry; independent of annual statistics.
const PIN={bytes:9625184,sha256:'850ff2e17d41796e67fd69b4a56e8464b8db1df8609c15991427eae1b86c3a0c'};
const check=(v,m)=>{if(!v)throw Error(m);};
const finite=Number.isFinite;
export const WATER_MEANING=Object.freeze({
 question:'Where are surface-water features represented in the reference geography?',
 story:'Rivers and lakes connect landscapes, ecosystems, settlements and agriculture. Hydrological catchments and discharge are separate observations, not implied by lines on a map.',
 scope:'Natural Earth 1:10m reference geometry. Lake centerlines are cartographic aids, not river channels. Lake outlines are not current water levels. No flow direction, catchment membership, navigability or water availability inferred.',
 source:'https://www.naturalearthdata.com/downloads/10m-physical-vectors/',license:'Public domain'
});
export function decodeWaterReference(d){
 check(d?.schema==='civilization_os_water_reference_v1'&&d.version==='Natural Earth v5.1.2'&&d.scale==='1:10m'&&d.license==='Public domain'&&d.records?.length===2810,'Invalid water archive');
 const counts={river:0,lake:0},classes={},records=[],byId=new Map();
 for(const r of d.records){
  check(Array.isArray(r)&&r.length===9,'Invalid water record');
  const [id,kind,name,cls,rank,minZoom,sourceId,riverNum,parts]=r;
  check((kind==='river'||kind==='lake')&&id===kind+':'+counts[kind]&&!byId.has(id)&&(name===null||typeof name==='string')&&
   (kind==='river'?['River','Lake Centerline']:['Lake','Reservoir','Alkaline Lake']).includes(cls)&&finite(rank)&&finite(minZoom)&&Array.isArray(parts),'Invalid water fields');
  let west=180,east=-180,south=90,north=-90,vertices=0,longest=null;
  for(const part of parts){
   check(Array.isArray(part)&&part.length>=2,'Invalid water part');
   if(!longest||part.length>longest.length)longest=part;
   for(const p of part){check(Array.isArray(p)&&p.length===2&&p.every(finite)&&Math.abs(p[0])<=180&&Math.abs(p[1])<=90,'Invalid water coordinate');west=Math.min(west,p[0]);east=Math.max(east,p[0]);south=Math.min(south,p[1]);north=Math.max(north,p[1]);vertices++;}
  }
  const obj=Object.freeze({id,kind,name,cls,rank,minZoom,sourceId,riverNum,parts,vertices,bounds:{west,east,south,north},anchor:longest?longest[Math.floor(longest.length/2)]:null});
  counts[kind]++;classes[cls]=(classes[cls]??0)+1;records.push(obj);byId.set(id,obj);
 }
 check(counts.river===1455&&counts.lake===1355&&classes.River===1202&&classes['Lake Centerline']===253&&classes.Reservoir===230,'Water count mismatch');
 return Object.freeze({records,byId,counts,classes,scope:d.scope,version:d.version,sources:d.sources});
}
export async function loadWaterReference(fetcher=fetch){
 const r=await fetcher(new URL('./samples/water-reference.json',import.meta.url),{redirect:'error'});check(r.ok&&r.body,'Water archive unavailable');
 const bytes=new Uint8Array(PIN.bytes),reader=r.body.getReader();let offset=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;check(offset+value.length<=bytes.length,'Water archive exceeds pin');bytes.set(value,offset);offset+=value.length;}}finally{await reader.cancel();reader.releaseLock();}
 check(offset===PIN.bytes,'Water size mismatch');
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');check(hash===PIN.sha256,'Water checksum mismatch');
 return decodeWaterReference(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes)));
}
export function searchWater(catalog,q,limit=15){
 const term=q.trim().toLocaleLowerCase();if(!catalog||term.length<2)return [];
 return catalog.records.filter(p=>p.name?.toLocaleLowerCase().includes(term)).sort((a,b)=>a.minZoom-b.minZoom||a.id.localeCompare(b.id)).slice(0,limit);
}
function intersects(a,b){
 if(!b)return true;
 if(a.south>b.north||a.north<b.south)return false;
 return b.west<=b.east?a.west<=b.east&&a.east>=b.west:a.east>=b.west||a.west<=b.east;
}
export function visibleWater(catalog,{rivers=true,lakes=true,maxZoom=3,bounds=null,selected=null,vertexBudget=65000}={}){
 if(!catalog)return [];
 const enabled=p=>p.kind==='river'?rivers:lakes;
 const rows=catalog.records.filter(p=>p.vertices>0&&enabled(p)&&(p.id===selected||p.minZoom<=maxZoom&&intersects(p.bounds,bounds))).sort((a,b)=>Number(b.id===selected)-Number(a.id===selected)||a.minZoom-b.minZoom||a.id.localeCompare(b.id));
 const out=[];let total=0;
 for(const p of rows){if(total+p.vertices>vertexBudget)continue;out.push(p);total+=p.vertices;}
 return out;
}
export function createWaterPanel(doc,{onChange,focus}){
 const $=id=>doc.getElementById(id),node=(tag,t='')=>{const el=doc.createElement(tag);el.textContent=t;return el;};
 let catalog=null,selected=null,revision=0,loading=false,error=false;
 function render(){
  const status=$('waterStatus'),results=$('waterResults');results.replaceChildren();
  status.textContent=catalog?'2,810 reference features · 1,202 rivers · 253 lake centerlines · 1,355 lake outlines · 1 empty source geometry':loading?'Loading reference archive…':error?'Archive unavailable':'Reference archive not loaded';
  if(selected&&catalog?.byId.has(selected)){
   const p=catalog.byId.get(selected),el=node('div');el.className='live-event-detail';el.append(node('strong',p.name??'Unnamed water feature'),node('p',p.cls+' · '+catalog.version+' · 1:10m'+(p.anchor?'':' · source geometry empty')),node('p',WATER_MEANING.scope));
   const a=node('a','Natural Earth source');a.href=WATER_MEANING.source;a.target='_blank';a.rel='noopener noreferrer';el.append(a);results.append(el);
  }
  for(const p of searchWater(catalog,$('waterSearch').value)){
   const b=node('button',(p.name??'Unnamed')+' · '+p.cls);b.type='button';b.onclick=()=>inspect(p.id);results.append(b);
  }
 }
 async function load(){
  if(loading||catalog)return;loading=true;error=false;render();
  try{catalog=await loadWaterReference();revision++;onChange();}catch{error=true;}finally{loading=false;render();}
 }
 function inspect(id){const p=catalog?.byId.get(id);if(!p)return;selected=id;$('waterPanel').open=true;$(p.kind==='river'?'waterRivers':'waterLakes').checked=true;revision++;onChange();if(p.anchor)focus(p.anchor);render();}
 for(const id of ['waterRivers','waterLakes'])$(id).addEventListener('change',()=>{revision++;onChange();if($('waterRivers').checked||$('waterLakes').checked)load();});
 $('waterSearch').addEventListener('input',()=>{render();if($('waterSearch').value.trim().length>=2)load();});
 $('waterPanel').addEventListener('toggle',()=>{if($('waterPanel').open)load();});
 return {get revision(){return revision;},get scene(){return {catalog,rivers:$('waterRivers').checked,lakes:$('waterLakes').checked,selected};},inspect};
}
