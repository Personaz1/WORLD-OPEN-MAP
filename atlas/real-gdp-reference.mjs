// Pinned direct WDI response; explicit provider nulls and original status retained.
const PIN={bytes:342069,sha256:'78366cae675e0bcc4aaaedb25d539f923904dae19ec1aa908876cdb891edd078',raw:'a6406661e5352298b183335bee9fa8cb71405d78e3aac748845ad1879265e9c2',roster:'979c4ee832e2c0503f8e6d2769e1f6700e44c511'};
const check=(condition,message)=>{if(!condition)throw Error(message);};
const numeric=v=>typeof v==='number'&&Number.isFinite(v)&&v>=0;
export function decodeRealGdpReference(doc){
  check(doc?.schema==='civilization_os_real_gdp_reference_v1'&&doc.indicator_id==='NY.GDP.MKTP.KD'&&doc.unit==='constant_2015_USD'&&doc.source_id==='2'&&doc.first===1960&&doc.last===2025&&doc.last_updated_as_reported==='2026-11-11','Invalid real GDP metadata');
  check(doc.source_sha256===PIN.raw&&doc.classification_git_blob===PIN.roster,'Unexpected real GDP source');
  check(Array.isArray(doc.series)&&doc.series.length===266&&doc.row_count===17556&&doc.observation_count===14561,'Real GDP coverage mismatch');
  const entries=Object.create(null),index=new Map(),aliases=new Set(),counts={publisher_economy:0,publisher_aggregate:0};
  let numericCount=0;
  for(const s of doc.series){
    check(typeof s.code==='string'&&/^[A-Z]{3}$/.test(s.code)&&!index.has(s.code)&&typeof s.code2==='string'&&/^[A-Z0-9]{2}$/.test(s.code2)&&!aliases.has(s.code2)&&typeof s.name==='string'&&s.name.trim()&&Object.hasOwn(counts,s.kind)&&Array.isArray(s.values)&&s.values.length===66&&Array.isArray(s.obs_status)&&s.obs_status.length===66,'Invalid real GDP series');
    counts[s.kind]++;aliases.add(s.code2);entries[s.code]={kind:s.kind,name:s.name,code2:s.code2};
    const rows=new Map();
    for(let i=0;i<66;i++){
      const value=s.values[i],year=1960+i,flag=s.obs_status[i];
      check((value===null||numeric(value))&&flag==='','Invalid value or status in pinned real GDP vintage');
      if(value!==null)numericCount++;
      rows.set(year,{year,value,unit:'constant_2015_USD',indicator_id:'NY.GDP.MKTP.KD',api_obs_status:flag,availability:value===null?'reported_null':'present'});
    }
    index.set(s.code,rows);
  }
  check(numericCount===14561&&counts.publisher_economy===217&&counts.publisher_aggregate===49&&entries.WLD?.kind==='publisher_aggregate','Invalid real GDP counts');
  return {first:1960,last:2025,entries,index,observationCount:numericCount,rowCount:17556,provenance:{attribution:doc.attribution,source_url:doc.source_url,license_url:doc.license_url,last_updated_as_reported:doc.last_updated_as_reported,notes:doc.notes}};
}
export async function loadRealGdpReference(fetcher=fetch){
  const response=await fetcher(new URL('./samples/real-gdp-reference.json',import.meta.url),{redirect:'error'});
  check(response.ok&&response.body,'Real GDP archive unavailable');
  const reader=response.body.getReader(),bytes=new Uint8Array(PIN.bytes);let offset=0;
  try{while(true){const {done,value}=await reader.read();if(done)break;check(offset+value.length<=bytes.length,'Real GDP size mismatch');bytes.set(value,offset);offset+=value.length;}}finally{await reader.cancel();reader.releaseLock();}
  check(offset===PIN.bytes,'Real GDP size mismatch');
  const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
  check(hash===PIN.sha256,'Real GDP checksum mismatch');
  return decodeRealGdpReference(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes)));
}
function eligible(row,year){return row?.year===year&&row.unit==='constant_2015_USD'&&row.indicator_id==='NY.GDP.MKTP.KD'&&row.api_obs_status===''&&row.availability==='present'&&numeric(row.value);}
export function realGdpGrowth(data,code,year){
  if(!Number.isInteger(year)||!data?.entries?.[code])return null;
  const rows=data.index.get(code),current=rows?.get(year),prior=rows?.get(year-1);
  if(!eligible(current,year)||!eligible(prior,year-1)||prior.value===0)return null;
  const pct=100*(current.value/prior.value-1);
  return Number.isFinite(pct)?pct:null;
}
export function realGdpJoin(boundaries,data,year){
  const matched=new Map(),held=new Map(),total=boundaries.length;
  if(!data||!Number.isInteger(year)||year<data.first||year>data.last)return {matched,held,total};
  const counts=new Map();
  for(const f of boundaries){const c=f.properties?.iso3;if(typeof c==='string'&&/^[A-Z]{3}$/.test(c))counts.set(c,(counts.get(c)||0)+1);}
  for(const [code,count] of counts){
    const row=data.index.get(code)?.get(year);
    const reason=count!==1?'ambiguous_code':['FRA','NOR','XKX'].includes(code)?'research_hold':data.entries[code]?.kind!=='publisher_economy'?'not_matched_economy':!row?'missing_observation':row.value===null?'reported_null':!eligible(row,year)?'invalid_observation':null;
    if(reason)held.set(code,reason);else matched.set(code,{...row,growthPercent:realGdpGrowth(data,code,year)});
  }
  return {matched,held,total};
}
export function realGdpColor(value){return numeric(value)?'hsl(146 62% '+(24+Math.min(48,Math.log10(1+value/1e7)*8))+'%)':'#53636a';}
