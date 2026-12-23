// Economy-wide material flow accounts. No mass-to-energy or gross-ore-to-metal conversion.
const PIN={bytes:1050282,sha256:'470dcc499085d3123f9ee37d65e9adfe673ed326e95be07e6993eb34640f442c'};
export const MATERIALS=Object.freeze('TOTAL MF1 MF2 MF3 MF4 MF5 MF6 MF111 MF13 MF21 MF221 MF222 MF227 MF34 MF36 MF38 MF421 MF422 SM_RAW SM_SFIN SM_FIN'.split(' '));
export const FLOWS=Object.freeze('DE IMP EXP DMC DMI PTB'.split(' '));
const CODES=Object.freeze(Object.fromEntries('AT:AUT BE:BEL BG:BGR CY:CYP CZ:CZE DE:DEU DK:DNK EE:EST EL:GRC ES:ESP FI:FIN FR:FRA HR:HRV HU:HUN IE:IRL IT:ITA LT:LTU LU:LUX LV:LVA MT:MLT NL:NLD PL:POL PT:PRT RO:ROU SE:SWE SI:SVN SK:SVK'.split(' ').map(s=>s.split(':'))));
const FLAGS=Object.freeze({m:'not applicable / missing observation',i:'imputed by receiving agency',e:'estimated',b:'break in series','|C':'confidential','b|C':'break in series; confidential'});
const finite=v=>typeof v==='number'&&Number.isFinite(v);
const check=(v,m)=>{if(!v)throw Error(m);};
export const MATERIAL_MEANING=Object.freeze({id:'eurostat:env_ac_mfa',question:'How much physical material enters and leaves an economy?',story:'Extraction and physical imports supply materials. Exports remove material from the accounting boundary. Domestic material consumption is the remaining direct mass, not material footprint, manufacturing output, stocks, or final demand.',limits:'Gross ores include waste rock within the source definition; tonnes cannot be interpreted as contained metal or energy. Material groups and manufacturing-stage categories overlap: never add parent and child classes or combine both classifications. Water and air are excluded from this accounting boundary. No confidential value reconstruction.',source:'https://ec.europa.eu/eurostat/cache/metadata/en/env_ac_mfa_sims.htm'});
function unpack(x){const [v,flag]=Array.isArray(x)?x:[x,null];return {rawKton:finite(v)?v:null,value:finite(v)?v/1000:null,flag,status:flag?FLAGS[flag]:v===null?'no source cell':'published'};}
export function decodeMaterialFlow(d){
 check(d?.schema==='civilization_os_material_flow_v1'&&d.source_sha256==='e6f1f988380b228ac790015f0146d35d9c9e1438f7a8f968952f3bb3a3874416'&&d.updated==='2026-07-02T11:00:00+0200'&&d.first===1990&&d.last===2025&&d.unit==='THS_T'&&JSON.stringify(d.materials)===JSON.stringify(MATERIALS)&&JSON.stringify(d.flows)===JSON.stringify(FLOWS)&&Array.isArray(d.areas)&&d.areas.length===28,'Invalid material archive');
 const counts={numeric:0,missing:0,flagged:0},areas=new Map();
 for(const m of MATERIALS)check(typeof d.labels?.[m]==='string'&&d.labels[m].length>0,'Missing material label');
 for(const a of d.areas){
  check(!areas.has(a.code)&&(a.code==='EU27_2020'?a.kind==='aggregate':Object.hasOwn(CODES,a.code)&&a.kind==='member')&&Array.isArray(a.rows)&&a.rows.length===36,'Invalid material area');
  for(const row of a.rows){
   check(Array.isArray(row)&&row.length===126,'Invalid material dimensions');
   row.forEach((x,j)=>{const [v,f]=Array.isArray(x)?x:[x,null];check((!Array.isArray(x)||x.length===2&&Object.hasOwn(FLAGS,f))&&(v===null||finite(v))&&(![0,1,2,4].includes(j%6)||v===null||v>=0)&&(!f?.includes('C')||v===null),'Invalid material cell');counts[finite(v)?'numeric':'missing']++;counts.flagged+=Number(f!==null);});
  }
  areas.set(a.code,a);
 }
 check(counts.numeric===89634&&counts.missing===37374&&counts.flagged===20082&&Object.keys(counts).every(k=>counts[k]===d.counts[k]),'Material count mismatch');
 return {areas,labels:d.labels,first:d.first,last:d.last,counts,updated:d.updated,source:d.source,method:d.method};
}
export async function loadMaterialFlow(fetcher=fetch){
 const r=await fetcher(new URL('./samples/material-flow.json',import.meta.url),{redirect:'error'});check(r.ok&&r.body,'Material archive unavailable');
 const bytes=new Uint8Array(PIN.bytes),reader=r.body.getReader();let offset=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;check(offset+value.length<=bytes.length,'Material archive exceeds pin');bytes.set(value,offset);offset+=value.length;}}finally{await reader.cancel();reader.releaseLock();}
 check(offset===PIN.bytes,'Material size mismatch');
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');check(hash===PIN.sha256,'Material checksum mismatch');
 return decodeMaterialFlow(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes)));
}
export function materialAccount(c,code,year){
 if(!c||!Number.isInteger(year)||year<c.first||year>c.last)return null;
 const a=c.areas.get(code);if(!a)return null;
 const row=a.rows[year-c.first];
 const materials=Object.fromEntries(MATERIALS.map((m,i)=>{
  const flows=Object.fromEntries(FLOWS.map((f,j)=>[f,unpack(row[i*6+j])]));
  // Only test an identity if every published term is numeric. Never solve for an omitted term.
  const residual=terms=>terms.every(([k])=>finite(flows[k].value))?terms.reduce((s,[k,w])=>s+flows[k].value*w,0):null;
  return [m,{label:c.labels[m],flows,dmcResidual:residual([['DE',1],['IMP',1],['EXP',-1],['DMC',-1]]),inputResidual:residual([['DE',1],['IMP',1],['DMI',-1]]),tradeResidual:residual([['IMP',1],['EXP',-1],['PTB',-1]]),
   grossImportShare:finite(flows.IMP.value)&&finite(flows.DMI.value)&&flows.DMI.value>0&&flows.IMP.value<=flows.DMI.value?100*flows.IMP.value/flows.DMI.value:null}];
 }));
 return {code,year,materials,source:c.source,updated:c.updated,hasData:row.some(x=>finite(Array.isArray(x)?x[0]:x))};
}
export function attachMaterialFlow(world,c){
 const codes=new Map(Object.entries(CODES).map(([k,v])=>[v,k]));
 for(const t of world.territories.values())t.materialFlow=codes.has(t.code)&&t.code!=='FRA'&&world.topology.byCode.get(t.code)===t.id?materialAccount(c,codes.get(t.code),world.year):null;
 return world;
}
export function materialImportScenario(account,material,percent){
 check(account&&MATERIALS.includes(material)&&!material.startsWith('SM_')&&finite(percent)&&percent>=0&&percent<=100,'Invalid material scenario');
 const r=account.materials[material],f=r.flows;
 // No missing/confidential terms, and no uncertain or discontinuous observations in scenario baseline.
 if(!['DE','IMP','EXP','DMC','DMI'].every(k=>finite(f[k].value)&&f[k].flag===null)||Math.abs(r.dmcResidual)>0.000002||Math.abs(r.inputResidual)>0.000002)return null;
 const cut=f.IMP.value*percent/100,modeled=f.DMC.value-cut;
 if(modeled<0)return null;
 return {kind:'hypothetical_material_account',material,year:account.year,percent,importReduction:cut,modeledImports:f.IMP.value-cut,modeledDMC:modeled,modeledInputs:f.DMI.value-cut,baselineDMC:f.DMC.value,scope:'Fixed domestic extraction and exports; direct mass balance only. No replacement, stock response, industrial production loss, or supplier routing inferred.'};
}
