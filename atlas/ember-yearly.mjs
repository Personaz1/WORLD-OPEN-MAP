// Publisher electricity observations; no inferred grid topology or final-use balance.
const PIN={bytes:539071,sha256:'11e56708600cdc690c4110b74d655d0403ea344500b270ba78a594c200d4fc03',raw:'130295933e12e7918c64a998b71aef07e7c139d470b1c0f520a937a1767b3f81'};
export const METRICS=Object.freeze(['Total generation','Demand','Net imports','Coal','Gas','Other fossil','Nuclear','Hydro','Wind','Solar','Bioenergy','Other renewables']);
const check=(condition,message)=>{if(!condition)throw Error(message);};
const finite=v=>typeof v==='number'&&Number.isFinite(v);
export function decodeEmberYearly(doc){
  check(doc?.schema==='civilization_os_ember_yearly_v1'&&doc.first===1985&&doc.last===2025&&doc.unit==='TWh'&&doc.source_sha256===PIN.raw&&JSON.stringify(doc.metrics)===JSON.stringify(METRICS),'Invalid Ember metadata');
  check(doc.source_rows===104169&&doc.row_count===6307&&doc.observation_count===72701&&Array.isArray(doc.areas)&&doc.areas.length===224&&Array.isArray(doc.rows)&&doc.rows.length===6307,'Invalid Ember coverage');
  const entries=new Map(),index=new Map(),counts={'Country or economy':0,Region:0};
  for(const a of doc.areas){
    check(typeof a.name==='string'&&a.name.trim()&&Object.hasOwn(counts,a.kind)&&!entries.has(a.id),'Invalid Ember area');
    check(a.kind==='Region'?a.code===null&&a.id==='region:'+a.name:typeof a.code==='string'&&/^[A-Z]{3}$/.test(a.code)&&a.id==='economy:'+a.code,'Invalid Ember identity');
    entries.set(a.id,a);index.set(a.id,new Map());counts[a.kind]++;
  }
  let numeric=0;
  for(const r of doc.rows){
    check(Array.isArray(r)&&r.length===14,'Invalid Ember row');
    const [id,year,...values]=r,m=index.get(id);
    check(m&&Number.isInteger(year)&&year>=1985&&year<=2025&&!m.has(year),'Invalid Ember key');
    for(let i=0;i<values.length;i++){
      const v=values[i];
      check(v===null?i>=2:finite(v)&&(i===2||v>=0),'Invalid Ember value');
      if(v!==null)numeric++;
    }
    m.set(year,{year,unit:'TWh',value:values[0],demand:values[1],netImports:values[2],mix:Object.fromEntries(METRICS.slice(3).map((k,i)=>[k,values[i+3]]))});
  }
  check(numeric===72701&&counts['Country or economy']===209&&counts.Region===15&&index.has('region:World')&&[...index.values()].every(m=>m.size),'Invalid Ember counts');
  return {first:1985,last:2025,entries,index,observationCount:numeric,rowCount:6307,provenance:{attribution:doc.attribution,source_url:doc.source_url,license_url:doc.license_url,source_http_last_modified:doc.source_http_last_modified,notes:doc.notes}};
}
export async function loadEmberYearly(fetcher=fetch){
  const r=await fetcher(new URL('./samples/ember-yearly.json',import.meta.url),{redirect:'error'});
  check(r.ok&&r.body,'Ember archive unavailable');
  const reader=r.body.getReader(),bytes=new Uint8Array(PIN.bytes);let offset=0;
  try{while(true){const {done,value}=await reader.read();if(done)break;check(offset+value.length<=bytes.length,'Ember size mismatch');bytes.set(value,offset);offset+=value.length;}}finally{await reader.cancel();reader.releaseLock();}
  check(offset===PIN.bytes,'Ember size mismatch');
  const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
  check(hash===PIN.sha256,'Ember checksum mismatch');
  return decodeEmberYearly(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes)));
}
export function emberJoin(boundaries,data,year){
  const matched=new Map(),held=new Map(),total=boundaries.length;
  if(!data||!Number.isInteger(year)||year<data.first||year>data.last)return {matched,held,total};
  const counts=new Map();
  for(const f of boundaries){const c=f.properties?.iso3;if(typeof c==='string'&&/^[A-Z]{3}$/.test(c))counts.set(c,(counts.get(c)||0)+1);}
  for(const [code,count] of counts){
    const row=data.index.get('economy:'+code)?.get(year);
    const reason=count!==1?'ambiguous_code':['FRA','NOR','XKX'].includes(code)?'research_hold':!row?'missing_observation':row.year!==year||row.unit!=='TWh'||!finite(row.value)||row.value<0?'invalid_observation':null;
    if(reason)held.set(code,reason);else matched.set(code,row);
  }
  return {matched,held,total};
}
export function electricityColor(value){return finite(value)&&value>=0?'hsl(165 65% '+(24+Math.min(48,Math.log10(1+value)*10))+'%)':'#53636a';}
