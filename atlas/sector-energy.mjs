// Final energy is a separate accounting boundary from generated electricity.
// Source-native values are immutable; GWh -> TWh and TJ -> TWh are exact unit changes.
const PIN={bytes:135328,sha256:'1a53e96439d906c8495673288819bcb0890d73f0c5b4827a6224f79a049197a5'};
const CODES=Object.freeze(Object.fromEntries('AT:AUT BE:BEL BG:BGR CY:CYP CZ:CZE DE:DEU DK:DNK EE:EST EL:GRC ES:ESP FI:FIN FR:FRA HR:HRV HU:HUN IE:IRL IT:ITA LT:LTU LU:LUX LV:LVA MT:MLT NL:NLD PL:POL PT:PRT RO:ROU SE:SWE SI:SVN SK:SVK'.split(' ').map(s=>s.split(':'))));
export const SECTORS=Object.freeze([
 {key:'total',id:'FC_E',label:'Final energy use',color:0xc9d2d3},
 {key:'industry',id:'FC_IND_E',label:'Industry',color:0xf1a56d},
 {key:'transport',id:'FC_TRA_E',label:'Transport',color:0x9bd6ff},
 {key:'services',id:'FC_OTH_CP_E',label:'Commercial/public services',color:0xe9c17b},
 {key:'households',id:'FC_OTH_HH_E',label:'Households',color:0xd9a5de},
 {key:'agriculture',id:'FC_OTH_AF_E',label:'Agriculture and forestry',color:0x81edaf},
 {key:'fishing',id:'FC_OTH_FISH_E',label:'Fishing',color:0x92cbd3},
 {key:'other',id:'FC_OTH_NSP_E',label:'Other unspecified',color:0xaeb4c5}
].map(Object.freeze));
export const SECTOR_MEANING=Object.freeze({id:'eurostat:nrg_bal_c:final-energy',stage:'reviewed_observational',domain:'Final energy metabolism',
 question:'Which sectors consume energy, and how much is already electric?',
 story:'Industry turns energy into material output; transport moves people and goods; households and services sustain human activity. Electricity is one subset of their final energy, not an additional energy source to add to the total.',
 dependsOn:['energy','industry','transport','population','services','agriculture'],
 limits:'Final energy excludes transformation losses and non-energy use. Not useful energy, primary supply, or electricity demand at the generator. No production response or electrification efficiency inferred.',
 scenario:'Specify a proportional reduction in one sector’s reported final energy and electricity use. No automatic effect on output, prices or electricity generation.'});
