// Shared admission reader for pinned development and discovery archives.
// Catalog descriptions are untrusted metadata, never executable endpoint instructions.
const PINS=Object.freeze({
 development:{bytes:927668,sha256:'1a831a04807da74f9e1875fb9b6188635de0edb55ac7cfb6ed7288221e929127'},
 'source-inventory':{bytes:2193273,sha256:'30f7329d55a8dd3870b918a8869117767502dde3d03320e4576054f1eac22f6c'}
});
const DOT='8f27cd54c1abfc88f759e76dd22d65c414aea7ec';
const check=(v,m)=>{if(!v)throw Error(m);};
export const DEVELOPMENT=Object.freeze({
 electricityAccess:Object.freeze({code:'EG.ELC.ACCS.ZS',label:'Electricity access',unit:'% of population',max:100,color:0xffe6a3}),
 internet:Object.freeze({code:'IT.NET.USER.ZS',label:'Internet use',unit:'% of population',max:100,color:0x9caaff}),
 ppp:Object.freeze({code:'NY.GDP.PCAP.PP.KD',label:'GDP per capita, PPP',unit:'constant 2021 international $',max:null,color:0xe5ae75}),
 longevity:Object.freeze({code:'SP.DYN.LE00.IN',label:'Life expectancy at birth',unit:'years',max:125,color:0xf0a9c5}),
 urban:Object.freeze({code:'SP.URB.TOTL.IN.ZS',label:'Urban population share',unit:'% of population',max:100,color:0xb8d79b})
});
export async function readPinnedWorldArchive(name,fetcher=fetch){
 check(Object.hasOwn(PINS,name),'Unknown archive');const pin=PINS[name];
 const r=await fetcher(new URL('./samples/'+name+'.json',import.meta.url),{redirect:'error'});check(r.ok&&r.body,'Archive unavailable');
 const bytes=new Uint8Array(pin.bytes),reader=r.body.getReader();let offset=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;check(offset+value.length<=bytes.length,'Archive exceeds pin');bytes.set(value,offset);offset+=value.length;}}finally{await reader.cancel();reader.releaseLock();}
 check(offset===pin.bytes,'Archive length mismatch');
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');check(hash===pin.sha256,'Archive checksum mismatch');
 return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
}
export function decodeDevelopment(doc){
 const specs=Object.values(DEVELOPMENT),ids=specs.map(s=>s.code);
 check(doc?.schema==='civilization_os_development_v1'&&doc.first===1960&&doc.last===2025&&doc.release==='2026-11-11'&&doc.dot_commit===DOT&&doc.roster_sha256==='eef3fa77de0324a4640e1667847d494be703b175dae0e5f5155c59f7b7321ae9'&&JSON.stringify(doc.indicators)===JSON.stringify(ids),'Invalid development schema');
 for(const id of ids){const s=doc.sources?.[id];check(s?.code===id&&s.license_url==='https://creativecommons.org/licenses/by/4.0/'&&/^[a-f0-9]{64}$/.test(s.source_sha256)&&s.indicator_url==='https://data.worldbank.org/indicator/'+id&&typeof s.attribution==='string'&&typeof s.unit==='string','Invalid indicator provenance');}
 check(doc.sources['NY.GDP.PCAP.PP.KD'].base_year===2021,'Invalid PPP price base');
 const entries=new Map(),index=new Map(),aliases=new Set(),counts=ids.map(()=>0);let economies=0;
 check(Array.isArray(doc.series)&&doc.series.length===266,'Invalid development coverage');
 for(const s of doc.series){
  check(/^[A-Z]{3}$/.test(s.code)&&/^[A-Z0-9]{2}$/.test(s.code2)&&!entries.has(s.code)&&!aliases.has(s.code2)&&typeof s.name==='string'&&s.name.trim()&&['publisher_economy','publisher_aggregate'].includes(s.kind)&&Array.isArray(s.values)&&s.values.length===ids.length,'Invalid development series');
  entries.set(s.code,Object.freeze({name:s.name,kind:s.kind}));aliases.add(s.code2);economies+=Number(s.kind==='publisher_economy');
  for(const [j,values] of s.values.entries()){
   check(Array.isArray(values)&&values.length===66,'Invalid development years');
   for(const v of values){check(v===null||typeof v==='number'&&Number.isFinite(v)&&v>=0&&(specs[j].max===null||v<=specs[j].max),'Invalid development value');counts[j]+=Number(v!==null);}
  }
  index.set(s.code,s.values.map(v=>Object.freeze([...v])));
 }
 check(economies===217&&JSON.stringify(counts)===JSON.stringify([8122,6896,8705,17191,17490])&&JSON.stringify(counts)===JSON.stringify(doc.counts),'Invalid development count');
 return Object.freeze({entries,index,first:1960,last:2025,release:doc.release,sources:doc.sources,counts,observationCount:counts.reduce((a,b)=>a+b,0)});
}
export async function loadDevelopment(fetcher=fetch){return decodeDevelopment(await readPinnedWorldArchive('development',fetcher));}
export function developmentForTerritory(catalog,world,territory){
 const values={},code=territory.code,year=world.year;
 let reason=!catalog?'source_unavailable':world.topology.byCode.get(code)!==territory.id?'ambiguous_or_missing_identity':['FRA','NOR','XKX'].includes(code)?'research_hold':catalog.entries.get(code)?.kind!=='publisher_economy'?'not_matched_economy':year<catalog.first||year>catalog.last?'year_unavailable':null;
 for(const [i,[key,spec]] of Object.entries(DEVELOPMENT).entries()){
  const value=reason?null:catalog.index.get(code)?.[i]?.[year-catalog.first]??null;
  values[key]={value,year,unit:spec.unit,status:reason??(value===null?'explicit_source_null':'published_value_status_unspecified'),source:catalog?.sources[spec.code]??null};
 }
 return values;
}
export function attachDevelopment(world,catalog){
 for(const t of world.territories.values())t.development=developmentForTerritory(catalog,world,t);
 return world;
}
export function decodeInventory(doc){
 check(doc?.schema==='civilization_os_source_inventory_v1'&&doc.dot_commit===DOT&&doc.contract_count===100&&Array.isArray(doc.rows)&&doc.rows.length===2634,'Invalid inventory metadata');
 const ids=new Set(),origins={},rows=[];
 for(const r of doc.rows){
  check(typeof r.id==='string'&&!ids.has(r.id)&&typeof r.title==='string'&&typeof r.provider==='string'&&typeof r.family==='string'&&['foundation','dot','dot_contract'].includes(r.origin)&&r.state==='metadata_only'&&typeof r.verification==='string','Invalid inventory row');
  ids.add(r.id);origins[r.origin]=(origins[r.origin]??0)+1;rows.push(Object.freeze({...r}));
 }
 check(origins.foundation===474&&origins.dot===2147&&origins.dot_contract===13,'Invalid inventory counts');
 return Object.freeze({rows:Object.freeze(rows),origins:Object.freeze(origins),contractCount:doc.contract_count,commit:doc.dot_commit,scope:doc.scope});
}
export async function loadInventory(fetcher=fetch){return decodeInventory(await readPinnedWorldArchive('source-inventory',fetcher));}
export function searchInventory(inventory,query='',origin='all',limit=30){
 check(typeof query==='string'&&query.length<=200&&['all','foundation','dot','dot_contract'].includes(origin)&&Number.isInteger(limit)&&limit>=1&&limit<=100,'Invalid inventory query');
 const words=query.trim().toLowerCase().split(/\s+/).filter(Boolean);
 const matches=inventory.rows.filter(r=>(origin==='all'||r.origin===origin)&&words.every(w=>[r.title,r.provider,r.family,r.id].some(s=>s.toLowerCase().includes(w))));
 return {total:matches.length,rows:matches.slice(0,limit)};
}
