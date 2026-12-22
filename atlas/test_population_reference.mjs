import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {decodePopulationReference,loadPopulationReference} from './population-reference.mjs';
import {timeline} from './demography.mjs';
import {backtest} from './backtest.mjs';
import {rollingBacktest} from './rolling-backtest.mjs';

const file=new URL('./samples/population-reference.json',import.meta.url);
const body=await readFile(file),doc=JSON.parse(body);
const fetchLocal=async()=>new Response(body);
test('pinned full archive checksum, coverage and exact source values',async()=>{
  const d=await loadPopulationReference(fetchLocal);
  assert.equal(d.index.size,265);assert.equal(d.observationCount,17460);
  assert.equal(d.entries.WLD.kind,'publisher_aggregate');assert.equal(d.entries.ESP.kind,'publisher_economy');
  assert.equal(d.index.has('INX'),false);
  assert.equal([...d.index.values()].reduce((s,v)=>s+66-v.size,0),30);
  assert.equal(timeline(d,'ESP').at(-1).value,49355143);
  assert.equal(timeline(d,'WLD').at(-1).value,8215424893);
  assert.equal(timeline(d,'ESP').at(-1).api_obs_status,null);
});
test('all five real historical series can run fixed and rolling checks',()=>{
  const d=decodePopulationReference(doc);
  for(const code of ['ESP','WLD','USA','IND','CHN']){
    const rows=timeline(d,code),b=backtest(rows,{cutoff:2020,trainingYears:5,horizon:5});
    const r=rollingBacktest(rows,{firstCutoff:1965,lastCutoff:2020,trainingYears:5,horizon:5});
    assert.equal(b.scores.compound.count,5);assert.equal(r.byHorizon[4].compound.count,56);
    assert.ok(Number.isFinite(b.scores.compound.mapePercent));
  }
});
test('malformed structure is rejected',()=>{
  for(const mutate of [x=>x.series[0].values[0]=-1,x=>x.series[0].values[0]=null,x=>x.series[1].code=x.series[0].code,x=>x.source_git_blob='bad',x=>x.series[0].kind='unknown']){
    const d=structuredClone(doc);mutate(d);assert.throws(()=>decodePopulationReference(d));
  }
});
test('changed bytes and wrong response size rejected',async()=>{
  const corrupt=Buffer.from(body);corrupt[0]=32;
  await assert.rejects(loadPopulationReference(async()=>new Response(corrupt)),/checksum/);
  await assert.rejects(loadPopulationReference(async()=>new Response(body.subarray(1))),/size mismatch/);
  await assert.rejects(loadPopulationReference(async()=>new Response(null,{status:404})),/unavailable/);
});
