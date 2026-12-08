// Retrospective evaluation records, distinct from hypothetical decision journal.
const KEY='civilization-os:forecast-evaluations:v1', LIMIT=40;
const text=(x,n)=>typeof x==='string'&&x.length>0&&x.length<=n;
const integer=(x,a,b)=>Number.isInteger(x)&&x>=a&&x<=b;
const metric=x=>x===null||(Number.isFinite(x)&&x>=0);
export function validEvaluation(e){
 if(!e||e.version!==1||e.kind!=='retrospective_same_vintage'||e.model!=='population-rolling-baselines-v1'||!text(e.series,80)||!text(e.source,1000)||!text(e.vintage,300)||!integer(e.savedAt,0,Number.MAX_SAFE_INTEGER))return false;
 const c=e.configuration;
 if(!c||!integer(c.firstCutoff,1900,2100)||!integer(c.lastCutoff,c.firstCutoff,2100)||!integer(c.trainingYears,2,30)||!integer(c.horizon,1,30)||!integer(c.step,1,30)||c.firstCutoff-c.trainingYears<1900||c.lastCutoff+c.horizon>2100)return false;
 return /^[a-f0-9]{64}$/.test(e.seriesHash)&&integer(e.attempted,1,201)&&integer(e.eligible,0,e.attempted)&&Array.isArray(e.horizons)&&e.horizons.length===c.horizon&&e.horizons.every((h,i)=>{
  if(!h||h.horizon!==i+1||!integer(h.count,0,e.eligible)||!metric(h.baselineMAE)||!metric(h.modelMAE))return false;
  if(!h.count)return h.baselineMAE===null&&h.modelMAE===null&&h.skill===null;
  if(h.baselineMAE===null||h.modelMAE===null)return false;
  const expected=h.baselineMAE>0?1-h.modelMAE/h.baselineMAE:null;
  return h.skill===(Number.isFinite(expected)?expected:null);
 });
}
export async function makeEvaluation(result,{series,source,vintage,rows,savedAt=Date.now(),digest=globalThis.crypto?.subtle}){
 if(!digest)throw Error('SHA-256 unavailable');
 const bytes=new TextEncoder().encode(JSON.stringify(rows.map(r=>[r.year,r.value??null,r.availability??null,r.observation_kind??null])));
 const seriesHash=Array.from(new Uint8Array(await digest.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
 const e={version:1,kind:result.kind,model:result.model,series,source,vintage,seriesHash,savedAt,configuration:{...result.configuration},attempted:result.attempted,eligible:result.windows.length,horizons:result.byHorizon.map(h=>({horizon:h.horizon,count:h.skill.count,baselineMAE:h.skill.baselineMAE,modelMAE:h.skill.modelMAE,skill:h.skill.skill}))};
 if(!validEvaluation(e))throw Error('Invalid evaluation record');
 return e;
}
export function readEvaluations(storage){
 try{const raw=storage.getItem(KEY);if(raw===null)return [];if(raw.length>500000)throw Error('Journal too large');const v=JSON.parse(raw);if(v.version!==1||!Array.isArray(v.entries)||v.entries.length>LIMIT||!v.entries.every(validEvaluation))throw Error('Invalid journal');return v.entries;}catch(e){throw Error('Evaluation journal unavailable: '+e.message);}
}
export function saveEvaluation(storage,entry){
 if(!validEvaluation(entry))throw Error('Invalid evaluation');
 const entries=readEvaluations(storage);
 const same=e=>e.series===entry.series&&e.seriesHash===entry.seriesHash&&e.source===entry.source&&e.vintage===entry.vintage&&e.model===entry.model&&JSON.stringify(e.configuration)===JSON.stringify(entry.configuration);
 const next=[entry,...entries.filter(e=>!same(e))].slice(0,LIMIT);
 storage.setItem(KEY,JSON.stringify({version:1,entries:next}));return next;
}

/** Descriptive recommendation from one fixed evaluation, never a live forecast claim. */
export function historicalPreference(entry,horizon,{minPairs=10,minImprovement=0.05}={}){
 if(!validEvaluation(entry)||!Number.isInteger(horizon)||horizon<1||horizon>entry.configuration.horizon)throw Error('Invalid evaluation or horizon');
 if(!Number.isInteger(minPairs)||minPairs<1||!Number.isFinite(minImprovement)||minImprovement<0||minImprovement>=1)throw Error('Invalid preference policy');
 const h=entry.horizons[horizon-1];
 const base={horizon,count:h.count,skill:h.skill,minPairs,minImprovement,kind:'retrospective_same_vintage',liveValidated:false};
 if(h.count<minPairs)return {...base,preferred:null,reason:'insufficient_pairs'};
 if(h.skill===null)return {...base,preferred:null,reason:'undefined_relative_skill'};
 if(h.skill>minImprovement)return {...base,preferred:'compound',reason:'historically_lower_mae'};
 if(h.skill< -minImprovement)return {...base,preferred:'persistence',reason:'historically_lower_mae'};
 return {...base,preferred:null,reason:'small_difference'};
}
