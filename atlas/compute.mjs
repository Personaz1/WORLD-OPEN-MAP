// Historical national aggregates. Do not equate energy with computing throughput.
const kinds = Object.freeze({NLD:'grid_delivery',IRL:'metered_consumption'});
const expectedAttribution = Object.freeze({NLD:'Statistics Netherlands (CBS)',IRL:'Central Statistics Office Ireland (CSO)'});
const text = v => typeof v==='string' && v.trim().length>0;
const url = v => typeof v==='string' && v.startsWith('https://');
export function validateComputeSeries(doc) {
  const code=doc?.geography_id;
  if(!Object.hasOwn(kinds,code)||doc.geography_scheme!=='ISO3'||doc.statistic_kind!==kinds[code]||doc.unit!=='GWh'||doc.license!=='CC-BY-4.0'||doc.attribution!==expectedAttribution[code]||!url(doc.source)||!url(doc.license_url)||!text(doc.scope)||!text(doc.modified)) throw Error('Unsupported series provenance or metric');
  if(!Array.isArray(doc.observations)||!doc.observations.length||doc.observations.length>201)throw Error('Invalid observations');
  const years=new Set();
  const rows=doc.observations.map(r=>{
    if(!Number.isInteger(r.year)||r.year<1900||r.year>2100||years.has(r.year)||!(r.value===null||(Number.isFinite(r.value)&&r.value>=0))||!['provisional','not_marked_provisional','unspecified','missing'].includes(r.release_status)||(r.value===null)!==(r.release_status==='missing'))throw Error('Invalid or duplicate observation');
    years.add(r.year);return {year:r.year,value:r.value,release_status:r.release_status};
  }).sort((a,b)=>a.year-b.year);
  return {code,kind:doc.statistic_kind,unit:doc.unit,scope:doc.scope,source:doc.source,license:doc.license,licenseUrl:doc.license_url,attribution:doc.attribution,modified:doc.modified,release:doc.release??null,rows};
}
export function historicalChange(series,first,last){
  if(!Number.isInteger(first)||!Number.isInteger(last)||first>=last)throw RangeError('Invalid comparison years');
  const a=series.rows.find(r=>r.year===first),b=series.rows.find(r=>r.year===last);
  if(!a||!b||a.value===null||b.value===null||a.value===0)return null;
  const pct=100*(b.value/a.value-1);
  if(!Number.isFinite(pct))throw RangeError('Change overflow');
  return {first,last,percent:pct,provisional:a.release_status==='provisional'||b.release_status==='provisional'};
}
// Do not interpolate a missing year or join unlike scopes into a single series.
export function computeSegments(series){
  const result=[];let segment=null;
  for(const row of series.rows){
    if(row.value===null){segment=null;continue;}
    if(!segment||segment.at(-1).year+1!==row.year){segment=[];result.push(segment);}
    segment.push(row);
  }
  return result;
}
