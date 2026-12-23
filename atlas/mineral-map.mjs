// Explicit publisher label -> ISO3 reference association for USGS MCS 2026.
// Reviewed against existing classified WDI roster; no fuzzy matching or identity merge.
export const USGS_CODES=Object.freeze(Object.fromEntries(
 'Afghanistan:AFG;Algeria:DZA;Angola:AGO;Argentina:ARG;Armenia:ARM;Australia:AUS;Austria:AUT;Azerbaijan:AZE;Bahrain:BHR;Belarus:BLR;Belgium:BEL;Bhutan:BTN;Bolivia:BOL;Botswana:BWA;Brazil:BRA;Bulgaria:BGR;Burma:MMR;Burundi:BDI;Cameroon:CMR;Canada:CAN;Chile:CHL;China:CHN;Congo (Kinshasa):COD;Cuba:CUB;Cyprus:CYP;Czechia:CZE;Côte d’Ivoire:CIV;Denmark:DNK;Ecuador:ECU;Egypt:EGY;Estonia:EST;Ethiopia:ETH;Finland:FIN;France:FRA;Gabon:GAB;Georgia:GEO;Germany:DEU;Ghana:GHA;Greece:GRC;Greenland:GRL;Guatemala:GTM;Guinea:GIN;Hungary:HUN;Iceland:ISL;India:IND;Indonesia:IDN;Iran:IRN;Ireland:IRL;Israel:ISR;Italy:ITA;Jamaica:JAM;Japan:JPN;Jordan:JOR;Kazakhstan:KAZ;Kenya:KEN;Korea, North:PRK;Korea, Republic of:KOR;Kuwait:KWT;Kyrgyzstan:KGZ;Laos:LAO;Latvia:LVA;Lesotho:LSO;Lithuania:LTU;Madagascar:MDG;Malaysia:MYS;Mali:MLI;Mauritania:MRT;Mexico:MEX;Mongolia:MNG;Morocco:MAR;Mozambique:MOZ;Namibia:NAM;Netherlands:NLD;New Caledonia:NCL;New Zealand:NZL;Nigeria:NGA;Norway:NOR;Oman:OMN;Pakistan:PAK;Papua New Guinea:PNG;Peru:PER;Philippines:PHL;Poland:POL;Portugal:PRT;Qatar:QAT;Russia:RUS;Rwanda:RWA;Saudi Arabia:SAU;Senegal:SEN;Serbia:SRB;Sierra Leone:SLE;Slovakia:SVK;South Africa:ZAF;Spain:ESP;Sri Lanka:LKA;Sweden:SWE;Syria:SYR;Tajikistan:TJK;Tanzania:TZA;Thailand:THA;Togo:TGO;Trinidad and Tobago:TTO;Tunisia:TUN;Turkey:TUR;Turkmenistan:TKM;Uganda:UGA;Ukraine:UKR;United Arab Emirates:ARE;United Kingdom:GBR;United States:USA;Uzbekistan:UZB;Venezuela:VEN;Vietnam:VNM;Zambia:ZMB;Zimbabwe:ZWE'.split(';').map(s=>s.split(':'))
));
const HOLD=new Set(['FRA','NOR','XKX']);
export const MINERAL_SCOPE='USGS publisher-name to ISO3 reference association; statistical footprint not certified. No H3 allocation.';
export function mineralMap({catalog,id,year,boundaries}){
 const group=catalog?.groups.get(id),rows=new Map(),unmapped=[],counts=new Map(),names=new Map();
 for(const f of boundaries){
  const code=f.properties?.iso3;if(typeof code!=='string'||!/^[A-Z]{3}$/.test(code))continue;
  counts.set(code,(counts.get(code)??0)+1);names.set(code,f.properties.name);
 }
 if(group)for(const r of group.rows.filter(r=>r.year===year&&!r.aggregate)){
  const code=Object.hasOwn(USGS_CODES,r.country)?USGS_CODES[r.country]:null;
  const reason=!code?'unresolved_publisher':HOLD.has(code)?'research_hold':!counts.has(code)?'no_reference_geometry':counts.get(code)!==1?'ambiguous_geometry':null;
  if(reason){unmapped.push({...r,code,reason});continue;}
  if(rows.has(code))throw Error('Ambiguous USGS publisher mapping');
  rows.set(code,{...r,code,name:names.get(code),unit:group.unit,statistic:group.statistic,detail:group.detail,commodity:group.commodity,scope:MINERAL_SCOPE});
 }
 const countsByStatus={};
 for(const r of rows.values())countsByStatus[r.status]=(countsByStatus[r.status]??0)+1;
 const max=Math.max(0,...(group?.rows??[]).filter(r=>!r.aggregate&&r.value!==null).map(r=>r.value));
 return {group,year,rows,unmapped,countsByStatus,max,total:boundaries.length,source:catalog?.source??null,sourceSha:catalog?.sourceSha??null};
}
export function mineralColor(row,max){
 if(!row)return '#53636a';
 if(row.status==='numeric'||row.status==='source_zero'){
  if(row.value===0)return '#263a43';
  const light=26+44*Math.log1p(row.value)/Math.log1p(Math.max(1,max));
  return 'hsl(39 70% '+light+'%)';
 }
 return ({withheld:'#795e96',bound:'#bd854b',range:'#bd854b',source_symbol:'#708cbb',qualitative:'#708cbb',not_available:'#53636a',inconsistent_aggregate:'#53636a'})[row.status]??'#53636a';
}
