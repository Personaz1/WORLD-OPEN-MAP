import {decodeEmberYearly} from './ember-yearly.mjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {decodePopulationReference} from './population-reference.mjs';
import {decodeGdpReference} from './gdp-reference.mjs';
import {decodeRealGdpReference} from './real-gdp-reference.mjs';
import {annualExtent,annualSnapshot} from './annual-state.mjs';
import {normalizeLegacyBoundaries} from './globe-geo.mjs';
const read=async p=>JSON.parse(await readFile(new URL(p,import.meta.url)));
const catalogs={population:decodePopulationReference(await read('./samples/population-reference.json')),nominalGdp:decodeGdpReference(await read('./samples/gdp-reference.json')),realGdp:decodeRealGdpReference(await read('./samples/real-gdp-reference.json'))};
const geo=normalizeLegacyBoundaries(await read('../data/ne110.countries.json'));
test('common calendar year is shared but units and vintages are separate',()=>{
  const state=annualSnapshot(geo,catalogs,2025);
  assert.equal(state.year,2025);assert.equal(state.population.matched.get('ESP').value,49355143);
  assert.equal(state.nominalGdp.matched.get('ESP').unit,'current_USD');
  assert.equal(state.realGdp.matched.get('ESP').unit,'constant_2015_USD');
  assert.equal(state.realGdp.matched.get('ESP').value,1468952188359.05);
  assert.equal(state.nominalGdp.matched.get('ESP').value,1906453309985.88);
  assert.equal(state.population.matched.get('ESP').year,2025);
});
test('union extent and missing catalogs or years never imputed',()=>{
  assert.deepEqual(annualExtent(catalogs),[1960,2025]);
  assert.deepEqual(annualExtent({...catalogs,population:{first:1900,last:2020}}),[1900,2025]);
  assert.equal(annualExtent({population:null}),null);
  const state=annualSnapshot(geo,{...catalogs,realGdp:null},1960);
  assert.equal(state.realGdp.matched.size,0);assert.equal(state.population.matched.get('ESP').value,30455000);
  assert.equal(annualSnapshot(geo,catalogs,1959).population.matched.size,0);
  assert.throws(()=>annualSnapshot(geo,catalogs,2024.5));
});

test('electricity shares the calendar year but not the source vintage',async()=>{
  const electricity=decodeEmberYearly(await read('./samples/ember-yearly.json'));
  const all={...catalogs,electricity},state=annualSnapshot(geo,all,2025);
  assert.equal(state.electricity.matched.get('ESP').value,288.315);
  assert.equal(state.electricity.matched.get('ESP').demand,275.525);
  assert.equal(state.electricity.matched.get('ESP').netImports,-12.79);
  assert.equal(state.electricity.matched.size,90);
  assert.equal(annualSnapshot(geo,all,1960).electricity.matched.size,0);
  assert.equal(annualSnapshot(geo,all,1960).population.matched.get('ESP').value,30455000);
});
