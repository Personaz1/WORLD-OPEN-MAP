import {test} from 'node:test';
import assert from 'node:assert/strict';
import {simulate} from './scenario-engine.mjs';
function fixture(){return {startYear:2023,years:3,base:{populationPersons:1e6,realGdpIndex:100,generationTWh:10,otherDemandTWh:8,itCapacityMW:100},growth:{populationPersons:0.01,realGdpIndex:0.02,generationTWh:0.03,otherDemandTWh:0,itCapacityMW:0.1},utilization:0.8,pue:1.2};}
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} != ${b}`);
test('base year uses no growth and explicit compute addition',()=>{const r=simulate(fixture());assert.equal(r.kind,'hypothetical_scenario');assert.equal(r.rows.length,3);close(r.rows[0].computeDemandTWh,0.84096);close(r.rows[0].totalDemandTWh,8.84096);close(r.rows[0].annualDifferenceTWh,1.15904);assert.equal(r.rows[0].realGdpPerPersonIndex,100);});
test('independent compound growth and GDP per person',()=>{const r=simulate(fixture()).rows[2];close(r.populationPersons,1e6*1.01**2);close(r.realGdpIndex,100*1.02**2);close(r.realGdpPerPersonIndex,100*(1.02/1.01)**2);close(r.itCapacityMW,121);});
test('leap year compute accounting',()=>{const r=simulate(fixture()).rows[1];close(r.computeDemandTWh,110*0.8*1.2*8784/1e6);});
test('zero compute demand is valid',()=>{const s=fixture();s.utilization=0;assert.equal(simulate(s).rows[0].computeDemandTWh,0);});
test('negative annual difference remains negative',()=>{const s=fixture();s.base.generationTWh=0;close(simulate(s).rows[0].annualDifferenceTWh,-8.84096);});
test('missing or extra assumptions rejected',()=>{const s=fixture();delete s.base.otherDemandTWh;assert.throws(()=>simulate(s));const q=fixture();q.base.totalDemandTWh=8;assert.throws(()=>simulate(q));});
test('invalid growth, horizon and baseline rejected',()=>{for(const modify of [s=>s.growth.populationPersons=-1,s=>s.growth.generationTWh=-1.1,s=>s.years=31,s=>s.startYear=2099,s=>s.base.realGdpIndex=99,s=>s.base.populationPersons=0,s=>s.pue=0.9,s=>s.utilization=NaN]){const s=fixture();modify(s);assert.throws(()=>simulate(s));}});
test('overflow rejected',()=>{const s=fixture();s.base.generationTWh=Number.MAX_VALUE;assert.throws(()=>simulate(s));});
test('determinism and input not mutated',()=>{const s=fixture(),before=JSON.stringify(s);assert.deepEqual(simulate(s),simulate(s));assert.equal(JSON.stringify(s),before);});
