// Directed annual statistical reports; the two perspectives are never added.
const PIN={bytes:272827,sha256:'fe731e23dd8b587da57423d7491927c4a08bcdd8844cb3fba3a2f9125124e50d'};
const CODES='AT BE BG CY CZ DE DK EE EL ES FI FR HR HU IE IT LT LU LV MT NL PL PT RO SE SI SK'.split(' ');
const SOURCES={nrg_ti_eh:'f08ad8ba77ff4208d89fef04f43c03942061750ee78517bf31b74a4efe1c9328',nrg_te_eh:'40d31ff6065b3c5323b0d3025c992162756cd954f0c28493ce114216e1bdb1c1'};
const check=(v,m)=>{if(!v)throw Error(m);};
const valid=v=>v===null||typeof v==='number'&&Number.isFinite(v)&&v>=0;
export function decodeElectricityPairs(doc){
  check(doc?.schema==='civilization_os_eurostat_electricity_pairs_v1'&&doc.first===2010&&doc.last===2024&&doc.unit==='GWh'&&doc.area_scope==='fixed_EU27_selection'&&doc.commodity==='E7000'&&doc.frequency==='A'&&doc.source_updated==='2026-10-22T23:00:00+0200','Invalid pair metadata');
  check(Object.entries(SOURCES).every(([k,v])=>doc.source_sha256?.[k]===v)&&JSON.stringify(doc.row_fields)===JSON.stringify(['from','to','year','exporter_report_gwh','importer_report_gwh']),'Invalid source pins');
  check(JSON.stringify(Object.keys(doc.codes||{}).sort())===JSON.stringify(CODES)&&Object.values(doc.codes).every(s=>typeof s==='string'&&s.trim()),'Invalid publisher codes');
  check(doc.row_count===10530&&doc.observation_count===21060&&Array.isArray(doc.rows)&&doc.rows.length===10530,'Invalid pair coverage');
  const index=new Map(),byYear=new Map();let numeric=0,active=0,disagree=0;
  for(const r of doc.rows){
    check(Array.isArray(r)&&r.length===5,'Invalid pair row');
    const [from,to,year,exporter,importer]=r;
    check(CODES.includes(from)&&CODES.includes(to)&&from!==to&&Number.isInteger(year)&&year>=2010&&year<=2024&&valid(exporter)&&valid(importer),'Invalid pair observation');
    const key=from+':'+to+':'+year;
    check(!index.has(key),'Duplicate pair observation');
    numeric+=Number(exporter!==null)+Number(importer!==null);
    const row={from,to,year,exporter,importer,unit:'GWh',difference:exporter===null||importer===null?null:exporter-importer,active:(exporter??0)>0||(importer??0)>0};
    active+=Number(row.active);disagree+=Number(row.difference!==null&&row.difference!==0);
    index.set(key,row);
    if(!byYear.has(year))byYear.set(year,[]);
    byYear.get(year).push(row);
  }
  check(numeric===21060&&active===1146&&disagree===969&&byYear.size===15&&[...byYear.values()].every(r=>r.length===702),'Invalid pair counts');
  return {first:2010,last:2024,codes:{...doc.codes},index,byYear,observationCount:numeric,rowCount:index.size,activeCount:active,disagreementCount:disagree,provenance:{attribution:doc.attribution,source_updated:doc.source_updated,reuse_url:doc.reuse_url,disclaimer:doc.disclaimer}};
}
export async function loadElectricityPairs(fetcher=fetch){
  const r=await fetcher(new URL('./samples/eurostat-electricity-pairs.json',import.meta.url),{redirect:'error'});
  check(r.ok&&r.body,'Pair archive unavailable');
  const reader=r.body.getReader(),bytes=new Uint8Array(PIN.bytes);let offset=0;
  try{while(true){const {done,value}=await reader.read();if(done)break;check(offset+value.length<=bytes.length,'Pair size mismatch');bytes.set(value,offset);offset+=value.length;}}finally{await reader.cancel();reader.releaseLock();}
  check(offset===PIN.bytes,'Pair size mismatch');
  const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
  check(hash===PIN.sha256,'Pair checksum mismatch');
  return decodeElectricityPairs(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes)));
}
export function incidentReports(data,code,year,{includeZero=false}={}){
  if(!data||!Object.hasOwn(data.codes,code)||!Number.isInteger(year)||!data.byYear.has(year))return null;
  const rows=data.byYear.get(year).filter(r=>r.from===code||r.to===code);
  const visible=rows.filter(r=>includeZero||r.active||r.exporter===null||r.importer===null);
  return {code,year,rows:visible,incoming:visible.filter(r=>r.to===code),outgoing:visible.filter(r=>r.from===code),eligible:rows.length,active:rows.filter(r=>r.active).length,disagreements:rows.filter(r=>r.difference!==null&&r.difference!==0).length};
}
