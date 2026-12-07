import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {scenarioBaseline,runTerritoryScenario} from './territory-scenario.mjs';
import {decodePopulationReference} from './population-reference.mjs';
import {decodeRealGdpReference} from './real-gdp-reference.mjs';
import {decodeEmberYearly} from './ember-yearly.mjs';
import {normalizeLegacyBoundaries} from './globe-geo.mjs';
const read=async p=>JSON.parse(await readFile(new URL(p,import.meta.url)));
const boundaries=normalizeLegacyBoundaries(await read('../data/ne110.countries.json'));
const catalogs={population:decodePopulationReference(await read('./samples/population-reference.json')),realGdp:decodeRealGdpReference(await read('./samples/real-gdp-reference.json')),electricity:decodeEmberYearly(await read('./samples/ember-yearly.json'))};
const spain=boundaries.find(f=>f.properties.iso3==='ESP').properties;
const b=scenarioBaseline(boundaries,catalogs,spain,2025);
const a={horizon:10,populationGrowth:0.005,gdpGrowth:0.02,generationGrowth:0.02,demandGrowth:0.01,newItMW:100,utilization:0.8,pue:1.2,linked:false,elasticity:0,intensityReduction:0};
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-8*Math.max(1,Math.abs(y)),x+' != '+y);
test('baseline uses real exact-year matched observations and preserves their units',()=>{
 assert.equal(b.status,'ready');assert.equal(b.population,49355143);assert.equal(b.realGdp,1468952188359.05);
 assert.equal(b.generation,288.315);assert.equal(b.demand,275.525);
 assert.equal(b.qualification,'conditional_code_match_independent_vintages');
 assert.equal(scenarioBaseline(boundaries,catalogs,spain,1960).status,'baseline_unavailable');
 assert.equal(scenarioBaseline(boundaries,catalogs,{...spain},2025).status,'no_territory');
 assert.equal(scenarioBaseline(boundaries,{},spain,2025).status,'baseline_unavailable');
 assert.equal(scenarioBaseline([...boundaries,{properties:spain}],catalogs,spain,2025).status,'baseline_unavailable');
});
test('incremental IT begins after baseline and never double counts baseline demand',()=>{
 const r=runTerritoryScenario(b,a),start=r.rows[0],end=r.rows.at(-1);
 assert.equal(r.kind,'hypothetical_scenario');assert.equal(r.rows.length,11);assert.equal(end.year,2035);
 assert.equal(start.incrementalComputeTWh,0);assert.equal(start.totalDemandTWh,b.demand);
 near(end.incrementalComputeTWh,0.84096);near(end.totalDemandTWh,b.demand*1.01**10+0.84096);
 near(end.realGdpUSD,b.realGdp*1.02**10);near(end.annualDifferenceTWh,b.generation*1.02**10-end.totalDemandTWh);
 near(r.rows.find(x=>x.year===2028).incrementalComputeTWh,0.843264);
 assert.equal(catalogs.electricity.index.get('economy:ESP').get(2025).demand,b.demand);
});
test('linked demand, independent rates and no forecast claim',()=>{
 const r=runTerritoryScenario(b,{...a,linked:true,demandGrowth:0,elasticity:1,intensityReduction:0.01,newItMW:0});
 near(r.rows.at(-1).totalDemandTWh,b.demand*(1.02*0.99)**10);
 assert.equal(r.rows[0].totalDemandTWh,b.demand);
 assert.equal(r.model,'linked-demand-v1');
 assert.throws(()=>runTerritoryScenario(b,{...a,linked:true,demandGrowth:0.01,elasticity:1}));
});
test('reject invalid horizon, capacity, rates and absent baseline',()=>{
 for(const patch of [{horizon:30},{horizon:0},{newItMW:-1},{newItMW:NaN},{pue:0.9},{populationGrowth:-1},{utilization:2}])assert.throws(()=>runTerritoryScenario(b,{...a,...patch}));
 assert.throws(()=>runTerritoryScenario({status:'baseline_unavailable'},a));
});
