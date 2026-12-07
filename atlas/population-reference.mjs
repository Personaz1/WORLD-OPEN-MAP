// A separate pinned WDI-derived mirror; never claim it is Dot's direct API vintage.
const PIN={bytes:167454,sha256:'f6c1176b6f60eb7eed1a7e38c3afeca4b02c928e8b0055a769477d40d2df3a48',blob:'32f35b9041c6394e1a3630aa1c895ab98616b690',commit:'89691a9bf36a2fb049eecedd6414d6324413d4c9',roster:'979c4ee832e2c0503f8e6d2769e1f6700e44c511'};
const check=(condition,message)=>{if(!condition)throw Error(message);};
export function decodePopulationReference(doc){
  check(doc?.schema==='civilization_os_population_reference_v1'&&doc.indicator_id==='SP.POP.TOTL'&&doc.unit==='persons'&&doc.first===1960&&doc.last===2025,'Invalid reference metadata');
  check(doc.source_git_blob===PIN.blob&&doc.source_commit===PIN.commit&&doc.classification_git_blob===PIN.roster,'Unexpected source reference');
  check(Array.isArray(doc.series)&&doc.series.length===265&&doc.observation_count===17460&&JSON.stringify(doc.omitted_codes)==='["INX"]','Unexpected reference coverage');
  const entries=Object.create(null),index=new Map(),counts={publisher_economy:0,publisher_aggregate:0};let observations=0;
  for(const s of doc.series){
    check(typeof s.code==='string'&&/^[A-Z]{3}$/.test(s.code)&&!index.has(s.code)&&typeof s.name==='string'&&s.name.trim()&&Object.hasOwn(counts,s.kind)&&Array.isArray(s.values)&&s.values.length===66,'Invalid or duplicate reference series');
    counts[s.kind]++;entries[s.code]={publisher_code:s.code,publisher_country_label:s.name,kind:s.kind};const rows=new Map();
    for(let i=0;i<66;i++){
      const v=s.values[i],year=1960+i;check(v===null||(Number.isSafeInteger(v)&&v>=0),'Invalid reference value');if(v===null)continue;
      observations++;rows.set(year,{year,value:v,availability:'present',observation_kind:'midyear_de_facto_estimate',api_obs_status:null,source_status:'not_provided_by_mirror'});
    }
    check(rows.size>0,'Empty series');index.set(s.code,rows);
  }
  check(observations===17460&&counts.publisher_economy===217&&counts.publisher_aggregate===48&&entries.WLD?.kind==='publisher_aggregate'&&!index.has('INX'),'Reference count mismatch');
  return {first:doc.first,last:doc.last,entries,index,reference:true,provenance:{attribution:doc.attribution,indicator_glossary_url:doc.indicator_glossary_url,license_url:doc.license_url,binding_terms_url:doc.binding_terms_url,last_updated_as_reported:'not available for this mirror; pinned Git commit '+PIN.commit,retrieved_at_utc:doc.retrieved_date,source_url:doc.source_url,notes:doc.notes,packaging_license:doc.packaging_license},observationCount:observations};
}
export async function loadPopulationReference(fetcher=fetch){
  const response=await fetcher(new URL('./samples/population-reference.json',import.meta.url),{redirect:'error'});
  check(response.ok&&response.body,'Reference unavailable');const reader=response.body.getReader(),bytes=new Uint8Array(PIN.bytes);let offset=0;
  try{while(true){const {done,value}=await reader.read();if(done)break;check(offset+value.length<=bytes.length,'Reference size mismatch');bytes.set(value,offset);offset+=value.length;}}
  finally{await reader.cancel();reader.releaseLock();}
  check(offset===PIN.bytes,'Reference size mismatch');
  const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
  check(hash===PIN.sha256,'Reference checksum mismatch');
  return decodePopulationReference(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes)));
}
