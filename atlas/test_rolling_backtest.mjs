import {test} from 'node:test';
import assert from 'node:assert/strict';
import {rollingBacktest} from './rolling-backtest.mjs';
const row=(year,value)=>({year,value,availability:'present',observation_kind:'midyear_de_facto_estimate'});
const fixture=()=>Array.from({length:11},(_,i)=>row(2000+i,100*2**i));
const config={firstCutoff:2003,lastCutoff:2007,trainingYears:3,horizon:3};
test('all cutoffs evaluated and horizons separated',()=>{const r=rollingBacktest(fixture(),config);assert.equal(r.attempted,5);assert.equal(r.windows.length,5);assert.equal(r.byHorizon.length,3);assert.ok(r.byHorizon.every(h=>h.compound.count===5&&h.compound.mae<1e-8&&h.persistence.mae>0));});
test('step selects explicit cutoff years',()=>{const r=rollingBacktest(fixture(),{...config,step:2});assert.deepEqual(r.windows.map(w=>w.cutoff),[2003,2005,2007]);});
test('training gaps skip only affected windows',()=>{const r=rollingBacktest(fixture().filter(x=>x.year!==2002),config);assert.deepEqual(r.skipped.map(w=>w.cutoff),[2003,2004,2005]);assert.deepEqual(r.windows.map(w=>w.cutoff),[2006,2007]);});
test('holdout gaps shared by both models',()=>{const r=rollingBacktest(fixture().filter(x=>x.year!==2009),config);assert.deepEqual(r.byHorizon.map(x=>x.compound.count),[5,4,4]);assert.deepEqual(r.byHorizon.map(x=>x.persistence.count),[5,4,4]);});
test('zero eligible windows yields null not zero',()=>{const r=rollingBacktest([],config);assert.equal(r.skipped.length,5);assert.equal(r.windows.length,0);assert.deepEqual(r.byHorizon[0].compound,{count:0,mae:null,mapePercent:null});});
test('forecast flags rejected in training and holdout',()=>{const rows=fixture();rows[9].observation_kind='forecast_flagged_by_provider';const r=rollingBacktest(rows,config);assert.equal(r.byHorizon[1].compound.count,4);assert.equal(rollingBacktest(rows,{...config,firstCutoff:2009,lastCutoff:2009,horizon:1}).skipped.length,1);});
test('invalid ranges and duplicate years rejected',()=>{for(const cfg of [{...config,step:0},{...config,lastCutoff:2002},{...config,horizon:31}])assert.throws(()=>rollingBacktest(fixture(),cfg));assert.throws(()=>rollingBacktest([...fixture(),row(2000,1)],config));});
test('no holdout leakage per window and no mutation',()=>{const rows=fixture(),before=JSON.stringify(rows),changed=rows.map(r=>r.year>2003?{...r,value:1}:r);const a=rollingBacktest(rows,config),b=rollingBacktest(changed,config);assert.deepEqual(a.windows[0].rows.map(r=>r.compound),b.windows[0].rows.map(r=>r.compound));assert.equal(JSON.stringify(rows),before);});

test('relative skill by horizon and absent evidence',()=>{
  const r=rollingBacktest(fixture(),config);
  assert.ok(r.byHorizon.every(h=>Math.abs(h.skill.skill-1)<1e-8 && h.skill.count===h.compound.count));
  assert.ok(rollingBacktest([],config).byHorizon.every(h=>h.skill.skill===null && h.skill.reason==='no_holdout'));
  assert.ok(rollingBacktest(fixture().map(x=>({...x,value:100})),config).byHorizon.every(h=>h.skill.skill===null && h.skill.reason==='zero_baseline_error'));
});
