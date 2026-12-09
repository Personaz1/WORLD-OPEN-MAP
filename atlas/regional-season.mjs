// Hotel nights are observations for covered establishments only, not distinct visitors.
export const HOTEL_SOURCE=Object.freeze({
 publisher:'INE EOH via Ocupación Hotelera',year:2025,accessed:'2026-12-08',
 url:'https://ocupacionhotelera.online/puntos-turisticos/torrevieja/',
 primary:'https://datos.gob.es/es/catalogo/ea0042823-pernoctaciones-de-los-viajeros-por-puntos-turisticos-y-meses-eoh-identificador-api-59876',
 status:'secondary transcription; seven published months',license:'CC BY 4.0 (secondary publisher)',audited:'2026-12-09'
});
export const WATER_PEAK=Object.freeze({
 date:'2024-08-12',waterM3:47000,approximate:true,municipalEquivalentLowerBound:460000,
 assumedLitersPerPersonDay:100,source:'https://torrevieja.es/es/noticias/2024-10-03-verano-record-torrevieja-segun-datos-consumo-agua-recogida-residuos-urbanos',published:'2024-10-03',
 status:'municipal report citing AGAMED; rounded daily supplied-water peak as reported on 3 Oct 2024'
});
export const HOTEL_MONTHS=Object.freeze([null,23083,27730,28498,30528,null,42258,46515,null,32810,null,null]);
export function hotelSeason(nights=HOTEL_MONTHS,year=2025){
 if(!Array.isArray(nights)||nights.length!==12||!Number.isInteger(year)||year<1900||year>9999)throw Error('Invalid monthly series');
 const rows=nights.map((v,i)=>{
  if(v!==null&&(!Number.isSafeInteger(v)||v<0))throw Error('Invalid nights');
  const days=new Date(Date.UTC(year,i+1,0)).getUTCDate();
  return {month:i+1,days,nights:v,meanOccupiedPlaces:v===null?null:v/days};
 });
 const available=rows.filter(r=>r.nights!==null);
 return {rows,coverage:available.length,total:available.reduce((s,r)=>s+r.nights,0),max:available.length?Math.max(...available.map(r=>r.nights)):null};
}
export function waterEquivalent(volumeM3,litersPerPersonDay){
 if(!Number.isFinite(volumeM3)||volumeM3<0||!Number.isFinite(litersPerPersonDay)||litersPerPersonDay<=0)throw Error('Invalid water assumptions');
 return volumeM3*1000/litersPerPersonDay;
}
export function scenarioWaterDemand(equivalentPeople,litersPerPersonDay){
 if(!Number.isFinite(equivalentPeople)||equivalentPeople<0||!Number.isFinite(litersPerPersonDay)||litersPerPersonDay<=0)throw Error('Invalid demand assumptions');
 return equivalentPeople*litersPerPersonDay/1000;
}
