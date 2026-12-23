import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {loadWaterReference,decodeWaterReference,visibleWater,searchWater} from './water-reference.mjs';
const file=new URL('./samples/water-reference.json',import.meta.url),raw=await readFile(file),c=await loadWaterReference(async u=>new Response(await readFile(u)));
test('source geometry, original classes and empty geometry retained',()=>{
 assert.equal(c.records.length,2810);assert.equal(c.classes.River,1202);assert.equal(c.classes['Lake Centerline'],253);assert.equal(c.classes.Reservoir,230);
 assert.equal(c.records.filter(x=>x.anchor===null).length,1);assert.equal(c.byId.get('river:1452').name,'Loire');assert.equal(c.byId.get('river:1452').vertices,0);
 assert.ok(searchWater(c,'Nile').some(x=>x.cls==='River'));assert.ok(searchWater(c,'Victoria').some(x=>x.kind==='lake'));
});
test('bounded independent LOD and selected feature priority',()=>{
 const rows=visibleWater(c,{rivers:true,lakes:false,maxZoom:2.1,vertexBudget:65000});
 assert.ok(rows.every(x=>x.kind==='river'&&x.minZoom<=2.1&&x.vertices>0));assert.ok(rows.reduce((s,x)=>s+x.vertices,0)<=65000);
 const r=searchWater(c,'Ebro').find(x=>x.cls==='River');assert.ok(visibleWater(c,{maxZoom:1,selected:r.id}).some(x=>x.id===r.id));
 assert.ok(visibleWater(c,{rivers:false,lakes:false}).length===0);
 const b={west:-10,east:5,south:36,north:44};assert.ok(visibleWater(c,{maxZoom:8,bounds:b}).some(x=>x.id===r.id));
});
test('checksum and coordinate validation',async()=>{
 const b=Buffer.from(raw);b[0]=0;await assert.rejects(loadWaterReference(async()=>new Response(b)),/checksum/);
 const j=JSON.parse(raw);j.records[0][8][0][0]=[0,91];assert.throws(()=>decodeWaterReference(j),/coordinate/);
});
