// Economic resource estimates and existing Ember physical energy observations.
// A conditional publisher-code association; never allocate territory totals to hexes.
const PIN={bytes:1034668,sha256:'a40d596f5daa1a80cbaf66544bb7b63348441e00bc3436f8e1a53ee56c2d2cf8'};
const check=(v,m)=>{if(!v)throw Error(m);};
const numeric=v=>typeof v==='number'&&Number.isFinite(v)&&v>=0;
export const RENT_METRICS=Object.freeze({
 total:['NY.GDP.TOTL.RT.ZS','Total natural resource rents'],
 oil:['NY.GDP.PETR.RT.ZS','Oil rents'],
 gas:['NY.GDP.NGAS.RT.ZS','Natural gas rents'],
 coal:['NY.GDP.COAL.RT.ZS','Coal rents'],
 minerals:['NY.GDP.MINR.RT.ZS','Mineral rents'],
 forests:['NY.GDP.FRST.RT.ZS','Forest rents']
});
export const FUEL_METRICS=Object.freeze(['Coal','Gas','Other fossil','Nuclear','Hydro','Wind','Solar','Bioenergy','Other renewables']);
const descriptors=Object.freeze(Object.fromEntries([
 ...Object.entries(RENT_METRICS).map(([k,[indicator,label]])=>['rent-'+k,Object.freeze({kind:'rent',key:k,indicator,label,unit:'% of GDP',hue:35})]),
 ...FUEL_METRICS.map((k,i)=>['fuel-'+i,Object.freeze({kind:'fuel',key:k,label:k+' generation',unit:'TWh',hue:[25,45,10,285,195,170,50,100,155][i]})])
]));
export const RESOURCE_VIEWS=descriptors;
export function isResourceView(key){return Object.hasOwn(descriptors,key);}
export function decodeResourceRents(doc){
 const ids=Object.values(RENT_METRICS).map(x=>x[0]);
 check(doc?.schema==='civilization_os_resource_rents_v1'&&doc.first===1970&&doc.last===2025&&doc.last_numeric_year===2021&&doc.unit==='percent_GDP'&&doc.source_id==='2'&&doc.obs_status==='all_source_flags_blank'&&doc.last_updated_as_reported==='2026-11-11'&&doc.roster_sha256==='eef3fa77de0324a4640e1667847d494be703b175dae0e5f5155c59f7b7321ae9'&&JSON.stringify(doc.indicators)===JSON.stringify(ids),'Invalid resource metadata');
 check(Array.isArray(doc.series)&&doc.series.length===266&&ids.every(id=>/^[a-f0-9]{64}$/.test(doc.sources?.[id]?.sha256)&&doc.sources[id].api_url==='https://api.worldbank.org/v2/country/all/indicator/'+id+'?date=1970:2025&format=json&per_page=20000&source=2'),'Invalid resource provenance');
 const entries=new Map(),index=new Map(),aliases=new Set(),counts=Array(6).fill(0);let economies=0;
 for(const s of doc.series){
  check(typeof s.code==='string'&&/^[A-Z]{3}$/.test(s.code)&&!entries.has(s.code)&&typeof s.code2==='string'&&/^[A-Z0-9]{2}$/.test(s.code2)&&!aliases.has(s.code2)&&typeof s.name==='string'&&s.name.trim()&&['publisher_economy','publisher_aggregate'].includes(s.kind)&&Array.isArray(s.values)&&s.values.length===6,'Invalid resource series');
  entries.set(s.code,{name:s.name,kind:s.kind,code2:s.code2});aliases.add(s.code2);economies+=Number(s.kind==='publisher_economy');
  for(const [j,series] of s.values.entries()){
   check(Array.isArray(series)&&series.length===56,'Invalid resource year range');
   for(const [i,v] of series.entries()){check(v===null||numeric(v)&&i<=51,'Invalid resource value');counts[j]+=Number(v!==null);}
  }
  index.set(s.code,s.values.map(v=>Object.freeze([...v])));
 }
 check(economies===217&&JSON.stringify(counts)===JSON.stringify([11712,10818,10807,10713,11744,11744])&&JSON.stringify(doc.counts)===JSON.stringify(counts),'Resource count mismatch');
 return {first:1970,last:2025,lastNumericYear:2021,entries,index,observationCount:counts.reduce((a,b)=>a+b,0),
  provenance:{attribution:doc.attribution,license_url:doc.license_url,last_updated_as_reported:doc.last_updated_as_reported,sources:doc.sources}};
}
export async function loadResourceRents(fetcher=fetch){
 const r=await fetcher(new URL('./samples/resource-rents.json',import.meta.url),{redirect:'error'});check(r.ok&&r.body,'Resource archive unavailable');
 const bytes=new Uint8Array(PIN.bytes),reader=r.body.getReader();let offset=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;check(offset+value.length<=bytes.length,'Resource archive exceeds pin');bytes.set(value,offset);offset+=value.length;}}finally{await reader.cancel();reader.releaseLock();}
 check(offset===PIN.bytes,'Resource size mismatch');
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');check(hash===PIN.sha256,'Resource checksum mismatch');
 return decodeResourceRents(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes)));
}
export function resourceRows({boundaries,catalog,electricity,year,view}){
 check(isResourceView(view)&&Number.isInteger(year),'Invalid resource view');
 const spec=descriptors[view],rows=new Map(),held=new Map(),counts=new Map();
 for(const f of boundaries){const c=f.properties?.iso3;if(typeof c==='string'&&/^[A-Z]{3}$/.test(c))counts.set(c,(counts.get(c)||0)+1);}
 for(const [code,count] of counts){
  let reason=count!==1?'ambiguous_code':['FRA','NOR','XKX'].includes(code)?'research_hold':null,value=null;
  if(!reason&&spec.kind==='rent'){
   if(!catalog)reason='source_unavailable';
   else if(catalog.entries.get(code)?.kind!=='publisher_economy')reason='not_matched_economy';
   else if(year<catalog.first||year>catalog.lastNumericYear)reason='year_unavailable';
   else value=catalog.index.get(code)?.[Object.keys(RENT_METRICS).indexOf(spec.key)]?.[year-catalog.first]??null;
  }else if(!reason){
   const row=electricity?.matched.get(code);
   if(row?.year!==year)reason=electricity?.held.get(code)??'missing_observation';
   else value=row.mix?.[spec.key]??null;
  }
  if(!reason&&!numeric(value))reason=value===null?'missing_observation':'invalid_observation';
  if(reason)held.set(code,reason);
  else rows.set(code,{code,year,value,unit:spec.unit,kind:spec.kind==='rent'?'publisher_estimate':'publisher_reported',metric:spec.label,indicator:spec.indicator??spec.key,scope:'Conditional publisher-code association; no certified territorial equivalence.'});
 }
 return {rows,held,total:boundaries.length,spec,provenance:spec.kind==='rent'?catalog?.provenance??null:null};
}
export function resourceColor(value,view){
 if(!isResourceView(view)||!numeric(value))return '#53636a';
 if(value===0)return '#263a43';
 const s=descriptors[view],light=24+Math.min(49,Math.log10(1+value*(s.kind==='rent'?4:1))*13);
 return 'hsl('+s.hue+' 67% '+light+'%)';
}
