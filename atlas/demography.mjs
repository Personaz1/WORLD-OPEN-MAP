// Local research view of Dot's global population export. No network requests.
const kinds = {publisher_economy:'annual-series.json',publisher_aggregate:'aggregates.json',unclassified:'unclassified.json'};
const files = [...Object.values(kinds),'publisher-roster.json','coverage.json'];
const hex = /^[a-f0-9]{64}$/;
const codeRE = /^[A-Z]{3}$/;
const check = (ok,msg) => {if(!ok) throw Error(msg);};
const hash = async bytes => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
async function read(file,limit,expected,size) {
  check(file && file.size<=limit && (size===undefined||file.size===size),'Missing artifact or invalid size');
  const bytes=await file.arrayBuffer();
  if(expected) check(await hash(bytes)===expected,'Checksum mismatch');
  return JSON.parse(new TextDecoder().decode(bytes));
}
export async function loadGlobal(selected) {
  const paths=new Map();
  for(const file of selected){const p=file.webkitRelativePath.split('/').slice(1).join('/');check(!paths.has(p),'Duplicate file path');paths.set(p,file);}
  const ptr=await read(paths.get('latest.json'),16384);
  check(hex.test(ptr.vintage)&&hex.test(ptr.run),'Invalid snapshot IDs');
  const base=`vintages/${ptr.vintage}/`;
  check(ptr.annual_series===base+kinds.publisher_economy,'Invalid series path');
  const p=await read(paths.get(base+`runs/${ptr.run}/provenance.json`),4*1024*1024,ptr.run);
  check(p.schema==='civilization_os_wdi_annual_provenance_v1'&&p.indicator_id==='SP.POP.TOTL'&&p.source_id==='2','Wrong provenance schema');
  check(Object.keys(p.files||{}).sort().join()===files.slice().sort().join(),'Wrong artifact set');
  const desc={};for(const name of files.slice().sort()){const e=p.files[name];check(typeof e.sha256==='string'&&hex.test(e.sha256)&&Number.isSafeInteger(e.bytes)&&e.bytes>=0,'Invalid artifact metadata');desc[name]=e.sha256;}
  check(await hash(new TextEncoder().encode(JSON.stringify(desc,null,2)+'\n'))===ptr.vintage&&p.normalized_sha256===desc[kinds.publisher_economy],'Bundle identity mismatch');
  const docs={};for(const name of files) docs[name]=await read(paths.get(base+name),32*1024*1024,desc[name],p.files[name].bytes);
  return validateGlobal(docs,p);
}
export function validateGlobal(docs,p) {
  const first=p.request.first_year,last=p.request.last_year;
  check(Number.isInteger(first)&&Number.isInteger(last)&&first>=1900&&last<=2100&&first<=last,'Invalid years');
  const roster=docs['publisher-roster.json'];check(roster.scope_source_id==='2','Invalid roster scope');
  const entries=roster.entries,index=new Map();
  for(const [code,e] of Object.entries(entries)){check(codeRE.test(code)&&e.publisher_code===code&&Object.hasOwn(kinds,e.kind),'Invalid roster member');index.set(code,new Map());}
  let total=0;
  for(const [group,name] of Object.entries(kinds)){
    const s=docs[name];check(s.schema==='civilization_os_wdi_annual_series_v1'&&s.indicator_id==='SP.POP.TOTL'&&s.source_id==='2'&&s.last_updated_as_reported===p.last_updated_as_reported,'Invalid series metadata');
    const codes=Object.keys(entries).filter(c=>entries[c].kind===group);
    check(Array.isArray(s.rows)&&s.rows.length===p.coverage_group_totals[group].observations,'Invalid row count');total+=s.rows.length;
    for(const r of s.rows){const c=r.economy_id,y=r.year,v=r.value;check(Object.hasOwn(entries,c)&&entries[c].kind===group&&Number.isInteger(y)&&y>=first&&y<=last&&!index.get(c).has(y),'Invalid or duplicate observation');
      check(r.indicator_id==='SP.POP.TOTL'&&r.source_id==='2'&&r.normalized_unit==='persons'&&(v===null||(Number.isSafeInteger(v)&&v>=0)),'Invalid observation semantics');
      check(r.availability===(v===null?'reported_null':'present')&&r.observation_kind===(v===null?'not_available':r.api_obs_status==='F'?'forecast_flagged_by_provider':'midyear_de_facto_estimate'),'Invalid observation status');index.get(c).set(y,r);
    }
    const gaps=s.requested_without_response;check(Object.keys(gaps).sort().join()===codes.sort().join(),'Invalid gap scope');
    for(const c of codes){const missing=[];for(let y=first;y<=last;y++)if(!index.get(c).has(y))missing.push(y);check(JSON.stringify(missing)===JSON.stringify(gaps[c]),'Invalid gap metadata');}
  }
  check(total===p.worldbank_total_observations,'Invalid global total');
  return {first,last,entries,index,provenance:p};
}
export function timeline(data,code){check(data.index.has(code),'Unknown economy');return Array.from({length:data.last-data.first+1},(_,i)=>data.index.get(code).get(data.first+i)||{year:data.first+i,value:null,availability:'not_returned'});}
// Break at missing years and forecast/estimate transitions; never interpolate gaps.
export function segments(rows){const out=[];let current=null;for(const r of rows){if(r.value===null){current=null;continue;}const kind=r.observation_kind;if(!current||current.kind!==kind||current.rows.at(-1).year+1!==r.year){current={kind,rows:[]};out.push(current);}current.rows.push(r);}return out;}
