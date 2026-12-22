// Industrial products: source-native observations, separate sold/actual production.
const PIN={bytes:34886,sha256:'bf409ff6209d04003564f652605a31299b397a254d9d1eb5fc1ae6ebf4d7e054'};
export const PRODUCTS=Object.freeze(['08112050','23511100','23511210','24102110']);
const SOLD='PRODVAL PVALFLAG PVALBASE EXPVAL IMPVAL PRODQNT QNTUNIT PQNTFLAG PQNTBASE EXPQNT IMPQNT OWNPRODVAL OWNVALFLAG OWNVALBASE OWNPRODQNT OWNQNTFLAG OWNQNTBASE SCPRODVAL SCVALFLAG SCVALBASE SCPRODQNT SCQNTFLAG SCQNTBASE'.split(' ');
const ACTUAL='APRODQNT QNTUNIT APQNTFLAG APQNTBASE'.split(' ');
const CODES=Object.freeze(Object.fromEntries('AT:AUT BE:BEL BG:BGR CY:CYP CZ:CZE DE:DEU DK:DNK EE:EST GR:GRC ES:ESP FI:FIN FR:FRA HR:HRV HU:HUN IE:IRL IT:ITA LT:LTU LU:LUX LV:LVA MT:MLT NL:NLD PL:POL PT:PRT RO:ROU SE:SWE SI:SVN SK:SVK'.split(' ').map(s=>s.split(':'))));
const finite=v=>typeof v==='number'&&Number.isFinite(v);
const check=(v,m)=>{if(!v)throw Error(m);};
export const RECIPE=Object.freeze({
 key:'clinker',output:'Cement clinker',rawMixPerTonne:1.57,thermalGJPerTonne:3.6,
 rawMixSource:'https://bureau-industrial-transformation.jrc.ec.europa.eu/sites/default/files/2019-11/CLM_Published_def_0.pdf',
 rawMixContext:'JRC BREF 2013, Table 1.15, CEMBUREAU 1997 dry raw mix (limestone, clay, shale, marl and other)',
 thermalSource:'https://www.iea.org/reports/cement-3',
 thermalContext:'IEA global 2022 kiln thermal energy intensity; illustrative benchmark, not a local measurement',
 scope:'Illustrative incremental annual recipe, not actual plant performance or a forecast. Dry feed mix is not pure limestone; kiln heat excludes grinding and other electricity. No conversion into actual national fuel use or capacity.'
});
export const INDUSTRY_MEANING=Object.freeze({id:'eurostat:prodcom:materials',question:'How does an economy turn material inputs into products?',story:'Limestone and other mineral feedstocks are inputs to clinker; clinker is an intermediate material used to produce cement. Steel semi-finished products feed downstream manufacturing. Observations of product sales and actual output differ: internal processing is not a sale.',limits:'Product headings do not cover all industry. Sold quantities and actual output are distinct; intermediate and final products cannot be added as net production. No direct inference of plant inputs, capacity, inventories, local supply chains, or apparent consumption.'});
export function decodeIndustry(d){
 check(d?.schema==='civilization_os_industry_v1'&&d.updated==='2026-10-20T11:00:00+0200'&&d.first===2023&&d.last===2024&&d.areas?.length===28,'Invalid industry archive');
 const expected={sold:[SOLD,PRODUCTS,'DS-059358','45c847760414b3d98dc5fde16441ac312d283812b4c4248d11df7a3d4e3e97f6',1842,567,2743],actual:[ACTUAL,PRODUCTS.slice(0,2),'DS-059359','7f9495201b00c0cb1a029a1dc65691d2728c7447f81a5ca8010ae2c1580216c0',83,140,225]};
 const areas=new Map();
 for(const p of PRODUCTS)check(typeof d.labels?.[p]==='string'&&d.labels[p],'Missing product label');
 for(const [key,[fields,products,dataset,pin,num,txt,missing]] of Object.entries(expected)){
  const s=d.sources?.[key];check(s?.dataset===dataset&&s.sha256===pin&&JSON.stringify(s.indicators)===JSON.stringify(fields)&&JSON.stringify(s.products)===JSON.stringify(products),'Industry provenance mismatch');
  let n=0,t=0,m=0;
  for(const a of d.areas){
   check(a[key]?.length===2,'Invalid industry years');
   for(const row of a[key]){
    check(row.length===fields.length*products.length,'Invalid industry row dimensions');
    row.forEach((v,j)=>{const f=fields[j%fields.length];check(f==='QNTUNIT'?v==='KG':f.endsWith('FLAG')?v===null||[':C',':R',':E',':U','-'].includes(v):v===null||finite(v)&&v>=0,'Invalid industry value');if(v===null)m++;else if(typeof v==='string')t++;else n++;});
   }
  }
  check(n===num&&t===txt&&m===missing&&s.counts.numeric===n&&s.counts.text===t&&s.counts.missing===m,'Industry count mismatch');
 }
 for(const a of d.areas){check(!areas.has(a.code)&&(a.code==='EU27_2020'?a.kind==='aggregate':Object.hasOwn(CODES,a.code)&&a.kind==='member'),'Invalid industry area');areas.set(a.code,a);}
 return {areas,labels:d.labels,first:d.first,last:d.last,updated:d.updated,sources:d.sources};
}
export async function loadIndustry(fetcher=fetch){
 const r=await fetcher(new URL('./samples/industry.json',import.meta.url),{redirect:'error'});check(r.ok&&r.body,'Industry archive unavailable');
 const bytes=new Uint8Array(PIN.bytes),reader=r.body.getReader();let offset=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;check(offset+value.length<=bytes.length,'Industry archive exceeds pin');bytes.set(value,offset);offset+=value.length;}}finally{await reader.cancel();reader.releaseLock();}
 check(offset===PIN.bytes,'Industry size mismatch');
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');check(hash===PIN.sha256,'Industry checksum mismatch');
 return decodeIndustry(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes)));
}
function sourceRow(a,year,key,product){
 const fields=key==='sold'?SOLD:ACTUAL,products=key==='sold'?PRODUCTS:PRODUCTS.slice(0,2),j=products.indexOf(product);
 if(j<0)return null;return Object.fromEntries(fields.map((f,i)=>[f,a[key][year-2023][j*fields.length+i]]));
}
function quantity(r,k,flag=null,base=null){
 if(!r)return {value:null,raw:null,flag:null,roundingBase:null,status:'not selected in dataset'};
 const raw=r[k],f=flag?r[flag]:null;
 // Explicitly withhold confidential fields even if source unexpectedly carries a value.
 const value=r.QNTUNIT==='KG'&&finite(raw)&&f!==':C'?raw/1e9:null;
 return {value,raw:f===':C'?null:raw,flag:f,roundingBase:base?r[base]:null,status:f??(value===null?'no source value':'published, no flag')};
}
export function industryAccount(c,code,year){
 if(!c||!Number.isInteger(year)||year<c.first||year>c.last)return null;
 const a=c.areas.get(code);if(!a)return null;
 const products=Object.fromEntries(PRODUCTS.map(p=>{
  const sold=sourceRow(a,year,'sold',p),actual=sourceRow(a,year,'actual',p);
  return [p,{label:c.labels[p],sold:quantity(sold,'PRODQNT','PQNTFLAG','PQNTBASE'),actual:quantity(actual,'APRODQNT','APQNTFLAG','APQNTBASE'),
   imports:quantity(sold,'IMPQNT'),exports:quantity(sold,'EXPQNT'),soldValueEUR:sold.PVALFLAG===':C'?null:sold.PRODVAL,soldValueFlag:sold.PVALFLAG,soldValueBase:sold.PVALBASE,
   own:quantity(sold,'OWNPRODQNT','OWNQNTFLAG','OWNQNTBASE'),subcontracted:quantity(sold,'SCPRODQNT','SCQNTFLAG','SCQNTBASE')}];
 }));
 return {code,year,products,updated:c.updated,hasData:Object.values(products).some(p=>p.sold.value!==null||p.actual.value!==null)};
}
export function attachIndustry(world,c){
 const codes=new Map(Object.entries(CODES).map(([k,v])=>[v,k]));
 for(const t of world.territories.values())t.industry=codes.has(t.code)&&t.code!=='FRA'&&world.topology.byCode.get(t.code)===t.id?industryAccount(c,codes.get(t.code),world.year):null;
 return world;
}
export function clinkerExpansion(account,incrementMt){
 check(account&&finite(incrementMt)&&incrementMt>=0&&incrementMt<=100,'Invalid clinker increment');
 const base=account.products['23511100'].actual;
 if(!finite(base.value)||base.flag!==null||base.roundingBase!==null)return null;
 return {kind:'hypothetical_clinker_recipe',year:account.year,incrementMt,baselineMt:base.value,modeledMt:base.value+incrementMt,
  dryMixMt:incrementMt*RECIPE.rawMixPerTonne,thermalTWh:incrementMt*RECIPE.thermalGJPerTonne/3.6,recipe:RECIPE};
}
