import {test} from 'node:test';
import assert from 'node:assert/strict';
import {backtest, baselineSkill} from './backtest.mjs';
const row=(year,value,kind='midyear_de_facto_estimate',availability='present')=>({year,value,observation_kind:kind,availability});
const rows=()=>Array.from({length:11},(_,i)=>row(2000+i,100*2**i));
const options={cutoff:2005,trainingYears:5,horizon:5};
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} != ${b}`);
test('exact compound growth and shared holdout',()=>{const r=backtest(rows(),options);near(r.compoundRate,1);near(r.scores.compound.mae,0);assert.equal(r.scores.persistence.count,5);assert.equal(r.scores.compound.count,5);assert.ok(r.scores.persistence.mae>0);});
test('constant baseline',()=>{const r=backtest(rows().map(x=>({...x,value:100})),options);near(r.compoundRate,0);assert.equal(r.scores.persistence.mae,0);assert.equal(r.scores.compound.mae,0);});
test('no holdout leakage',()=>{const a=rows(),b=a.map(x=>x.year>2005?{...x,value:1}:x);const x=backtest(a,options),y=backtest(b,options);assert.equal(x.compoundRate,y.compoundRate);assert.deepEqual(x.rows.map(r=>r.compound),y.rows.map(r=>r.compound));});
test('missing and forecast holdout statuses',()=>{const s=rows().filter(r=>r.year!==2006);Object.assign(s.find(r=>r.year===2007),row(2007,null,'not_available','reported_null'));Object.assign(s.find(r=>r.year===2008),row(2008,1,'forecast_flagged_by_provider'));const r=backtest(s,options);assert.deepEqual(r.rows.map(x=>x.status),['not_returned','reported_null','ineligible','evaluated','evaluated']);assert.equal(r.scores.compound.count,2);assert.equal(r.scores.persistence.count,2);});
test('no eligible test years is not zero error',()=>{const r=backtest(rows().filter(x=>x.year<=2005),options);assert.deepEqual(r.scores.compound,{count:0,mae:null,mapePercent:null});});
test('training gap rejected',()=>assert.throws(()=>backtest(rows().filter(r=>r.year!==2003),options),/training estimate at 2003/));
test('training forecast, zero, null rejected',()=>{for(const r of [row(2003,10,'forecast_flagged_by_provider'),row(2003,0),row(2003,null,'not_available','reported_null')]){const s=rows();s[3]=r;assert.throws(()=>backtest(s,options),/training estimate/);}});
test('duplicate year rejected',()=>assert.throws(()=>backtest([...rows(),row(2003,10)],options),/Duplicate/));
test('invalid windows rejected',()=>{for(const change of [{cutoff:1900},{trainingYears:1},{horizon:31},{cutoff:2099},{cutoff:2005.5}])assert.throws(()=>backtest(rows(),{...options,...change}));});
test('declining population and input immutability',()=>{const s=rows().map(x=>({...x,value:204800/x.value}));const before=JSON.stringify(s);const r=backtest(s,options);near(r.compoundRate,-0.5);near(r.scores.compound.mae,0);assert.equal(JSON.stringify(s),before);});


test('baseline skill rewards improvement and preserves undefined scores',()=>{
  const result=baselineSkill(backtest(rows(),options));
  near(result.skill,1);
  assert.equal(result.independentVerification,false);
  const constant=baselineSkill(backtest(rows().map(x=>({...x,value:100})),options));
  assert.equal(constant.skill,null);
  assert.equal(constant.reason,'zero_baseline_error');
  const missing=baselineSkill(backtest(rows().filter(x=>x.year<=2005),options));
  assert.equal(missing.skill,null);
  assert.equal(missing.reason,'no_holdout');
});
test('baseline skill can be negative and rejects unpaired samples',()=>{
  const scores={persistence:{count:2,mae:10},compound:{count:2,mae:15}};
  assert.equal(baselineSkill({scores}).skill,-0.5);
  assert.throws(()=>baselineSkill({scores:{...scores,compound:{count:1,mae:15}}}),/Unpaired/);
});
