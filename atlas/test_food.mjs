import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {loadFood,decodeFood,foodAccount,yieldScenario,attachFood} from './food.mjs';
import {normalizeLegacyBoundaries} from './globe-geo.mjs';
import {buildWorldTopology,buildWorldState} from './connected-world.mjs';
import {composeWorldLayers} from './world-layers.mjs';
const file=new URL('./samples/food.json',import.meta.url),raw=await readFile(file),c=await loadFood(async u=>new Response(await readFile(u)));
const a=foodAccount(c,'ESP',2023),near=(x,y)=>assert.ok(Math.abs(x-y)<1e-7,x+' != '+y);
test('source observations and rounded production identity',()=>{
 assert.equal(c.observationCount,70301);assert.equal(c.entries.size,266);
 assert.equal(a.values.production.value,11928280);assert.equal(a.values.harvested.value,5444490);assert.equal(a.values.yield.value,2190.9);
 near(a.residual,-53.141);assert.equal(a.consistent,true);near(a.irrigatedHa,3744491);
 assert.equal(foodAccount(c,'ESP',2025).hasData,false);assert.equal(foodAccount(c,'ESP',2026),null);
});
test('scenario preserves published baseline and rounding residual; no causal claims',()=>{
 const snapshot=JSON.stringify(a),r=yieldScenario(a,10);near(r.delta,1192833.3141);near(r.modeled,13121113.3141);near(r.yieldAfter,2409.99);
 assert.equal(JSON.stringify(a),snapshot);near(yieldScenario(a,0).modeled,a.values.production.value);
 assert.equal(yieldScenario({...a,consistent:false},10),null);assert.equal(yieldScenario({...a,kind:'publisher_aggregate'},10),null);
 assert.throws(()=>yieldScenario(a,51));assert.ok(yieldScenario(a,-50).modeled>=0);
});
test('source discrepancies preserved and scenario gate holds across archive',()=>{
 let rejected=0,passed=0;
 for(const code of c.entries.keys())for(let year=1960;year<=2025;year++){
  const r=foodAccount(c,code,year);
  if(r.residual!==null&&Math.abs(r.residual)>r.tolerance){assert.equal(r.consistent,false);assert.equal(yieldScenario(r,10),null);rejected++;}
  if(r.consistent&&r.kind==='publisher_economy'){assert.ok(yieldScenario(r,10));passed++;}
 }
 assert.ok(rejected>0&&passed>1000);
});
test('three independent globe channels and held geographic associations',async()=>{
 const b=normalizeLegacyBoundaries(JSON.parse(await readFile(new URL('../data/ne110.countries.json',import.meta.url))));
 const w=attachFood(buildWorldState(buildWorldTopology(b),{year:2023}),c),id=w.topology.byCode.get('ESP');
 assert.equal(w.territories.get(id).food.year,2023);
 const r=composeWorldLayers(w,{metrics:['cerealProduction','cerealYield','agriculturalLand'],selectedId:id});
 assert.equal(r.symbols.filter(s=>s.territory===id).length,3);assert.ok(r.symbols.every(s=>s.year===2023));
 const france=[...w.territories.values()].find(t=>t.code==='FRA');if(france)assert.equal(france.food,null);
});
test('pinned archive and schema reject tampering',async()=>{
 const b=Buffer.from(raw);b[0]=0;await assert.rejects(loadFood(async()=>new Response(b)),/checksum/);
 const j=JSON.parse(raw);j.series[0].values[2][0]=101;assert.throws(()=>decodeFood(j),/Invalid food observation/);
});
