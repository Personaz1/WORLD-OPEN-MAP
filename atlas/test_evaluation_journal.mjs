import {test} from 'node:test';
import assert from 'node:assert/strict';
import {webcrypto} from 'node:crypto';
import {rollingBacktest} from './rolling-backtest.mjs';
import {makeEvaluation,validEvaluation,readEvaluations,saveEvaluation,historicalPreference} from './evaluation-journal.mjs';
const rows=Array.from({length:11},(_,i)=>({year:2000+i,value:100+i,availability:'present',observation_kind:'midyear_de_facto_estimate'}));
const config={firstCutoff:2003,lastCutoff:2007,trainingYears:3,horizon:3};
const record=(rs=rows)=>makeEvaluation(rollingBacktest(rs,config),{series:'ESP',source:'WDI fixture',vintage:'test',rows:rs,digest:webcrypto.subtle});
const storage=()=>{let raw=null;return {getItem:()=>raw,setItem:(k,v)=>{raw=v;}}};
test('record is traceable, deduplicated and survives read',async()=>{const s=storage(),e=await record();assert.ok(validEvaluation(e));saveEvaluation(s,e);saveEvaluation(s,{...e,savedAt:e.savedAt+1});assert.equal(readEvaluations(s).length,1);const changed=await record(rows.map(r=>({...r,value:r.value+1})));assert.notEqual(changed.seriesHash,e.seriesHash);saveEvaluation(s,changed);assert.equal(readEvaluations(s).length,2);});
test('rejects tampered score and hypothetical outcome',async()=>{const e=await record();assert.ok(!validEvaluation({...e,kind:'scenario'}));e.horizons[0].skill=99;assert.ok(!validEvaluation(e));});
test('corrupt storage does not silently overwrite evidence',async()=>{const s=storage();s.setItem('ignored','bad json');assert.throws(()=>readEvaluations(s));assert.throws(()=>saveEvaluation(s,{version:1}));});
test('missing evidence remains null',async()=>{const e=await record([]);assert.ok(e.horizons.every(h=>h.count===0&&h.skill===null));});

test('historical preference abstains on small sample and does not claim live validation',async()=>{
 const e=await record();
 const p=historicalPreference(e,1);
 assert.equal(p.preferred,null);assert.equal(p.reason,'insufficient_pairs');assert.equal(p.liveValidated,false);
});
test('historical preference uses paired error and a margin without pooling experiments',async()=>{
 const e=await record(),h=e.horizons[0];
 for(const [skill,preferred] of [[0.5,'compound'],[-0.5,'persistence'],[0.01,null]]){
  const modified={...e,horizons:[{...h,baselineMAE:100,modelMAE:100*(1-skill),skill:1-(100*(1-skill))/100},...e.horizons.slice(1)]};
  assert.equal(historicalPreference(modified,1,{minPairs:1}).preferred,preferred);
 }
 assert.throws(()=>historicalPreference(e,0));
});
