// Freshwater accounts: withdrawals are not consumption; long-term resources are not annual runoff.
const PIN={bytes:762887,sha256:'b8ece25afdea5fbd85565fd6eb4243cb425439818c05c8b549983aeb73e925be'};
const check=(v,m)=>{if(!v)throw Error(m);};
const finite=v=>typeof v==='number'&&Number.isFinite(v);
export const WATER_INDICATORS=Object.freeze({
 resources:{code:'ER.H2O.INTR.K3',label:'Renewable internal freshwater resources',unit:'km³/year (long-term reference)'},
 withdrawals:{code:'ER.H2O.FWTL.K3',label:'Annual freshwater withdrawals',unit:'km³/year'},
 agriculture:{code:'ER.H2O.FWAG.ZS',label:'Agriculture share',unit:'%'},
 domestic:{code:'ER.H2O.FWDM.ZS',label:'Domestic / municipal share',unit:'%'},
 industry:{code:'ER.H2O.FWIN.ZS',label:'Industry share',unit:'%'},
 stress:{code:'ER.H2O.FWST.ZS',label:'SDG 6.4.2 water stress',unit:'%'}
});
export const FRESHWATER_MEANING=Object.freeze({
 question:'How do people and economic sectors depend on freshwater withdrawals?',
 story:'Internal renewable freshwater resources are a long-term reference, while withdrawals describe water abstracted for agriculture, municipal uses and industry. The published SDG water-stress indicator has a different denominator including environmental flow requirements and total renewable resources.',
 limits:'Withdrawals are not net consumption. National averages do not establish local scarcity, aquifer stocks, river discharge, irrigation efficiency or service availability. Year labels follow the publisher; no interpolation or carry-forward. No recomputation of SDG stress from internal resources.',
 source:'https://data.worldbank.org/indicator/ER.H2O.FWTL.K3'
});
export function decodeFreshwater(d){
 const codes=Object.values(WATER_INDICATORS).map(s=>s.code),expected=[13223,6785,6368,6353,6231,6200];
 check(d?.schema==='civilization_os_freshwater_v1'&&d.release==='2026-11-11'&&d.first===1960&&d.last===2025&&JSON.stringify(d.codes)===JSON.stringify(codes)&&d.series?.length===266,'Invalid freshwater archive');
 const entries=new Map(),alias=new Set(),counts=codes.map(()=>0);let economies=0;
 for(const id of codes){const s=d.sources?.[id];check(s?.url==='https://data.worldbank.org/indicator/'+id&&/^[a-f0-9]{64}$/.test(s.sha256)&&s.license_url==='https://creativecommons.org/licenses/by/4.0/','Invalid freshwater provenance');}
 for(const s of d.series){
  check(/^[A-Z]{3}$/.test(s.code)&&/^[A-Z0-9]{2}$/.test(s.code2)&&!entries.has(s.code)&&!alias.has(s.code2)&&typeof s.name==='string'&&['publisher_economy','publisher_aggregate'].includes(s.kind)&&s.values?.length===6,'Invalid freshwater area');
  for(const [i,row] of s.values.entries()){check(Array.isArray(row)&&row.length===66&&row.every(v=>v===null||finite(v)&&v>=0),'Invalid freshwater observation');counts[i]+=row.filter(v=>v!==null).length;}
  entries.set(s.code,s);alias.add(s.code2);economies+=Number(s.kind==='publisher_economy');
 }
 check(economies===217&&JSON.stringify(counts)===JSON.stringify(expected)&&JSON.stringify(d.counts)===JSON.stringify(counts),'Freshwater count mismatch');
 return {entries,first:1960,last:2025,release:d.release,counts,observationCount:counts.reduce((s,v)=>s+v,0),sources:d.sources};
}
export async function loadFreshwater(fetcher=fetch){
 const r=await fetcher(new URL('./samples/freshwater.json',import.meta.url),{redirect:'error'});check(r.ok&&r.body,'Freshwater archive unavailable');
 const bytes=new Uint8Array(PIN.bytes),reader=r.body.getReader();let offset=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;check(offset+value.length<=bytes.length,'Freshwater archive exceeds pin');bytes.set(value,offset);offset+=value.length;}}finally{await reader.cancel();reader.releaseLock();}
 check(offset===PIN.bytes,'Freshwater size mismatch');
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');check(hash===PIN.sha256,'Freshwater checksum mismatch');
 return decodeFreshwater(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes)));
}
export function freshwaterAccount(c,code,year){
 if(!c||!Number.isInteger(year)||year<c.first||year>c.last)return null;
 const s=c.entries.get(code);if(!s)return null;
 const values=Object.fromEntries(Object.entries(WATER_INDICATORS).map(([k,spec],i)=>[k,{...spec,value:s.values[i][year-c.first],source:c.sources[spec.code]}]));
 const keys=['agriculture','domestic','industry'],shares=keys.map(k=>values[k].value),total=values.withdrawals.value;
 const sum=shares.every(finite)?shares.reduce((a,b)=>a+b,0):null;
 const consistent=finite(total)&&sum!==null&&shares.every(v=>v>=0&&v<=100)&&Math.abs(sum-100)<=.05;
 const sectors=Object.fromEntries(keys.map((k,i)=>[k,consistent?total*shares[i]/100:null]));
 return {code,year,kind:s.kind,values,sectors,shareSum:sum,consistent,hasData:Object.values(values).some(v=>v.value!==null),scope:FRESHWATER_MEANING.limits};
}
export function attachFreshwater(world,c){
 for(const t of world.territories.values())t.freshwater=world.topology.byCode.get(t.code)===t.id&&!['FRA','NOR','XKX'].includes(t.code)&&c?.entries.get(t.code)?.kind==='publisher_economy'?freshwaterAccount(c,t.code,world.year):null;
 return world;
}
export function waterSaving(a,sector,percent){
 check(a&&['agriculture','domestic','industry'].includes(sector)&&finite(percent)&&percent>=0&&percent<=100,'Invalid freshwater scenario');
 if(!a.consistent||!finite(a.sectors[sector]))return null;
 const saved=a.sectors[sector]*percent/100;
 return {kind:'hypothetical_withdrawal_reduction',year:a.year,sector,percent,saved,sectorBefore:a.sectors[sector],sectorAfter:a.sectors[sector]-saved,totalBefore:a.values.withdrawals.value,totalAfter:a.values.withdrawals.value-saved,scope:'Assumed reduction in gross annual withdrawals, all other sectors held fixed. No change in river discharge, net consumption, water stress, crop output or local supply inferred.'};
}
