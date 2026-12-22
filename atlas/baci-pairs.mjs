// CEPII reconciled merchandise trade. Statistical areas are not map identities.
const PIN={bytes:757476,sha256:'b8c09f24278e47f71f8b402150cafaabb7c450023b1094260807e527c2cfeeed',csv:'33369651455b1843a6231dddc27c66e952c4ae63821596cb906c276807a225c4',codes:'c6892f28bea23d689b29b074d299cea7f5196c708b03026fbe419fa4ecb4e820'};
const check=(condition,message)=>{if(!condition)throw Error(message);};
export function decodeBaciPairs(doc){
  check(doc?.schema==='civilization_os_baci_pairs_v1'&&doc.year===2023&&doc.version==='202601'&&doc.hs==='HS22'&&doc.unit==='current_USD_FOB'&&doc.source_csv_sha256===PIN.csv&&doc.source_codes_sha256===PIN.codes,'Invalid BACI metadata');
  check(doc.product_rows===11641922&&doc.pair_count===30121&&doc.area_count===226&&JSON.stringify(doc.row_fields)===JSON.stringify(['exporter_code','importer_code','value_USD','product_rows']),'Invalid BACI coverage');
  check(doc.codes&&Object.keys(doc.codes).length===226&&Array.isArray(doc.rows)&&doc.rows.length===30121,'Invalid BACI tables');
  const codes=new Map();
  for(const [code,area] of Object.entries(doc.codes)){
    check(/^[0-9]{1,3}$/.test(code)&&typeof area?.name==='string'&&area.name.trim()&&(area.iso2===null||typeof area.iso2==='string')&&(area.iso3===null||typeof area.iso3==='string'),'Invalid statistical area');
    codes.set(code,{...area});
  }
  const index=new Map(),incident=new Map([...codes.keys()].map(c=>[c,[]]));
  let products=0;
  for(const row of doc.rows){
    check(Array.isArray(row)&&row.length===4,'Invalid BACI row');
    const [from,to,value,productRows]=row,key=from+':'+to;
    check(codes.has(from)&&codes.has(to)&&from!==to&&!index.has(key)&&Number.isSafeInteger(value)&&value>=0&&Number.isSafeInteger(productRows)&&productRows>0,'Invalid BACI edge');
    const r={from,to,year:2023,unit:'current_USD_FOB',value,productRows};
    index.set(key,r);incident.get(from).push(r);incident.get(to).push(r);products+=productRows;
  }
  check(products===11641922&&[...incident.values()].every(r=>r.length),'Invalid BACI product count');
  return {year:2023,codes,index,incident,pairCount:index.size,productRows:products,provenance:{attribution:doc.attribution,license:doc.license,license_url:doc.license_url,methodology_url:doc.methodology_url}};
}
export async function loadBaciPairs(fetcher=fetch){
  const r=await fetcher(new URL('./samples/baci-pairs-2023.json',import.meta.url),{redirect:'error'});
  check(r.ok&&r.body,'BACI archive unavailable');
  const reader=r.body.getReader(),bytes=new Uint8Array(PIN.bytes);let offset=0;
  try{while(true){const {done,value}=await reader.read();if(done)break;check(offset+value.length<=bytes.length,'BACI size mismatch');bytes.set(value,offset);offset+=value.length;}}finally{await reader.cancel();reader.releaseLock();}
  check(offset===PIN.bytes,'BACI size mismatch');
  const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
  check(digest===PIN.sha256,'BACI checksum mismatch');
  return decodeBaciPairs(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes)));
}
export function baciIncident(data,code,year){
  if(!data||year!==data.year||!data.codes.has(code))return null;
  const rows=data.incident.get(code),sort=(a,b)=>b.value-a.value||a.from.localeCompare(b.from)||a.to.localeCompare(b.to);
  const incoming=rows.filter(r=>r.to===code).sort(sort),outgoing=rows.filter(r=>r.from===code).sort(sort);
  return {code,year,incoming,outgoing,observedCount:rows.length};
}
