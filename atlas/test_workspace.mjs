import {test} from 'node:test';
import assert from 'node:assert/strict';
import {modeForLayer,modeLayer,stepYear,toolTarget} from './workspace.mjs';
test('semantic mode presets never select unavailable layers',()=>{
 assert.equal(modeForLayer('trade-imports'),'trade');
 assert.equal(modeForLayer('electricity-intensity'),'energy');
 assert.equal(modeLayer('economy',['gdp']),'gdp');
 assert.equal(modeLayer('economy',['boundaries']),null);
 assert.equal(modeLayer('trade',['trade-exports','trade-balance']),'trade-balance');
 assert.equal(modeLayer('unknown',['boundaries']),null);
});
test('calendar stepping clamps without hidden interpolation',()=>{
 assert.equal(stepYear(1960,1960,2025,-1),1960);assert.equal(stepYear(2025,1960,2025,1),2025);
 assert.equal(stepYear(2024,1960,2025,1),2025);assert.equal(stepYear(2024.5,1960,2025,1),null);
});
test('only allowlisted local analytical routes, explicit independent year semantics',()=>{
 assert.deepEqual(toolTarget('civil-graph.html',2023),{path:'civil-graph.html',title:'Civilizational graph',year:2023,href:'civil-graph.html?year=2023'});
 assert.equal(toolTarget('scenario.html',2023).year,null);
 for(const p of ['https://example.com','../index.html','civil-graph.html?year=2023','__proto__'])assert.equal(toolTarget(p,2023),null);
 assert.equal(toolTarget('electricity-pairs.html',NaN),null);
});