const check=(v,m)=>{if(!v)throw Error(m);};
const valid=v=>v===null||typeof v==='number'&&Number.isFinite(v)&&v>=0;
const scope='Conditional fixed-EU27 publisher-area reference association, exact year. Eurostat final energy use. Not primary supply or generator-side demand.';
export function decodeSectorEnergy(d){
 check(d?.schema==='civilization_os_sector_energy_v1'&&d.source==='https://doi.org/10.2908/NRG_BAL_C'&&d.first===1990&&d.last===2024&&d.updated==='2026-08-27T11:00:00+0200'&&JSON.stringify(d.sectors)===JSON.stringify(SECTORS.map(s=>s.id))&&Array.isArray(d.areas)&&d.areas.length===28,'Invalid sector archive');
 for(const [key,pin,unit,siec] of [['electricity','fcd28b4e60124eb4c99e0965e5cff63b92cff083a08f40b396679e9295622369','GWH','E7000'],['total','83dd88bcdd88ac7127e3369c65afe79dfe0759dcebad5c5b080b1e5b77c73c91','TJ','TOTAL']]){
  const s=d.sources?.[key];check(s?.sha256===pin&&s.unit===unit&&s.siec===siec&&s.updated===d.updated&&s.observations===7840,'Invalid source provenance');
 }
 const areas=new Map(),counts={electricity:0,total:0};
 for(const a of d.areas){
  check(typeof a.code==='string'&&!areas.has(a.code)&&(a.code==='EU27_2020'?a.kind==='aggregate':Object.hasOwn(CODES,a.code)&&a.kind==='member')&&typeof a.name==='string'&&a.name,'Invalid sector area');
  for(const key of ['electricity','total']){
   check(Array.isArray(a[key])&&a[key].length===35,'Invalid sector years');
   for(const row of a[key]){check(Array.isArray(row)&&row.length===8&&row.every(valid),'Invalid sector quantity');counts[key]+=row.filter(v=>v!==null).length;}
  }
  areas.set(a.code,a);
 }
 check(counts.total===7840&&counts.electricity===7840,'Invalid sector counts');
 return Object.freeze({areas,first:d.first,last:d.last,source:d.source,reuse:d.reuse_url,updated:d.updated,scope:d.scope,sources:d.sources,count:15680});
}
export async function loadSectorEnergy(fetcher=fetch){
 const r=await fetcher(new URL('./samples/sector-energy.json',import.meta.url),{redirect:'error'});check(r.ok&&r.body,'Sector archive unavailable');
 const bytes=new Uint8Array(PIN.bytes),reader=r.body.getReader();let offset=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;check(offset+value.length<=bytes.length,'Sector archive exceeds pin');bytes.set(value,offset);offset+=value.length;}}finally{await reader.cancel();reader.releaseLock();}
 check(offset===PIN.bytes,'Sector archive size mismatch');
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');check(hash===PIN.sha256,'Sector archive checksum mismatch');
 return decodeSectorEnergy(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes)));
}
export function sectorAccount(catalog,code,year){
 if(!catalog||!Number.isInteger(year)||year<catalog.first||year>catalog.last)return null;
 const a=catalog.areas.get(code);if(!a)return null;
 const i=year-catalog.first,rows={};
 for(const [j,s] of SECTORS.entries()){
  const sourceTJ=a.total[i][j],sourceGWh=a.electricity[i][j],total=sourceTJ===null?null:sourceTJ/3600,electricity=sourceGWh===null?null:sourceGWh/1000;
  // Rounding can affect exact inequality at tiny quantities; never silently clamp the published values.
  const comparable=total!==null&&electricity!==null&&electricity<=total+1e-8;
  rows[s.key]={...s,sourceTJ,sourceGWh,total,electricity,nonElectric:comparable?Math.max(0,total-electricity):null,electricShare:comparable&&total>0?100*electricity/total:null,status:total===null||electricity===null?'missing':comparable?'published':'inconsistent_subset'};
 }
 const remainder=k=>Object.values(rows).every(r=>r[k]!==null)?rows.total[k]-Object.values(rows).slice(1).reduce((s,r)=>s+r[k],0):null;
 return {code,year,kind:a.kind,rows,totalResidual:remainder('total'),electricityResidual:remainder('electricity'),scope,source:catalog.source,updated:catalog.updated};
}
export function attachSectorEnergy(world,catalog){
 const byIso=new Map(Object.entries(CODES).map(([k,v])=>[v,k]));
 for(const t of world.territories.values()){
  const code=byIso.get(t.code);
  t.sectorEnergy=code&&!['FRA','NOR','XKX'].includes(t.code)&&world.topology.byCode.get(t.code)===t.id?sectorAccount(catalog,code,world.year):null;
 }
 return world;
}
export function sectorSaving(account,key,percent){
 check(account&&key!=='total'&&Object.hasOwn(account.rows,key)&&typeof percent==='number'&&Number.isFinite(percent)&&percent>=0&&percent<=100,'Invalid sector scenario');
 const r=account.rows[key],f=percent/100;
 if(r.status!=='published'||r.total===null||r.electricity===null||account.rows.total.status!=='published'||r.total>account.rows.total.total||r.electricity>account.rows.total.electricity||r.nonElectric>account.rows.total.nonElectric+1e-8)return null;
 const totalSaved=r.total*f,electricitySaved=r.electricity*f;
 return {kind:'hypothetical_final_energy_reduction',code:account.code,year:account.year,key,percent,totalSaved,electricitySaved,nonElectricSaved:totalSaved-electricitySaved,
  modeledSectorTotal:r.total-totalSaved,modeledTotal:account.rows.total.total-totalSaved,modeledElectricity:account.rows.total.electricity-electricitySaved,
  scope:'Uniform proportional reduction of sector final energy and its electric subset. No dispatch, substitution, output, or GDP response. Independent from generator-side annual scenarios.'};
}
