// Retrospective single-vintage comparison; not a real-time forecast evaluation.
const estimate = r => r?.availability === 'present' && r.observation_kind === 'midyear_de_facto_estimate' && Number.isSafeInteger(r.value) && r.value > 0;
function int(name, x, low, high) {
  if (!Number.isInteger(x) || x < low || x > high) throw new RangeError('Invalid '+name);
}
function scores(rows, field) {
  const valid = rows.filter(r=>r.status==='evaluated');
  if (!valid.length) return {count:0,mae:null,mapePercent:null};
  let ae=0,ape=0;
  for(const r of valid){const error=Math.abs(r[field]-r.actual);ae+=error;ape+=error/r.actual;}
  const mae=ae/valid.length,mapePercent=100*ape/valid.length;
  if(!Number.isFinite(mae)||!Number.isFinite(mapePercent))throw new RangeError('Score overflow');
  return {count:valid.length,mae,mapePercent};
}
export function backtest(rows,{cutoff,trainingYears=5,horizon=5}={}) {
  int('cutoff year',cutoff,1900,2100);int('training years',trainingYears,2,30);int('horizon',horizon,1,30);
  if(cutoff-trainingYears<1900||cutoff+horizon>2100)throw new RangeError('Window exceeds supported years');
  if(!Array.isArray(rows)||rows.length>201)throw new TypeError('Expected one annual series');
  const index=new Map();
  for(const r of rows){int('row year',r?.year,1900,2100);if(index.has(r.year))throw new Error('Duplicate year');index.set(r.year,r);}
  const training=[];
  for(let y=cutoff-trainingYears;y<=cutoff;y++){
    const r=index.get(y);if(!estimate(r))throw new Error('Missing or ineligible training estimate at '+y);training.push(r.value);
  }
  const start=training[0],last=training.at(-1),logGrowth=(Math.log(last)-Math.log(start))/trainingYears;
  const compoundRate=Math.expm1(logGrowth);
  const results=[];
  for(let h=1;h<=horizon;h++){
    const year=cutoff+h,r=index.get(year),compound=last*Math.exp(logGrowth*h);
    if(!Number.isFinite(compound)||compound<=0)throw new RangeError('Projection overflow or underflow');
    const status=estimate(r)?'evaluated':!r||r.availability==='not_returned'?'not_returned':r.availability==='reported_null'?'reported_null':'ineligible';
    results.push({year,status,actual:status==='evaluated'?r.value:null,persistence:last,compound});
  }
  return {kind:'retrospective_same_vintage',model:'population-baselines-v1',cutoff,trainingStart:cutoff-trainingYears,trainingYears,horizon,compoundRate,rows:results,scores:{persistence:scores(results,'persistence'),compound:scores(results,'compound')},limitations:['Training uses only years at or before cutoff, but all values are from one retrospective data vintage.','Both baselines use the same eligible holdout estimates. Missing and forecast-flagged values are not scored.','No uncertainty, calibration of causal parameters, or real-time forecast skill is established.']};
}


/** Paired baseline comparison; retrospective evidence, not live forecast skill. */
export function baselineSkill(result){
  const a=result.scores.persistence,b=result.scores.compound;
  if(a.count!==b.count)throw new Error('Unpaired holdout');
  const skill=a.count>0&&a.mae>0?1-b.mae/a.mae:null;
  return {kind:'retrospective_same_vintage',count:a.count,baselineMAE:a.mae,modelMAE:b.mae,
    skill:Number.isFinite(skill)?skill:null,independentVerification:false,
    reason:!a.count?'no_holdout':a.mae===0?'zero_baseline_error':!Number.isFinite(skill)?'nonfinite_skill':null};
}
