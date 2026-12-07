// National-accounts trade totals, not bilateral merchandise flows.
const PIN={bytes:465607,sha256:'eef3fa77de0324a4640e1667847d494be703b175dae0e5f5155c59f7b7321ae9'};
const raw={'NE.EXP.GNFS.CD':'df731383b87afb6e879d0ec4813cb05eaf856159310b4905ef5d6f4102095958','NE.IMP.GNFS.CD':'b7644f33df42a150b31f7ad5759670db76d84c1dff2e33d6beb4979fea1e9012'};
const check=(v,m)=>{if(!v)throw Error(m);};
const numeric=v=>typeof v==='number'&&Number.isFinite(v)&&v>=0;
export function tradeBalance(exports,imports){
  return numeric(exports)&&numeric(imports)?exports-imports:null;
}
export function decodeTrade(doc){
  check(doc?.schema==='civilization_os_wdi_trade_v1'&&doc.first===1960&&doc.last===2025&&doc.unit==='current_USD'&&doc.source_id==='2'&&doc.obs_status_encoding==='all_source_flags_blank'&&doc.last_updated_as_reported==='2026-11-11','Invalid trade metadata');
  check(JSON.stringify(doc.indicators)===JSON.stringify(Object.keys(raw))&&Object.entries(raw).every(([k,v])=>doc.source_sha256?.[k]===v)&&doc.classification_git_blob==='979c4ee832e2c0503f8e6d2769e1f6700e44c511','Invalid trade provenance');
  check(doc.row_count===35112&&doc.observation_count===22938&&Array.isArray(doc.series)&&doc.series.length===266,'Invalid trade coverage');
  const entries=Object.create(null),index=new Map(),aliases=new Set(),counts={publisher_economy:0,publisher_aggregate:0};
  let expCount=0,impCount=0;
  for(const s of doc.series){
    check(typeof s.code==='string'&&/^[A-Z]{3}$/.test(s.code)&&!index.has(s.code)&&typeof s.code2==='string'&&/^[A-Z0-9]{2}$/.test(s.code2)&&!aliases.has(s.code2)&&typeof s.name==='string'&&s.name.trim()&&Object.hasOwn(counts,s.kind)&&Array.isArray(s.exports)&&s.exports.length===66&&Array.isArray(s.imports)&&s.imports.length===66,'Invalid trade series');
    aliases.add(s.code2);counts[s.kind]++;entries[s.code]={name:s.name,kind:s.kind,code2:s.code2};
    const rows=new Map();
    for(let i=0;i<66;i++){
      const exports=s.exports[i],imports=s.imports[i],year=1960+i;
      check((exports===null||numeric(exports))&&(imports===null||numeric(imports)),'Invalid trade value');
      expCount+=Number(exports!==null);impCount+=Number(imports!==null);
      rows.set(year,{year,unit:'current_USD',exports,imports,balance:tradeBalance(exports,imports),api_obs_status:''});
    }
    index.set(s.code,rows);
  }
  check(expCount===11443&&impCount===11495&&counts.publisher_economy===217&&counts.publisher_aggregate===49&&entries.WLD?.kind==='publisher_aggregate','Invalid trade counts');
  return {first:1960,last:2025,entries,index,observationCount:22938,rowCount:35112,provenance:{attribution:doc.attribution,source_urls:doc.source_urls,license_url:doc.license_url,last_updated_as_reported:doc.last_updated_as_reported}};
}
export async function loadTrade(fetcher=fetch){
  const r=await fetcher(new URL('./samples/wdi-trade.json',import.meta.url),{redirect:'error'});
  check(r.ok&&r.body,'Trade archive unavailable');
  const reader=r.body.getReader(),bytes=new Uint8Array(PIN.bytes);let offset=0;
  try{while(true){const {done,value}=await reader.read();if(done)break;check(offset+value.length<=bytes.length,'Trade size mismatch');bytes.set(value,offset);offset+=value.length;}}finally{await reader.cancel();reader.releaseLock();}
  check(offset===PIN.bytes,'Trade size mismatch');
  const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
  check(hash===PIN.sha256,'Trade checksum mismatch');
  return decodeTrade(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes)));
}
export function tradeJoin(boundaries,data,year){
  const matched=new Map(),held=new Map(),total=boundaries.length;
  if(!data||!Number.isInteger(year)||year<data.first||year>data.last)return {matched,held,total};
  const counts=new Map();
  for(const f of boundaries){const c=f.properties?.iso3;if(typeof c==='string'&&/^[A-Z]{3}$/.test(c))counts.set(c,(counts.get(c)||0)+1);}
  for(const [code,count] of counts){
    const row=data.index.get(code)?.get(year);
    const reason=count!==1?'ambiguous_code':['FRA','NOR','XKX'].includes(code)?'research_hold':data.entries[code]?.kind!=='publisher_economy'?'not_matched_economy':!row||row.exports===null&&row.imports===null?'missing_observation':row.year!==year||row.unit!=='current_USD'||row.api_obs_status!==''||(row.exports!==null&&!numeric(row.exports))||(row.imports!==null&&!numeric(row.imports))?'invalid_observation':null;
    if(reason)held.set(code,reason);else matched.set(code,{...row,balance:tradeBalance(row.exports,row.imports)});
  }
  return {matched,held,total};
}
export const TRADE_VIEWS=Object.freeze({
  'trade-exports':Object.freeze({field:'exports',label:'exports'}),
  'trade-imports':Object.freeze({field:'imports',label:'imports'}),
  'trade-balance':Object.freeze({field:'balance',label:'trade balance'})
});
export function isTradeView(key){return Object.hasOwn(TRADE_VIEWS,key);}
export function tradeView(matches,key){
  check(isTradeView(key),'Unknown trade view');
  const rows=new Map();
  for(const [code,r] of matches.matched){
    const value=r[TRADE_VIEWS[key].field];
    if(typeof value==='number'&&Number.isFinite(value)&&(key==='trade-balance'||value>=0))rows.set(code,{...r,value});
  }
  return rows;
}
export function tradeColor(value,key){
  if(!isTradeView(key)||typeof value!=='number'||!Number.isFinite(value)||(key!=='trade-balance'&&value<0))return '#53636a';
  if(key==='trade-balance'){
    if(value===0)return '#d5d5d5';
    const light=82-Math.min(55,Math.log10(1+Math.abs(value)/1e6)*9);
    return 'hsl('+(value>0?155:8)+' 68% '+light+'%)';
  }
  return 'hsl('+(key==='trade-exports'?195:275)+' 65% '+(24+Math.min(48,Math.log10(1+value/1e6)*8))+'%)';
}
