// Pinned nominal GDP archive. No real-growth or boundary equivalence claim.
const PIN={bytes:276899,sha256:'b38601789e73cef4599c99fbb03205b5e31787e101fa7903baf4d712bfb90d02',blob:'ea9ff4d7517137357471e74d23d2ceae4548fb86',commit:'2b7f909267ab6567601808f316a38e915e01c47b',roster:'979c4ee832e2c0503f8e6d2769e1f6700e44c511'};
const check=(v,m)=>{if(!v)throw Error(m);};
const numeric=v=>typeof v==='number'&&Number.isFinite(v)&&v>=0;
export function decodeGdpReference(doc){
  check(doc?.schema==='civilization_os_gdp_reference_v1'&&doc.indicator_id==='NY.GDP.MKTP.CD'&&doc.unit==='current_USD'&&doc.first===1960&&doc.last===2025,'Invalid GDP metadata');
  check(doc.source_git_blob===PIN.blob&&doc.source_commit===PIN.commit&&doc.classification_git_blob===PIN.roster,'Unexpected GDP source');
  check(Array.isArray(doc.series)&&doc.series.length===262&&doc.observation_count===14811&&JSON.stringify(doc.omitted_codes)==='["GIB","INX","PRK","VGB"]','GDP coverage mismatch');
  const entries=Object.create(null),index=new Map(),counts={publisher_economy:0,publisher_aggregate:0};let observations=0;
  for(const s of doc.series){
    check(typeof s.code==='string'&&/^[A-Z]{3}$/.test(s.code)&&!index.has(s.code)&&typeof s.name==='string'&&s.name.trim()&&Object.hasOwn(counts,s.kind)&&Array.isArray(s.values)&&s.values.length===66,'Invalid GDP series');
    check(!doc.omitted_codes.includes(s.code),'Unexpected omitted code');
    counts[s.kind]++;entries[s.code]={kind:s.kind,name:s.name};const rows=new Map();
    for(let i=0;i<66;i++){const value=s.values[i],year=1960+i;check(value===null||numeric(value),'Invalid GDP value');if(value!==null){observations++;rows.set(year,{year,value,unit:'current_USD',indicator_id:'NY.GDP.MKTP.CD',source_status:'not_provided_by_mirror'});}}
    check(rows.size>0,'Empty GDP series');index.set(s.code,rows);
  }
  check(observations===14811&&counts.publisher_economy===214&&counts.publisher_aggregate===48&&entries.WLD?.kind==='publisher_aggregate','GDP counts invalid');
  return {first:1960,last:2025,entries,index,observationCount:observations,provenance:{attribution:doc.attribution,source_url:doc.source_url,license_url:doc.license_url,terms_url:doc.binding_terms_url,notes:doc.notes}};
}
export async function loadGdpReference(fetcher=fetch){
  const r=await fetcher(new URL('./samples/gdp-reference.json',import.meta.url),{redirect:'error'});
  check(r.ok&&r.body,'GDP archive unavailable');const reader=r.body.getReader(),bytes=new Uint8Array(PIN.bytes);let offset=0;
  try{while(true){const {done,value}=await reader.read();if(done)break;check(offset+value.length<=bytes.length,'GDP size mismatch');bytes.set(value,offset);offset+=value.length;}}finally{await reader.cancel();reader.releaseLock();}
  check(offset===PIN.bytes,'GDP size mismatch');const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
  check(hash===PIN.sha256,'GDP checksum mismatch');return decodeGdpReference(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes)));
}
export function gdpJoin(boundaries,data,year){
  const matched=new Map(),held=new Map(),total=boundaries.length;
  if(!data||!Number.isInteger(year)||year<data.first||year>data.last)return {matched,held,total};
  const counts=new Map();
  for(const f of boundaries){const c=f.properties?.iso3;if(typeof c==='string'&&/^[A-Z]{3}$/.test(c))counts.set(c,(counts.get(c)||0)+1);}
  for(const [code,count] of counts){
    const row=data.index.get(code)?.get(year);
    const reason=count!==1?'ambiguous_code':['FRA','NOR','XKX'].includes(code)?'research_hold':data.entries[code]?.kind!=='publisher_economy'?'not_matched_economy':!row?'missing_observation':row.year!==year||row.unit!=='current_USD'||row.indicator_id!=='NY.GDP.MKTP.CD'||!numeric(row.value)?'invalid_observation':null;
    if(reason)held.set(code,reason);else matched.set(code,row);
  }
  return {matched,held,total};
}
// Fixed scale, current USD, not real output or GDP density.
export function gdpColor(value){return numeric(value)?'hsl(32 72% '+(24+Math.min(48,Math.log10(1+value/1e7)*8))+'%)':'#53636a';}
