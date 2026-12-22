import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {territoryAnchor,strategicTokens,layoutTokens,STRATEGY_METRICS} from './strategy-map.mjs';
import {containsFeature,normalizeLegacyBoundaries} from './globe-geo.mjs';
import {annualSnapshot} from './annual-state.mjs';
import {decodePopulationReference} from './population-reference.mjs';
import {decodeRealGdpReference} from './real-gdp-reference.mjs';
import {decodeEmberYearly} from './ember-yearly.mjs';
import {decodeTrade} from './wdi-trade.mjs';
const read=async p=>JSON.parse(await readFile(new URL(p,import.meta.url)));
const boundaries=normalizeLegacyBoundaries(await read('../data/ne110.countries.json'));
const catalogs={population:decodePopulationReference(await read('./samples/population-reference.json')),realGdp:decodeRealGdpReference(await read('./samples/real-gdp-reference.json')),electricity:decodeEmberYearly(await read('./samples/ember-yearly.json')),trade:decodeTrade(await read('./samples/wdi-trade.json'))};
const run=(metric,year)=>strategicTokens({boundaries,state:annualSnapshot(boundaries,catalogs,year),metric});
test('label anchors are interior and deterministic for actual reference geography',()=>{
 for(const f of boundaries){const p=territoryAnchor(f);assert.ok(p, f.properties.name);assert.ok(containsFeature(f,...p),f.properties.name);assert.deepEqual(territoryAnchor(f),p);}
});
test('tokens retain real totals, periods and units without mutating state',()=>{
 const p=run('population',2025).find(t=>t.code==='ESP');assert.equal(p.value,49355143);assert.equal(p.unit,'persons');assert.equal(p.kind,'publisher_estimate');
 assert.equal(run('economy',2025).find(t=>t.code==='ESP').value,1468952188359.05);
 assert.equal(run('energy',2025).find(t=>t.code==='ESP').value,288.315);
 assert.equal(run('energy',1960).find(t=>t.code==='ESP').value,null);
 assert.equal(run('trade',2024).find(t=>t.code==='USA').kind,'derived_difference');
 assert.ok(run('trade',2024).find(t=>t.code==='USA').value<0);
});
test('collision priority keeps selection and does not change underlying values',()=>{
 const tokens=run('population',2025),a=tokens.find(t=>t.code==='ESP'),b=tokens.find(t=>t.code==='IND');
 const result=layoutTokens([a,b],()=>[50,50],100,100,a.feature.properties);
 assert.equal(result.visible.length,1);assert.equal(result.visible[0].code,'ESP');assert.equal(result.culled,1);
 assert.equal(layoutTokens([a,b],()=>[50,50],100,100,null).visible[0].code,'IND');
 assert.equal(layoutTokens([a],()=>[-1,50],100,100,null).visible.length,0);
});
test('held, zero and missing remain distinct',()=>{
 const feature={properties:{iso3:'ESP'},geometry:{type:'Polygon',coordinates:[[[0,0],[4,0],[4,4],[0,4],[0,0]]]}};
 const state={year:2025,trade:{matched:new Map([['ESP',{balance:0}]]),held:new Map()}};
 assert.equal(strategicTokens({boundaries:[feature],state,metric:'trade'})[0].value,0);
 state.trade.matched.clear();state.trade.held.set('ESP','research_hold');
 const t=strategicTokens({boundaries:[feature],state,metric:'trade'})[0];assert.equal(t.value,null);assert.equal(t.status,'research_hold');
 assert.throws(()=>strategicTokens({boundaries:[],state,metric:'constructor'}));
 assert.equal(Object.keys(STRATEGY_METRICS).length,4);
});
