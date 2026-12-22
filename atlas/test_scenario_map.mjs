import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {scenarioMapRows,scenarioMapColor,SCENARIO_METRICS} from './scenario-map.mjs';
import {scenarioBaseline,runTerritoryScenario} from './territory-scenario.mjs';
import {decodePopulationReference} from './population-reference.mjs';
import {decodeRealGdpReference} from './real-gdp-reference.mjs';
import {decodeEmberYearly} from './ember-yearly.mjs';
import {normalizeLegacyBoundaries} from './globe-geo.mjs';
const read=async p=>JSON.parse(await readFile(new URL(p,import.meta.url)));
const geo=normalizeLegacyBoundaries(await read('../data/ne110.countries.json'));
const catalogs={population:decodePopulationReference(await read('./samples/population-reference.json')),realGdp:decodeRealGdpReference(await read('./samples/real-gdp-reference.json')),electricity:decodeEmberYearly(await read('./samples/ember-yearly.json'))};
const selected=geo.find(f=>f.properties.iso3==='ESP').properties;
const b=scenarioBaseline(geo,catalogs,selected,2025),a={horizon:10,populationGrowth:0.005,gdpGrowth:0.02,generationGrowth:0.02,demandGrowth:0.01,newItMW:100,utilization:0.8,pue:1.2,linked:false,elasticity:0,intensityReduction:0};
const result=runTerritoryScenario(b,a);
test('only one modeled territory, exact year and typed metric',()=>{
 assert.equal(Object.keys(SCENARIO_METRICS).length,6);
 const rows=scenarioMapRows(result,geo,selected,2035,'gdp');
 assert.equal(rows.size,1);assert.equal(rows.has('USA'),false);
 assert.equal(rows.get('ESP').value,result.rows.at(-1).realGdpIndex);
 assert.equal(rows.get('ESP').kind,'hypothetical_scenario');
 assert.equal(scenarioMapRows(result,geo,selected,2025,'compute').get('ESP').value,0);
 assert.equal(scenarioMapRows(result,geo,selected,2035,'compute').get('ESP').value,0.84096);
 assert.equal(catalogs.electricity.index.get('economy:ESP').get(2025).demand,275.525);
});
test('unknown year, invalid identity, duplicate code and absent metric are unmodeled',()=>{
 for(const [g,s,y,m] of [[geo,selected,2036,'gdp'],[geo,selected,2024,'gdp'],[geo,{...selected},2025,'gdp'],[geo,geo.find(f=>f.properties.iso3==='USA').properties,2025,'gdp'],[[...geo,{properties:selected}],selected,2025,'gdp'],[geo,selected,2025,'other']])assert.equal(scenarioMapRows(result,g,s,y,m).size,0);
 assert.equal(scenarioMapRows(null,geo,selected,2025,'gdp').size,0);
});
test('distinct signed, zero, baseline and unmodeled colors',()=>{
 assert.notEqual(scenarioMapColor(-10,'balance'),scenarioMapColor(10,'balance'));
 assert.notEqual(scenarioMapColor(0,'balance'),scenarioMapColor(null,'balance'));
 assert.notEqual(scenarioMapColor(100,'gdp'),scenarioMapColor(120,'gdp'));
 assert.notEqual(scenarioMapColor(100,'gdp'),scenarioMapColor(undefined,'gdp'));
 assert.equal(scenarioMapColor(NaN,'gdp'),scenarioMapColor(null,'gdp'));
});
