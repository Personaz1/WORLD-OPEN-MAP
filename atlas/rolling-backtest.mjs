import {backtest, baselineSkill} from './backtest.mjs';

// One series and one retrieved vintage. Score separately by forecast horizon.
function integer(x,min,max){return Number.isInteger(x)&&x>=min&&x<=max;}
function eligible(r){return r?.availability==='present'&&r.observation_kind==='midyear_de_facto_estimate'&&Number.isSafeInteger(r.value)&&r.value>0;}
function metrics(rows,key){
  if(!rows.length)return {count:0,mae:null,mapePercent:null};
  const mae=rows.reduce((s,r)=>s+Math.abs(r[key]-r.actual),0)/rows.length;
  const mapePercent=100*rows.reduce((s,r)=>s+Math.abs(r[key]-r.actual)/r.actual,0)/rows.length;
  if(!Number.isFinite(mae)||!Number.isFinite(mapePercent))throw new RangeError('Metric overflow');
  return {count:rows.length,mae,mapePercent};
}
export function rollingBacktest(rows,{firstCutoff,lastCutoff,trainingYears=5,horizon=5,step=1}={}){
  if(!integer(trainingYears,2,30)||!integer(horizon,1,30)||!integer(step,1,30)||!integer(firstCutoff,1900+trainingYears,2100-horizon)||!integer(lastCutoff,firstCutoff,2100-horizon))throw new RangeError('Invalid rolling window');
  if(!Array.isArray(rows)||rows.length>201)throw new TypeError('Expected one annual series');
  const index=new Map();
  for(const r of rows){if(!integer(r?.year,1900,2100)||index.has(r.year))throw new Error('Invalid or duplicate year');index.set(r.year,r);}
  const windows=[],skipped=[];
  for(let cutoff=firstCutoff;cutoff<=lastCutoff;cutoff+=step){
    const missing=[];
    for(let y=cutoff-trainingYears;y<=cutoff;y++)if(!eligible(index.get(y)))missing.push(y);
    if(missing.length){skipped.push({cutoff,reason:'ineligible_training',years:missing});continue;}
    windows.push(backtest(rows,{cutoff,trainingYears,horizon}));
  }
  const byHorizon=[];
  for(let h=1;h<=horizon;h++){
    const pairs=windows.map(w=>w.rows[h-1]).filter(r=>r.status==='evaluated');
    const persistence=metrics(pairs,'persistence'),compound=metrics(pairs,'compound');
    const skill=baselineSkill({scores:{persistence,compound}});
    byHorizon.push({horizon:h,persistence,compound,skill});
  }
  return {model:'population-rolling-baselines-v1',kind:'retrospective_same_vintage',configuration:{firstCutoff,lastCutoff,trainingYears,horizon,step},attempted:windows.length+skipped.length,windows,skipped,byHorizon,limitations:['Separate scores by forecast horizon; the same target year may occur at different horizons.','Skipped training windows remain explicit; missing holdout estimates are not scored.','Single retrospective vintage: revisions may postdate the cutoffs. No real-time forecast skill or confidence intervals.']};
}
