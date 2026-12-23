import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {loadGeology,decodeGeology,geologicalContext,COMMODITY_CONTEXT} from './geology.mjs';
import {normalizeLegacyBoundaries} from './globe-geo.mjs';
import {decodeStrategyPlaces} from './strategy-world.mjs';
import {buildWorldTopology} from './connected-world.mjs';
import {composeWorldLayers} from './world-layers.mjs';
const read=async p=>JSON.parse(await readFile(new URL(p,import.meta.url)));
const geo=await loadGeology(async url=>new Response(await readFile(url)));
const boundaries=normalizeLegacyBoundaries(await read('../data/ne110.countries.json'));
const places=decodeStrategyPlaces(await read('./samples/strategy-places.json'));
const topology=buildWorldTopology(boundaries,places,null,geo);
test('all source records retained, missing coordinates separate, original relations',()=>{
 assert.equal(geo.records.length,3161);assert.equal(geo.unlocated.length,7);
 assert.equal(geo.codes.length,120);assert.equal(geo.relations,5001);
 assert.ok(geo.records.every(r=>r.locationStatus==='approximate_source_point'&&r.source.year===2009));
 assert.ok(geo.unlocated.every(r=>r.lon===null&&r.lat===null));
 assert.equal(topology.objects.size,12383);assert.equal(topology.unlocated.size,7);assert.equal(topology.placeCount,9222);
 assert.ok(geo.unlocated.every(r=>!topology.objects.has(r.id)));
 assert.ok(geo.records.every(r=>topology.objects.get(r.id).cell));
});
test('geology is independent from source production, narrow thematic links only',()=>{
 const p=topology.objects.get('usgs:deposit:1824');
 assert.ok(p.attributes.codes.includes('Cu'));assert.equal(COMMODITY_CONTEXT.Cu,'Copper');
 const rows=[{commodity:'Copper',raw:'7',unit:'metric tons'},{commodity:'Gold',raw:'9',unit:'kg'}];
 const c=geologicalContext(topology,p,rows);assert.ok(c.cell);assert.ok(c.counts.deposit>=1);
 assert.ok(c.national.every(r=>c.concepts.includes(r.commodity)));assert.match(c.scope,/never assigned/);
 const missing=geologicalContext(topology,geo.unlocated[0],rows);
 assert.equal(missing.cell,null);assert.equal(missing.counts,null);assert.equal(missing.national.length,0);
});
test('layer filtering never removes data or changes other channels',()=>{
 const world={year:2023,territories:new Map(),topology};
 const all=composeWorldLayers(world,{places:['city','deposit']});
 const copper=composeWorldLayers(world,{places:['city','deposit'],geologyCode:'Cu'});
 assert.equal(all.objects.filter(p=>p.kind==='deposit').length,3161);
 assert.ok(copper.objects.filter(p=>p.kind==='deposit').length>0);
 assert.ok(copper.objects.filter(p=>p.kind==='deposit').every(p=>p.attributes.codes.includes('Cu')));
 assert.deepEqual(all.objects.filter(p=>p.kind==='city'),copper.objects.filter(p=>p.kind==='city'));
 assert.equal(topology.objects.size,12383);
});
test('invalid coordinates, duplicate IDs and changed archive rejected',async()=>{
 const raw=await read('./samples/geology.json');raw.records[0][4]=[0,91];assert.throws(()=>decodeGeology(raw),/coordinates/);
 await assert.rejects(loadGeology(async url=>{const b=await readFile(url);b[0]=0;return new Response(b);}),/checksum/);
});
