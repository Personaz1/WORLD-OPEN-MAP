// Dated municipal Padrón counts; municipality totals, not built-up city populations.
export const POPULATION_SOURCE=Object.freeze({
 date:'2025-01-01',metric:'Official municipal register (Padrón)',unit:'persons',
 publisher:'INE',table:'https://www.ine.es/jaxiT3/Tabla.htm?t=2856',
 retrieval:'https://inestats.es/provincias/alicante',
 legal:'https://www.boe.es/buscar/doc.php?id=BOE-A-2025-25362',
 evidence:'secondary transcription; Alicante and Elche corroborated by primary INE series; full table download not verified',accessed:'2026-12-08',audited:'2026-12-09',primarySeries:Object.freeze({alicante:'https://www.ine.es/consul/serie.do?L=0&d=true&s=DPOP466',elche:'https://www.ine.es/consul/serie.do?L=0&d=true&s=DPOP619'})
});
export const MUNICIPAL_POPULATION=Object.freeze({
 alicante:Object.freeze({code:'03014',value:366221}),
 elche:Object.freeze({code:'03065',value:245557}),
 torrevieja:Object.freeze({code:'03133',value:98533}),
 orihuela:Object.freeze({code:'03099',value:84560}),
 guardamar:Object.freeze({code:'03076',value:18564})
});
export function populationRows(data=MUNICIPAL_POPULATION){
 const codes=new Set();
 const rows=Object.entries(data).map(([id,row])=>{
  if(!/^03\d{3}$/.test(row.code)||codes.has(row.code)||!Number.isSafeInteger(row.value)||row.value<0)throw Error('Invalid municipal population');
  codes.add(row.code);return {id,...row};
 }).sort((a,b)=>b.value-a.value||a.id.localeCompare(b.id));
 return rows;
}
export function populationSummary(data=MUNICIPAL_POPULATION){
 const rows=populationRows(data),total=rows.reduce((s,r)=>s+r.value,0),max=rows[0]?.value??0;
 return {total,max,rows:rows.map(r=>({...r,share:total?r.value/total:0,relative:max?r.value/max:0}))};
}
export function populationDiameter(value,max,diameter=34){
 if(!Number.isFinite(value)||!Number.isFinite(max)||value<0||max<=0||value>max||!Number.isFinite(diameter)||diameter<=0)throw Error('Invalid population marker scale');
 return diameter*Math.sqrt(value/max);
}
export const formatPopulation=n=>new Intl.NumberFormat('en-GB').format(n);
