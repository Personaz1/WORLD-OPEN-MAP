// Live natural observations are a separate layer and clock; never rewrite annual data.
export const EARTHQUAKE_LAYER=Object.freeze({
 id:'usgs-earthquakes',source:'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/2.5_day.geojson',
 intervalMs:300000,maxBytes:1000000,maxRecords:2000,staleMs:900000,
 meaning:'Recent detected earthquakes of reported magnitude 2.5 or greater; preliminary measurements may be revised. No disaster damage or forecast inferred.',
 license:'USGS source attribution; individual contributing network data may have separate terms.'
});
const finite=Number.isFinite;
export function decodeEarthquakes(doc,now=Date.now()){
 if(doc?.type!=='FeatureCollection'||!Array.isArray(doc.features)||doc.features.length>EARTHQUAKE_LAYER.maxRecords||!finite(doc.metadata?.generated)||doc.metadata.generated>now+300000||doc.metadata.count!==doc.features.length)throw Error('Invalid USGS feed');
 const seen=new Set(),records=[];
 for(const f of doc.features){
  const p=f.properties,g=f.geometry;
  if(p?.type!=='earthquake')continue;
  const xyz=g?.coordinates;
  if(typeof f.id!=='string'||!/^[a-zA-Z0-9_-]{1,100}$/.test(f.id)||seen.has(f.id)||g?.type!=='Point'||!Array.isArray(xyz)||xyz.length!==3||!xyz.every(finite)||Math.abs(xyz[0])>180||Math.abs(xyz[1])>90||!finite(p.mag)||p.mag<2.5||p.mag>12||!finite(p.time)||p.time>now+300000||!finite(p.updated)||p.updated<p.time||typeof p.place!=='string'||p.place.length>500)continue;
  seen.add(f.id);
  records.push(Object.freeze({id:'usgs:'+f.id,kind:'earthquake',lon:xyz[0],lat:xyz[1],depthKm:xyz[2],magnitude:p.mag,time:p.time,updated:p.updated,place:p.place,status:String(p.status??'unknown').slice(0,40),url:'https://earthquake.usgs.gov/earthquakes/eventpage/'+f.id}));
 }
 return Object.freeze({generated:doc.metadata.generated,received:now,sourceCount:doc.features.length,records:Object.freeze(records.sort((a,b)=>b.time-a.time)),source:EARTHQUAKE_LAYER.source});
}
export function eventFreshness(snapshot,now=Date.now()){
 if(!snapshot)return 'unavailable';return now-Math.min(snapshot.generated,snapshot.received)>EARTHQUAKE_LAYER.staleMs?'stale':'recent';
}
export async function fetchEarthquakes(fetcher=fetch,signal){
 const r=await fetcher(EARTHQUAKE_LAYER.source,{signal,credentials:'omit',redirect:'error',cache:'no-store',referrerPolicy:'no-referrer'});
 if(!r.ok||!r.body)throw Error('USGS feed unavailable');
 const bytes=new Uint8Array(EARTHQUAKE_LAYER.maxBytes),reader=r.body.getReader();let offset=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;if(offset+value.length>bytes.length)throw Error('USGS feed exceeds bound');bytes.set(value,offset);offset+=value.length;}}finally{await reader.cancel();reader.releaseLock();}
 return decodeEarthquakes(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes.subarray(0,offset))));
}
export function createLiveEarth(doc,{onChange,focus,fetcher=fetch}){
 const $=id=>doc.getElementById(id),node=(tag,t='')=>{const el=doc.createElement(tag);el.textContent=t;return el;};
 let snapshot=null,pending=false,controller=null,error=false,enabled=false,timer=null,revision=0,lastAttempt=0,selected=null;
 function render(){
  const status=$('liveEarthStatus'),results=$('liveEarthResults');results.replaceChildren();
  $('liveEarthRefresh').disabled=!enabled||pending||Date.now()-lastAttempt<EARTHQUAKE_LAYER.intervalMs;
  if(!enabled){status.textContent='Off · no external feed requests';return;}
  if(!snapshot){status.textContent=pending?'Checking USGS…':error?'Feed unavailable · no synthetic events':'No observations loaded';return;}
  status.textContent=snapshot.records.length+' events · USGS feed '+new Date(snapshot.generated).toISOString().slice(0,16).replace('T',' ')+' UTC · '+eventFreshness(snapshot)+(error?' · last refresh failed':'')+(pending?' · refreshing':'')+' · independent of world year.';
  for(const p of snapshot.records.slice(0,12)){
   const b=node('button','M '+p.magnitude.toFixed(1)+' · '+p.place);b.type='button';b.onclick=()=>inspect(p.id);results.append(b);
  }
  if(selected){const p=snapshot.records.find(p=>p.id===selected);if(p){
   const el=node('div');el.className='live-event-detail';el.append(node('strong','M '+p.magnitude.toFixed(1)+' · '+p.place),node('p',new Date(p.time).toISOString()+' · depth '+p.depthKm.toFixed(1)+' km · '+p.status));
   const a=node('a','USGS event details');a.href=p.url;a.target='_blank';a.rel='noopener noreferrer';el.append(a);results.prepend(el);
  }}
 }
 function inspect(id){const p=snapshot?.records.find(p=>p.id===id);if(!p)return;selected=id;focus([p.lon,p.lat]);$('liveEarth').open=true;render();}
 async function refresh(){
  if(!enabled||pending||doc.hidden||Date.now()-lastAttempt<EARTHQUAKE_LAYER.intervalMs)return;
  pending=true;lastAttempt=Date.now();error=false;controller=new AbortController();const current=controller;const timeout=setTimeout(()=>current.abort(),12000);render();
  try{const r=await fetchEarthquakes(fetcher,current.signal);if(enabled&&controller===current){snapshot=r;revision++;onChange();}}
  catch{if(enabled&&controller===current)error=true;}
  finally{clearTimeout(timeout);if(controller===current){pending=false;controller=null;render();}}
 }
 function change(){
  enabled=$('liveEarthEnabled').checked;clearInterval(timer);timer=null;
  if(!enabled){controller?.abort();controller=null;pending=false;snapshot=null;selected=null;revision++;render();onChange();return;}
  render();refresh();timer=setInterval(()=>{render();refresh();},60000);
 }
 $('liveEarthEnabled').addEventListener('change',change);
 $('liveEarthRefresh').addEventListener('click',refresh);
 doc.addEventListener('visibilitychange',()=>{if(enabled&&!doc.hidden){render();refresh();}});
 window.addEventListener('pagehide',()=>{clearInterval(timer);controller?.abort();},{once:true});
 return {get revision(){return revision;},get records(){return enabled?snapshot?.records??[]:[];},inspect};
}
