import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {decodeEmberYearly,loadEmberYearly,emberJoin,electricityColor} from './ember-yearly.mjs';
import {normalizeLegacyBoundaries} from './globe-geo.mjs';
const body=await readFile(new URL('./samples/ember-yearly.json',import.meta.url)),doc=JSON.parse(body);
const geo=normalizeLegacyBoundaries(JSON.parse(await readFile(new URL('../data/ne110.countries.json',import.meta.url))));
test('full pinned archive and independent aggregate namespace',async()=>{
 const d=await loadEmberYearly(async()=>new Response(body));
 assert.equal(d.index.size,224);assert.equal(d.rowCount,6307);assert.equal(d.observationCount,72701);
 assert.equal(d.index.get('region:World').get(2025).value,31984.537);
 assert.equal(d.index.get('economy:ESP').get(2025).value,288.315);
 assert.equal(d.index.has('economy:World'),false);
});
test('real geography, missing years, no aggregate or ambiguous association',()=>{
 const d=decodeEmberYearly(doc),j=emberJoin(geo,d,2025),f=iso3=>({properties:{iso3}});
 assert.equal(j.total,177);assert.equal(j.matched.get('ESP').value,288.315);
 assert.equal(emberJoin(geo,d,1960).matched.size,0);
 const h=emberJoin([f('ESP'),f('ESP'),f('WLD'),f('FRA')],d,2025);
 assert.equal(h.matched.size,0);assert.equal(h.held.get('ESP'),'ambiguous_code');assert.equal(h.held.get('FRA'),'research_hold');
});
test('signed net imports and missing mix are preserved',()=>{
 const d=decodeEmberYearly(doc),all=[...d.index.values()].flatMap(m=>[...m.values()]);
 assert.ok(all.some(r=>r.netImports<0));assert.ok(all.some(r=>Object.values(r.mix).includes(null)));
 assert.ok(all.some(r=>Object.values(r.mix).includes(0)));
 assert.notEqual(electricityColor(0),electricityColor(null));
});
test('invalid metric, duplicate row, negative generation rejected',()=>{
 for(const mutate of [x=>x.metrics[0]='Capacity',x=>x.rows[1]=x.rows[0],x=>x.rows[0][2]=-1,x=>x.areas[0].id='invalid']){
  const d=structuredClone(doc);mutate(d);assert.throws(()=>decodeEmberYearly(d));
 }
});
test('size and integrity checks reject modified archive',async()=>{
 const b=Buffer.from(body);b[0]=32;
 await assert.rejects(loadEmberYearly(async()=>new Response(b)),/checksum/);
 await assert.rejects(loadEmberYearly(async()=>new Response(body.subarray(1))),/size mismatch/);
});
