// Source-native commodity tables, no automatic geographic equivalence or unit conversion.
const PIN={bytes:401106,sha256:'a4f66c93c412336d7c637085be5f07afd31e1f107445f4071020bd1f274faf0a'};
const check=(v,m)=>{if(!v)throw Error(m);};
const NUMBER=/^(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d+)?$/;
export function parseMineralValue(raw){
 check(typeof raw==='string','Invalid source value');
 if(NUMBER.test(raw)){
  const value=Number(raw.replaceAll(',',''));
  if(Number.isFinite(value))return {status:'numeric',value};
 }
 // The pinned USGS FGDC metadata explicitly defines the em dash as zero.
 if(raw==='—')return {status:'source_zero',value:0};
 if(/^[<>]/.test(raw)&&NUMBER.test(raw.slice(1))){
  const n=Number(raw.slice(1).replaceAll(',',''));
  return {status:'bound',value:null,interval:raw[0]==='>'?{lower:n,upper:null,lowerInclusive:false,upperInclusive:false}:{lower:0,upper:n,lowerInclusive:true,upperInclusive:false}};
 }
 const pair=raw.split(' - ');
 if(pair.length===2&&pair.every(s=>NUMBER.test(s))){
  const [lower,upper]=pair.map(s=>Number(s.replaceAll(',','')));
  if(lower<=upper)return {status:'range',value:null,interval:{lower,upper,lowerInclusive:true,upperInclusive:true}};
 }
 const status=raw==='W'?'withheld':raw==='NA'?'not_available':raw==='XX'?'inconsistent_aggregate':raw==='s'?'source_symbol':'qualitative';
 return {status,value:null};
}
export function decodeMinerals(doc){
 check(doc?.schema==='civilization_os_usgs_mcs2026_world_v1'&&doc.source==='https://doi.org/10.5066/P1WKQ63T'&&doc.source_sha256==='582a0aa231aea53d8a97dc8d1cd3dfa5f885cf3760353e3d029d7f0ae4fbaaf5'&&doc.license==='CC0-1.0'&&Array.isArray(doc.groups)&&doc.groups.length===377&&Array.isArray(doc.other_notes),'Invalid mineral metadata');
 const groups=new Map(),records=new Set(),keys=new Set();let count=0;
 for(const [i,g] of doc.groups.entries()){
  check(g.id===i&&Array.isArray(g.key)&&g.key.length===6&&g.key.every(k=>typeof k==='string'&&k.trim())&&g.key[1].startsWith('World')&&['Production','Reserves','Capacity'].includes(g.key[3])&&Array.isArray(g.rows)&&!keys.has(JSON.stringify(g.key)),'Invalid mineral series');
  keys.add(JSON.stringify(g.key));const seen=new Set(),rows=[];
  for(const r of g.rows){
   check(Array.isArray(r)&&r.length===7&&typeof r[0]==='string'&&r[0].trim()&&[2023,2024,2025].includes(r[1])&&r.slice(2,5).every(v=>typeof v==='string')&&Number.isInteger(r[5])&&typeof doc.other_notes[r[5]]==='string'&&Number.isInteger(r[6])&&r[6]>=2&&r[6]<=8887&&!records.has(r[6])&&!seen.has(r[0]+':'+r[1]),'Invalid mineral record');
   records.add(r[6]);seen.add(r[0]+':'+r[1]);count++;
   const [country,year,raw,notes,critical,other,sourceRecord]=r;
   rows.push(Object.freeze({country,year,raw,...parseMineralValue(raw),...(raw==='s'&&/Less than ½ unit\./i.test(notes)?{interval:{lower:0,upper:0.5,lowerInclusive:true,upperInclusive:false}}:{}),notes,critical,otherNotes:doc.other_notes[other],sourceRecord,aggregate:['Other countries','World total'].includes(country),estimate:/\bEstimated\./i.test(notes)}));
  }
  const [chapter,section,commodity,statistic,detail,unit]=g.key;
  groups.set(i,Object.freeze({id:i,chapter,section,commodity,statistic,detail,unit,rows:Object.freeze(rows)}));
 }
 check(count===3303&&new Set([...groups.values()].map(g=>g.chapter)).size===83,'Mineral coverage mismatch');
 return Object.freeze({groups,count,source:doc.source,sourceItem:doc.source_item,sourceSha:doc.source_sha256,license:doc.license,attribution:doc.attribution});
}
export async function loadMinerals(fetcher=fetch){
 const r=await fetcher(new URL('./samples/usgs-minerals.json',import.meta.url),{redirect:'error'});check(r.ok&&r.body,'Mineral archive unavailable');
 const bytes=new Uint8Array(PIN.bytes),reader=r.body.getReader();let offset=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;check(offset+value.length<=bytes.length,'Mineral archive exceeds pin');bytes.set(value,offset);offset+=value.length;}}finally{await reader.cancel();reader.releaseLock();}
 check(offset===PIN.bytes,'Mineral size mismatch');
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');check(hash===PIN.sha256,'Mineral checksum mismatch');
 return decodeMinerals(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes)));
}
export function mineralSlice(catalog,id,year){
 check(Number.isInteger(id)&&catalog?.groups.has(id)&&Number.isInteger(year),'Invalid mineral query');
 const group=catalog.groups.get(id),rows=group.rows.filter(r=>r.year===year);
 const ranked=rows.filter(r=>!r.aggregate&&r.value!==null).sort((a,b)=>b.value-a.value||a.country.localeCompare(b.country));
 const other=rows.filter(r=>!r.aggregate&&r.value===null).sort((a,b)=>a.country.localeCompare(b.country));
 const roundedGroup=[...catalog.groups.values()].find(g=>g.chapter===group.chapter&&g.section===group.section&&g.commodity===group.commodity&&g.statistic===group.statistic&&g.unit===group.unit&&g.detail===group.detail+': rounded');
 const rounded=roundedGroup?{group:roundedGroup,rows:roundedGroup.rows.filter(r=>r.year===year&&r.aggregate)}:null;
 return {group,year,ranked,other,aggregates:rows.filter(r=>r.aggregate),rounded,count:rows.length};
}
