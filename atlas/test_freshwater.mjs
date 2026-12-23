import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {loadFreshwater,decodeFreshwater,freshwaterAccount,waterSaving,attachFreshwater} from './freshwater.mjs';
import {normalizeLegacyBoundaries} from './globe-geo.mjs';
import {buildWorldTopology,buildWorldState} from './connected-world.mjs';
import {composeWorldLayers} from './world-layers.mjs';
const file=new URL('./samples/freshwater.json',import.meta.url),raw=await readFile(file),c=await loadFreshwater(async u=>new Response(await readFile(u)));
const a=freshwaterAccount(c,'ESP',2022),near=(x,y)=>assert.ok(Math.abs(x-y)<1e-8);
test('global archive preserves exact year, units and source values',()=>{
 assert.equal(c.observationCount,45160);assert.equal(c.entries.size,266);
 assert.equal(a.values.resources.value,111.2);assert.equal(a.values.withdrawals.value,29.02);assert.equal(a.values.stress.value,43.25403923);
 near(a.sectors.agriculture,18.96);near(a.sectors.domestic,4.56);near(a.sectors.industry,5.5);
 assert.equal(freshwaterAccount(c,'ESP',2023).hasData,false);assert.equal(freshwaterAccount(c,'ESP',2026),null);
});
test('source outliers retained, inconsistent sector allocations withheld',()=>{
 let stress=0,bad=0;
 for(const code of c.entries.keys())for(let year=1960;year<=2025;year++){
  const r=freshwaterAccount(c,code,year);
  if(r.values.stress.value>100)stress++;
  if(['agriculture','domestic','industry'].some(k=>r.values[k].value>100)){
   bad++;assert.equal(r.consistent,false);assert.equal(r.sectors.agriculture,null);assert.equal(waterSaving(r,'agriculture',10),null);
  }
 }
 assert.ok(stress>0&&bad>0);
});
test('hypothetical withdrawal accounting, no mutation or stress inference',()=>{
 const snapshot=JSON.stringify(a),r=waterSaving(a,'agriculture',10);
 near(r.saved,1.896);near(r.totalAfter,27.124);near(r.sectorAfter,17.064);
 assert.equal(r.stress,undefined);assert.equal(JSON.stringify(a),snapshot);
 assert.throws(()=>waterSaving(a,'industry',101));
});
test('same geographic identity, separate source year and layer units',async()=>{
 const b=normalizeLegacyBoundaries(JSON.parse(await readFile(new URL('../data/ne110.countries.json',import.meta.url))));
 const w=attachFreshwater(buildWorldState(buildWorldTopology(b),{year:2022}),c),id=w.topology.byCode.get('ESP');
 assert.equal(w.territories.get(id).freshwater.year,2022);
 const r=composeWorldLayers(w,{metrics:['waterWithdrawal','waterStress'],selectedId:id});
 assert.equal(r.symbols.filter(s=>s.territory===id).length,2);
 assert.ok(r.symbols.every(s=>s.year===2022));
 const france=[...w.territories.values()].find(t=>t.code==='FRA');if(france)assert.equal(france.freshwater,null);
});
test('checksum and schema reject tampering',async()=>{
 const b=Buffer.from(raw);b[0]=0;await assert.rejects(loadFreshwater(async()=>new Response(b)),/checksum/);
 const j=JSON.parse(raw);j.series[0].values[0][0]=-1;assert.throws(()=>decodeFreshwater(j),/Invalid freshwater observation/);
});
