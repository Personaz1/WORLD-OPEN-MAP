import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {loadStrategyPlaces,decodeStrategyPlaces,strategyResolution,cameraBounds,screenLonLat,visibleCells,cellAt,describeCell,cellEdges,placeLayout} from './strategy-world.mjs';
import * as h3 from '../vendor/h3-js.mjs';

const file=new URL('./samples/strategy-places.json',import.meta.url),raw=await readFile(file);
const catalog=await loadStrategyPlaces(async url=>{assert.equal(url.href,file.href);return new Response(raw);});
const madrid=catalog.records.find(p=>p.name==='Madrid'&&p.kind==='city');
const camera=(scale=1,pan=[0,0])=>({width:980,height:600,scale,pan});
const project=(c)=>([lon,lat])=>{const u=Math.min(c.width/360,c.height/180)*c.scale;return [c.width/2+lon*u+c.pan[0],c.height/2-lat*u+c.pan[1]];};
test('checksum-verified reference archive, real records, civilian filter and exact coordinate',()=>{
 assert.deepEqual(catalog.counts,{city:7295,airport:846,port:1081});
 assert.equal(catalog.records.length,9222);assert.equal(new Set(catalog.records.map(p=>p.id)).size,9222);
 assert.equal(madrid.id,'ne:1159151503');assert.deepEqual([madrid.lon,madrid.lat],[-3.685297,40.401972]);
 assert.equal(madrid.attributes.capital,true);assert.match(catalog.scope,/not historical/);
 assert.ok(catalog.records.filter(p=>p.kind==='airport').every(p=>['major','mid','small'].includes(p.attributes.class)));
 assert.ok(catalog.records.every(p=>p.source.sha256.length===64));
});
test('reject changed archives and duplicate IDs',async()=>{
 const modified=Buffer.from(raw);modified[0]=0;
 await assert.rejects(loadStrategyPlaces(async()=>new Response(modified)),/checksum/);
 const doc=JSON.parse(raw);doc.records.push(doc.records[0]);
 assert.throws(()=>decodeStrategyPlaces(doc),/Invalid place/);
});
test('six true H3 levels and complete world at coarse resolution',()=>{
 assert.deepEqual([1,2,5,12,28,65,120].map(strategyResolution),[1,2,3,4,5,6,6]);
 assert.equal(visibleCells(camera()).cells.length,842);
 for(const scale of [2,5,12,28,65,120]){
  const c=camera(scale),grid=visibleCells(c),id=cellAt(0,0,grid.res);
  assert.ok(grid.cells.includes(id));assert.ok(grid.cells.length<=10000);
  assert.ok(grid.cells.every(h3.isValidCell));
 }
});
test('projection, geographic cell selection and source object membership',()=>{
 const c=camera(28,[220,-130]),xy=[-2.1,3.8],point=project(c)(xy);
 assert.ok(screenLonLat(...point,c).every((v,i)=>Math.abs(v-xy[i])<1e-8));
 const id=cellAt(madrid.lon,madrid.lat,6),d=describeCell(id,catalog);
 assert.equal(d.res,6);assert.ok(d.records.some(p=>p.id===madrid.id));
 assert.equal(d.area_km2,h3.cellArea(id,h3.UNITS.km2));assert.equal(d.parent,h3.cellToParent(id,5));
 assert.equal(d.neighbors.length,6);assert.ok(d.counts.city>=1);
 assert.equal(describeCell(id,null).counts,null);assert.equal(cameraBounds(camera(5,[999999,0])),null);
});
test('dateline edge clipping and high latitude viewport',()=>{
 for(const lat of [-89,0,89])for(const lon of [-179.99,179.99]){
  const edges=cellEdges(cellAt(lon,lat,4));assert.ok(edges.length>=5);
  assert.ok(edges.every(([a,b])=>Math.abs(a[0]-b[0])<=180&&[...a,...b].every(Number.isFinite)&&a[0]>=-180&&a[0]<=180&&b[0]>=-180&&b[0]<=180));
 }
 const c=camera(65);const u=Math.min(c.width/360,c.height/180)*c.scale;c.pan=[-179*u,84*u];
 const grid=visibleCells(c);assert.ok(grid.cells.includes(cellAt(179,84,6)));
});
test('LOD and marker collision culling do not invent or remove underlying places',()=>{
 const c=camera(),global=placeLayout(catalog,{camera:c,project:project(c),kinds:['city','airport','port']});
 assert.ok(global.visible.length>0&&global.visible.every(p=>p.tier===0&&p.kind==='city'));
 const local=camera(65),u=Math.min(local.width/360,local.height/180)*local.scale;local.pan=[-madrid.lon*u,madrid.lat*u];
 const r=placeLayout(catalog,{camera:local,project:project(local),kinds:['city'],selected:madrid.id});
 assert.ok(r.visible.some(p=>p.id===madrid.id));assert.equal(r.eligible,r.visible.length+r.hidden);
 assert.equal(catalog.records.length,9222);
});
