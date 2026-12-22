import {test} from 'node:test';
import assert from 'node:assert/strict';
import {REGION,validateRegion,storyStep,chapterView,allocationSegments,WATER_ALLOCATION,regionalConnections,frameRegion,playbackAllowed} from './regional-story.mjs';
test('regional references are coherent and all story links resolve',()=>{assert.equal(validateRegion(),true);assert.equal(Object.keys(REGION.nodes).length,8);assert.equal(REGION.links.length,7);assert.equal(storyStep('coast',0).focus,'airport');assert.equal(storyStep('salt',1).focus,'rosa');assert.equal(storyStep('salt',2),null);});
test('rejects nonexistent endpoints and unrecognized link type',()=>{const r=structuredClone(REGION);r.links[0].b='unknown';assert.throws(()=>validateRegion(r));const s=structuredClone(REGION);s.links[0].type='measured';assert.throws(()=>validateRegion(s));});

test('chapters use geographically distinct camera views',()=>{
 assert.notDeepEqual(chapterView('coast',0),chapterView('coast',2));
 assert.deepEqual(chapterView('water',0).center,[-.80,38.085]);
 assert.equal(chapterView('water',4),null);
 for(const [id,story] of Object.entries(REGION.stories))story.steps.forEach((s,i)=>{const v=chapterView(id,i);assert.ok(v.center.every(Number.isFinite)&&v.radius>0);});
});
test('historical water allocation conserves the authorized amount without inferring delivery',()=>{
 const parts=allocationSegments();assert.equal(WATER_ALLOCATION.year,2023);assert.equal(parts.reduce((n,p)=>n+p.value,0),40);assert.deepEqual(parts.map(p=>p.share),[.5,.5]);
 assert.throws(()=>allocationSegments({...WATER_ALLOCATION,released:30}));
 assert.throws(()=>allocationSegments({...WATER_ALLOCATION,authorized:0}));
 assert.equal(storyStep('water',2).allocation,true);assert.equal(storyStep('water',2).links.length,0);
});

test('network overview includes all documented links without inventing relationships',()=>{
 const overview=storyStep('overview',0);
 assert.equal(overview.links.length,REGION.links.length);
 assert.deepEqual(frameRegion('overview',0).center,[-.715,38.17]);
 assert.deepEqual(regionalConnections('torrevieja').map(e=>[e.peer,e.direction]),[['airport','both'],['alicante','both']]);
 assert.equal(regionalConnections('mata')[0].direction,'out');
 assert.equal(regionalConnections('rosa')[0].direction,'in');
 assert.deepEqual(regionalConnections('unknown'),[]);
});
test('playback requires active visible regional view and honors reduced motion',()=>{
 const state={active:true,playing:true,visible:true,city:false,regional:true,reduced:false};
 assert.equal(playbackAllowed(state),true);
 for(const key of ['active','playing','visible','regional'])assert.equal(playbackAllowed({...state,[key]:false}),false);
 for(const key of ['city','reduced'])assert.equal(playbackAllowed({...state,[key]:true}),false);
});

import {MUNICIPAL_POPULATION,POPULATION_SOURCE,populationSummary,populationDiameter} from './regional-population.mjs';
test('municipal population snapshot is dated, disjoint and not a regional total',()=>{
 const s=populationSummary();assert.equal(s.total,813435);assert.equal(s.max,366221);assert.equal(s.rows.length,5);assert.equal(POPULATION_SOURCE.date,'2025-01-01');assert.ok(POPULATION_SOURCE.evidence.includes('secondary'));assert.ok(Math.abs(s.rows.reduce((a,r)=>a+r.share,0)-1)<1e-12);for(const r of s.rows)assert.equal(REGION.nodes[r.id].kind,'city');assert.equal(MUNICIPAL_POPULATION.airport,undefined);
 const step=storyStep('population',0);assert.equal(step.population,true);assert.deepEqual(step.links,[]);assert.ok(chapterView('population',0).radius>0);
});
test('population marker area follows counts and rejects invalid inputs',()=>{
 const a=populationDiameter(100,400),b=populationDiameter(400,400);assert.equal(b,34);assert.equal(a*a/(b*b),.25);assert.equal(populationDiameter(0,400),0);assert.throws(()=>populationDiameter(401,400));assert.throws(()=>populationDiameter(1,0));assert.throws(()=>populationSummary({x:{code:'03014',value:-1}}));assert.throws(()=>populationSummary({x:{code:'03014',value:1},y:{code:'03014',value:2}}));
});

import {HOTEL_MONTHS,hotelSeason,WATER_PEAK,waterEquivalent,scenarioWaterDemand} from './regional-season.mjs';
test('seasonal hotel data preserves missing months and measured scope',()=>{const d=hotelSeason();assert.equal(d.coverage,7);assert.equal(d.total,231422);assert.equal(d.max,46515);assert.equal(d.rows[0].meanOccupiedPlaces,null);assert.equal(d.rows[7].meanOccupiedPlaces,46515/31);assert.equal(hotelSeason(HOTEL_MONTHS,2024).rows[1].days,29);assert.throws(()=>hotelSeason([1]));assert.throws(()=>hotelSeason(Array(12).fill(-1)));assert.equal(hotelSeason(Array(12).fill(null)).max,null);});
test('water sensitivity separates observed peak and assumption-dependent estimates',()=>{assert.equal(WATER_PEAK.date,'2024-08-12');assert.equal(waterEquivalent(47000,100),470000);assert.equal(waterEquivalent(47000,200),235000);assert.equal(scenarioWaterDemand(300000,100),30000);assert.equal(scenarioWaterDemand(0,100),0);assert.throws(()=>waterEquivalent(47000,0));assert.throws(()=>scenarioWaterDemand(-1,100));assert.equal(storyStep('season',2).season,'scenario');assert.deepEqual(storyStep('season',2).links,[]);});

import {WATER_PLAN,annualWaterBudget} from './regional-water-budget.mjs';
test('annual water budget conserves product and intake; energy units are GWh',()=>{const b=annualWaterBudget({capacityHm3:120,productionHm3:120,publicHm3:20});assert.equal(b.kind,'scenario');assert.equal(b.irrigationHm3,100);assert.ok(Math.abs(b.seawaterHm3-b.brineHm3-b.productionHm3)<1e-9);assert.ok(Math.abs(b.brineHm3-146.66666666666669)<1e-9);assert.equal(b.energyGwh,480);assert.equal(WATER_PLAN.plannedCapacityHm3,120);assert.equal(storyStep('metabolism',0).budget,true);});
test('invalid budget fails closed; zero production is valid',()=>{const a={capacityHm3:80,productionHm3:80,publicHm3:20};for(const patch of [{productionHm3:81},{publicHm3:81},{recovery:0},{recovery:1.1},{energyKwhPerM3:0},{productionHm3:NaN}])assert.throws(()=>annualWaterBudget({...a,...patch}));const b=annualWaterBudget({...a,productionHm3:0,publicHm3:0});assert.equal(b.brineHm3,0);assert.equal(b.energyGwh,0);});
