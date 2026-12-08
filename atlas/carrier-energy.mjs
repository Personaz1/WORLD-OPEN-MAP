// Source-native energy balance matrix. Never add primary and secondary energy.
const PIN={bytes:721403,sha256:'a638c7ce6c47e115cf761a17698514ca3ec903e6d55d310bc69f31b04bcde8da'};
export const PRODUCTS=Object.freeze([
 ['TOTAL','Total'],['C0000X0350-0370','Solid fossil fuels'],['C0350-0370','Manufactured gases'],['P1000','Peat'],['S2000','Oil shale and sands'],['G3000','Natural gas'],['O4000XBIO','Oil (excluding biofuel)'],['RA000','Renewables and biofuels'],['W6100_6220','Non-renewable waste'],['N900H','Nuclear heat'],['E7000','Electricity'],['H8000','Heat']
].map(Object.freeze));
export const FLOWS=Object.freeze('PPRD RCV_RCY IMP EXP STK_CHG GAE INTMARB INTAVI TI_E TI_NE TO NRG_E DL FC_NE FC_E'.split(' '));
export const SECTOR_IDS=Object.freeze('FC_E FC_IND_E FC_TRA_E FC_OTH_CP_E FC_OTH_HH_E FC_OTH_AF_E FC_OTH_FISH_E FC_OTH_NSP_E'.split(' '));
const check=(v,m)=>{if(!v)throw Error(m);};
const finite=v=>typeof v==='number'&&Number.isFinite(v);
const signed=(r,terms)=>terms.every(([k])=>finite(r[k]?.value))?terms.reduce((s,[k,m])=>s+r[k].value*m,0):null;
const obs=v=>Object.freeze({rawTJ:finite(v)?v:null,value:finite(v)?v/3600:null,status:v==='m'?'source_flag_m':v===null?'no_source_cell':v===0?'published_zero_ambiguous':'published'});
export const CARRIER_MEANING=Object.freeze({question:'How does energy move from production and trade through transformation to final users?',story:'Primary production and trade feed the national energy account. Transformation includes physical and statistical conversions, then final sectors use energy products. Electricity is secondary energy; summing primary and secondary stages double-counts energy.',limits:'Annual national energy accounting only. Source zeros may represent real zero, negligible use, missing or confidential quantities. Source flag m and absent cells remain unknown. No physical process efficiency inferred.',source:'https://doi.org/10.2908/NRG_BAL_C'});
export function decodeCarrierEnergy(d){
 check(d?.schema==='civilization_os_carrier_energy_v1'&&d.source===CARRIER_MEANING.source&&d.first===1990&&d.last===2024&&d.updated==='2026-08-27T11:00:00+0200'&&Array.isArray(d.areas)&&d.areas.length===28,'Invalid carrier archive');
 const expected={sectors:[SECTOR_IDS,PRODUCTS.map(p=>p[0]),85260,8505,'929f56a47c2c5f0ea696dc079f5ac2d73fd882b71bb2983eb9613bd669c9de6c'],balance:[FLOWS,['TOTAL'],14700,0,'128a3788436968bef4b957ed60e05e67305035098b9da1ea6d0debf9c15f0536']};
 const areas=new Map();
 for(const [key,[flows,products,n,m,pin]] of Object.entries(expected)){
  const s=d.sources?.[key];check(s?.sha256===pin&&s.unit==='TJ'&&JSON.stringify(s.flows)===JSON.stringify(flows)&&JSON.stringify(s.products)===JSON.stringify(products)&&s.numeric===n&&s.flag_m===m,'Carrier provenance mismatch');
  let numeric=0,flags=0;
  for(const a of d.areas){
   check(Array.isArray(a[key])&&a[key].length===35,'Carrier year dimensions');
   for(const row of a[key]){check(Array.isArray(row)&&row.length===flows.length*products.length,'Carrier row dimensions');for(const v of row){check(v===null||v==='m'||finite(v)&&(key==='balance'||v>=0),'Invalid energy value');numeric+=Number(finite(v));flags+=Number(v==='m');}}
  }
  check(numeric===n&&flags===m,'Carrier count mismatch');
 }
 const codes=new Set('EU27_2020 AT BE BG CY CZ DE DK EE EL ES FI FR HR HU IE IT LT LU LV MT NL PL PT RO SE SI SK'.split(' '));
 for(const a of d.areas){check(codes.has(a.code)&&!areas.has(a.code)&&a.kind===(a.code==='EU27_2020'?'aggregate':'member'),'Invalid carrier area');areas.set(a.code,a);}
 return {areas,first:d.first,last:d.last,source:d.source,updated:d.updated,counts:{numeric:99960,flag_m:8505},scope:d.scope};
}
export async function loadCarrierEnergy(fetcher=fetch){
 const r=await fetcher(new URL('./samples/carrier-energy.json',import.meta.url),{redirect:'error'});check(r.ok&&r.body,'Carrier archive unavailable');
 const bytes=new Uint8Array(PIN.bytes),reader=r.body.getReader();let offset=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;check(offset+value.length<=bytes.length,'Carrier archive exceeds pin');bytes.set(value,offset);offset+=value.length;}}finally{await reader.cancel();reader.releaseLock();}
 check(offset===PIN.bytes,'Carrier size mismatch');
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');check(hash===PIN.sha256,'Carrier checksum mismatch');
 return decodeCarrierEnergy(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes)));
}
export function carrierAccount(catalog,code,year){
 if(!catalog||!Number.isInteger(year)||year<catalog.first||year>catalog.last)return null;
 const a=catalog.areas.get(code);if(!a)return null;
 const i=year-catalog.first,flows=Object.fromEntries(FLOWS.map((k,j)=>[k,obs(a.balance[i][j])]));
 const sectors=Object.fromEntries(SECTOR_IDS.map((s,j)=>[s,Object.fromEntries(PRODUCTS.map(([k],p)=>[k,obs(a.sectors[i][j*PRODUCTS.length+p])]))]));
 const primaryResidual=signed(flows,[['PPRD',1],['RCV_RCY',1],['IMP',1],['EXP',-1],['STK_CHG',1],['GAE',-1]]);
 const netSupply=signed(flows,[['GAE',1],['INTMARB',-1],['INTAVI',-1]]);
 const transformationDifference=signed(flows,[['TI_E',1],['TI_NE',1],['TO',-1]]);
 const finalResidual=signed(flows,[['GAE',1],['INTMARB',-1],['INTAVI',-1],['TI_E',-1],['TI_NE',-1],['TO',1],['NRG_E',-1],['DL',-1],['FC_NE',-1],['FC_E',-1]]);
 return {code,year,flows,sectors,primaryResidual,netSupply,transformationDifference,finalResidual,source:catalog.source,updated:catalog.updated};
}
export function attachCarrierEnergy(world,catalog){
 for(const t of world.territories.values())t.carrierEnergy=t.sectorEnergy?carrierAccount(catalog,t.sectorEnergy.code,world.year):null;
 return world;
}
export function carrierSubstitution(account,sector,percent){
 check(account&&SECTOR_IDS.slice(1).includes(sector)&&finite(percent)&&percent>=0&&percent<=100,'Invalid substitution');
 const r=account.sectors[sector],oil=r.O4000XBIO,electric=r.E7000,total=r.TOTAL;
 if(![oil,electric,total].every(o=>finite(o.value))||oil.value<=0||electric.status==='published_zero_ambiguous'||oil.value+electric.value>total.value+1e-8)return null;
 const transfer=oil.value*percent/100;
 return {kind:'hypothetical_equal_final_energy_substitution',year:account.year,sector,percent,oilBefore:oil.value,oilAfter:oil.value-transfer,electricBefore:electric.value,electricAfter:electric.value+transfer,transfer,sectorTotal:total.value,scope:'Assumed one-for-one final energy substitution, not an efficiency or technology model. No automatic upstream generation, GDP or emission effects.'};
}
