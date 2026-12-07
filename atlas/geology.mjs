// Geological occurrences are source-reference objects, not production or reserve observations.
import * as h3 from '../vendor/h3-js.mjs';
const PIN={bytes:636297,sha256:'235294b3e190d565e6ea8fce661e78d380f0a41960aeae67c1244396334fbfc7'};
const SOURCE='https://mrdata.usgs.gov/major-deposits/';
const check=(v,m)=>{if(!v)throw Error(m);};
const finite=v=>typeof v==='number'&&Number.isFinite(v);
export const GEOLOGY_MEANING=Object.freeze({
 id:'usgs:ofr20051294',stage:'reviewed_reference',domain:'Geology',entity:'geological occurrence / approximate reference point',
 question:'Where have mineral resources been documented, and what is their geological setting?',
 story:'Geological occurrence is a necessary but insufficient condition for extraction. Economic production additionally depends on ore grade, feasibility, capital, permits, water, energy, processing and demand.',
 dependsOn:Object.freeze(['terrain','mineral_production','mineral_reserves','energy','industry','water','transport']),
 limits:'This historical compilation is incomplete and does not establish active mines, reserve volumes, production capacity, or current operating status. No scenario coefficient is admitted.',
 scenario:'A future extraction scenario requires independently measured deposit quantities, recoverability, infrastructure, processing requirements and environmental constraints.'
});
// Reviewed narrow commodity concept links only. Element occurrence is not an output measure.
// No generic fuzzy joins, no conversion of ore to metal, no inferred processing.
export const COMMODITY_CONTEXT=Object.freeze({Cu:'Copper',Li:'Lithium',Au:'Gold',Ag:'Silver',Zn:'Zinc',Pb:'Lead',Ni:'Nickel',Co:'Cobalt',Sn:'Tin',W:'Tungsten',Mn:'Manganese',Mo:'Molybdenum'});
export function decodeGeology(d){
 check(d?.schema==='civilization_os_geology_v1'&&d.source_url===SOURCE&&d.report==='OFR 2005-1294'&&d.metadata_currentness_year===2009&&d.source_sha256==='76456294a5d96b90f49ce88371e0be3ee8ab03ff6afcaa3c2de53d962a369685'&&Array.isArray(d.records)&&d.records.length===3168&&typeof d.scope==='string'&&d.references&&Object.keys(d.references).length===961,'Invalid geology archive');
 const records=[],unlocated=[],seen=new Set(),codes=new Set(),source=Object.freeze({url:SOURCE,sha256:d.source_sha256,year:2009,scope:d.scope});
 let relations=0;
 for(const r of d.records){
  check(Array.isArray(r)&&r.length===14,'Invalid geology row');
  const [gid,name,country,state,xy,label,keys,type,detail,modelCode,modelName,metallic,citation,refs]=r;
  check(typeof gid==='string'&&/^\d+$/.test(gid)&&!seen.has(gid)&&typeof name==='string'&&name.trim()&&[country,state,label,type,detail,modelCode,modelName,metallic,citation].every(x=>typeof x==='string')&&Array.isArray(keys)&&keys.length&&keys.every(x=>typeof x==='string'&&x)&&new Set(keys).size===keys.length&&Array.isArray(refs)&&refs.every(id=>Object.hasOwn(d.references,id)&&typeof d.references[id]==='string'),'Invalid geology fields');
  check(xy===null||Array.isArray(xy)&&xy.length===2&&xy.every(finite)&&Math.abs(xy[0])<=180&&Math.abs(xy[1])<=90,'Invalid geology coordinates');
  seen.add(gid);keys.forEach(k=>codes.add(k));relations+=keys.length;
  const obj=Object.freeze({id:'usgs:deposit:'+gid,kind:'deposit',name,lon:xy?.[0]??null,lat:xy?.[1]??null,tier:2,source,
   attributes:Object.freeze({publisher_area:country,state,label,codes:Object.freeze([...keys]),class:type,detail,modelCode,modelName,metallic,citation,references:Object.freeze(refs.map(id=>d.references[id]))}),
   locationStatus:xy?'approximate_source_point':'source_coordinate_missing'});
  (xy?records:unlocated).push(obj);
 }
 check(records.length===3161&&unlocated.length===7&&codes.size===120&&relations===5001,'Geology count mismatch');
 return Object.freeze({records:Object.freeze(records),unlocated:Object.freeze(unlocated),codes:Object.freeze([...codes].sort()),scope:d.scope,source,relations});
}
export async function loadGeology(fetcher=fetch){
 const r=await fetcher(new URL('./samples/geology.json',import.meta.url),{redirect:'error'});check(r.ok&&r.body,'Geology unavailable');
 const bytes=new Uint8Array(PIN.bytes),reader=r.body.getReader();let offset=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;check(offset+value.length<=bytes.length,'Geology exceeds pin');bytes.set(value,offset);offset+=value.length;}}finally{await reader.cancel();reader.releaseLock();}
 check(offset===PIN.bytes,'Geology length mismatch');
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');check(hash===PIN.sha256,'Geology checksum mismatch');
 return decodeGeology(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes)));
}
export function geologicalContext(topology,deposit,nationalRecords=[]){
 const concepts=new Set(deposit.attributes.codes.filter(k=>Object.hasOwn(COMMODITY_CONTEXT,k)).map(k=>COMMODITY_CONTEXT[k]));
 const cell=deposit.cell?h3.cellToParent(deposit.cell,4):null;
 const local=cell?[...topology.objects.values()].filter(p=>p.cell&&h3.cellToParent(p.cell,4)===cell):[];
 return {cell,counts:cell?Object.fromEntries(['deposit','city','airport','port'].map(k=>[k,local.filter(p=>p.kind===k).length])):null,
  concepts:[...concepts],national:deposit.territory?nationalRecords.filter(r=>concepts.has(r.commodity)):[],
  scope:'Shared coarse H3 R4 reference cell only, not a logistics connection. National records are thematic context, never assigned to the deposit.'};
}
