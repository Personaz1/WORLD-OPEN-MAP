// Food accounts: withdrawals are not consumption; long-term resources are not annual runoff.
const PIN={bytes:767494,sha256:'a90b61d839fe336542da678e85f67ef513ee0cf0e986fc35fcf1a92fd274c396'};
const check=(v,m)=>{if(!v)throw Error(m);};
const finite=v=>typeof v==='number'&&Number.isFinite(v);
export const FOOD_INDICATORS=Object.freeze({
 land:{code:'AG.LND.AGRI.K2',label:'Agricultural land',unit:'km²'},
 arable:{code:'AG.LND.ARBL.HA',label:'Arable land',unit:'ha'},
 irrigation:{code:'AG.LND.IRIG.AG.ZS',label:'Irrigated agricultural land share',unit:'%'},
 production:{code:'AG.PRD.CREL.MT',label:'Cereal production',unit:'t/year'},
 yield:{code:'AG.YLD.CREL.KG',label:'Cereal yield',unit:'kg/ha'},
 harvested:{code:'AG.LND.CREL.HA',label:'Land under cereal production',unit:'ha'}
});
export const FOOD_MEANING=Object.freeze({
 question:'How do harvested land and productivity determine agricultural output?',
 story:'Cereal harvest is a physical output of land, water, climate, labour and inputs. Harvested area and yield describe the production identity; agricultural land also includes non-cereal uses and cannot be treated as cereal acreage.',
 limits:'Cereals are only part of food production; output includes non-food uses and is not food availability, calories, stocks or consumption. Harvested area may count repeated harvests. Irrigation share describes agricultural land, not cereals specifically. National water and energy totals do not identify crop-specific inputs.'
});
export function decodeFood(d){
 const codes=Object.values(FOOD_INDICATORS).map(s=>s.code),expected=[16255,12075,1352,13567,13485,13567];
 check(d?.schema==='civilization_os_food_v1'&&d.release==='2026-11-11'&&d.first===1960&&d.last===2025&&JSON.stringify(d.codes)===JSON.stringify(codes)&&d.series?.length===266,'Invalid food archive');
 const entries=new Map(),alias=new Set(),counts=codes.map(()=>0);let economies=0;
 for(const id of codes){const s=d.sources?.[id];check(s?.url==='https://data.worldbank.org/indicator/'+id&&/^[a-f0-9]{64}$/.test(s.sha256)&&s.license_url==='https://creativecommons.org/licenses/by/4.0/','Invalid food provenance');}
 for(const s of d.series){
  check(/^[A-Z]{3}$/.test(s.code)&&/^[A-Z0-9]{2}$/.test(s.code2)&&!entries.has(s.code)&&!alias.has(s.code2)&&typeof s.name==='string'&&['publisher_economy','publisher_aggregate'].includes(s.kind)&&s.values?.length===6,'Invalid food area');
  for(const [i,row] of s.values.entries()){check(Array.isArray(row)&&row.length===66&&row.every(v=>v===null||finite(v)&&v>=0&&(i!==2||v<=100)),'Invalid food observation');counts[i]+=row.filter(v=>v!==null).length;}
  entries.set(s.code,s);alias.add(s.code2);economies+=Number(s.kind==='publisher_economy');
 }
 check(economies===217&&JSON.stringify(counts)===JSON.stringify(expected)&&JSON.stringify(d.counts)===JSON.stringify(counts),'Food count mismatch');
 return {entries,first:1960,last:2025,release:d.release,counts,observationCount:counts.reduce((s,v)=>s+v,0),sources:d.sources};
}
export async function loadFood(fetcher=fetch){
 const r=await fetcher(new URL('./samples/food.json',import.meta.url),{redirect:'error'});check(r.ok&&r.body,'Food archive unavailable');
 const bytes=new Uint8Array(PIN.bytes),reader=r.body.getReader();let offset=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;check(offset+value.length<=bytes.length,'Food archive exceeds pin');bytes.set(value,offset);offset+=value.length;}}finally{await reader.cancel();reader.releaseLock();}
 check(offset===PIN.bytes,'Food size mismatch');
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');check(hash===PIN.sha256,'Food checksum mismatch');
 return decodeFood(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes)));
}
export function foodAccount(c,code,year){
 if(!c||!Number.isInteger(year)||year<c.first||year>c.last)return null;
 const s=c.entries.get(code);if(!s)return null;
 const values=Object.fromEntries(Object.entries(FOOD_INDICATORS).map(([k,spec],i)=>[k,{...spec,value:s.values[i][year-c.first],source:c.sources[spec.code]}]));
 const p=values.production.value,h=values.harvested.value,y=values.yield.value;
 const expected=[h,y].every(finite)?h*y/1000:null;
 const residual=finite(p)&&expected!==null?p-expected:null;
 // Explicit tolerance: rounding of reported yield to 0.1 kg/ha, plus one tonne.
 const tolerance=finite(h)?Math.max(1,h*.051/1000+.01):null;
 const consistent=finite(p)&&p>0&&finite(h)&&h>0&&finite(y)&&y>0&&Math.abs(residual)<=tolerance;
 const irrigatedHa=finite(values.land.value)&&finite(values.irrigation.value)?values.land.value*100*values.irrigation.value/100:null;
 return {code,year,kind:s.kind,values,expected,residual,tolerance,consistent,irrigatedHa,hasData:Object.values(values).some(v=>v.value!==null),scope:FOOD_MEANING.limits};
}
export function attachFood(world,c){
 for(const t of world.territories.values())t.food=world.topology.byCode.get(t.code)===t.id&&!['FRA','NOR','XKX'].includes(t.code)&&c?.entries.get(t.code)?.kind==='publisher_economy'?foodAccount(c,t.code,world.year):null;
 return world;
}
export function yieldScenario(a,percent){
 check(a&&finite(percent)&&percent>=-50&&percent<=50,'Invalid yield assumption');
 if(!a.consistent||a.kind!=='publisher_economy')return null;
 const p=a.values.production.value,y=a.values.yield.value,h=a.values.harvested.value;
 const delta=h*y*percent/100000;
 return {kind:'hypothetical_cereal_yield_change',year:a.year,percent,baseline:p,modeled:p+delta,delta,harvested:h,yieldBefore:y,yieldAfter:y*(1+percent/100),scope:'Fixed harvested area. Increment computed from reported yield and area, anchored to reported production, preserving rounding residual. No weather forecast, irrigation response, food-security, prices or trade inference.'};
}
