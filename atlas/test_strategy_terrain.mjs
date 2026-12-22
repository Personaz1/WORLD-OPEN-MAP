import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {loadStrategyTerrain,decodeStrategyTerrain,sampleTerrain,describeTerrainCell,terrainColor,terrainLegend,createTerrainRaster,drawTerrainRaster} from './strategy-terrain.mjs';
import {cellAt} from './strategy-world.mjs';

const file=new URL('./samples/strategy-terrain.json',import.meta.url),raw=await readFile(file);
const catalog=await loadStrategyTerrain(async url=>{assert.equal(url.href,file.href);return new Response(raw);});
test('source rasters preserve the verified grids, ranges and actual Madrid samples',()=>{
 const dem=catalog.elevation.metadata;
 assert.equal(dem.width*dem.height,1038961);assert.equal(dem.step,.25);
 assert.equal(dem.minimum,-10750);assert.equal(dem.maximum,6407);
 for(const key of ['vegetation','cultivation'])assert.equal(catalog[key].metadata.width*catalog[key].metadata.height,64800);
 const xy=[-3.685297,40.401972],z=sampleTerrain(catalog,'elevation',...xy);
 assert.equal(z.value,663);assert.deepEqual(z.coordinate,[-3.75,40.5]);assert.equal(z.unit,'m');
 const v=sampleTerrain(catalog,'vegetation',...xy),c=sampleTerrain(catalog,'cultivation',...xy);
 assert.equal(v.value,13);assert.equal(v.label,'Evergreen sclerophyll woodland');
 assert.equal(c.value,4);assert.match(c.label,/75% cultivated/);assert.deepEqual(c.coordinate,[-3.5,40.5]);
 assert.match(c.scope,/1983/);assert.equal(c.unit,'categorical_percent_class');
});
test('ocean/mask is not zero, negative altitude and real zero categories remain separate',()=>{
 assert.equal(sampleTerrain(catalog,'elevation',0,0).value,-4935);
 const v=sampleTerrain(catalog,'vegetation',0,0);
 assert.equal(v.value,null);assert.equal(v.raw,254);assert.equal(v.status,'source_ocean_or_mask');
 const fake={cultivation:{metadata:catalog.cultivation.metadata,read:()=>1}};
 assert.match(sampleTerrain(fake,'cultivation',0,0).label,/^0%/);
 assert.equal(sampleTerrain(fake,'cultivation',0,0).value,1);
 assert.notEqual(terrainColor('elevation',255),terrainColor('elevation',null));
 assert.equal(terrainColor('elevation',254),terrainColor('elevation',255));
 assert.notEqual(terrainColor('vegetation',254),terrainColor('vegetation',255));
});
test('source samples are not hex averages; R6 membership is explicit',()=>{
 const id=cellAt(-3.685297,40.401972,6),d=describeTerrainCell(catalog,id);
 for(const sample of Object.values(d)){
  assert.equal(sample.center_inside_selected_hex,cellAt(...sample.coordinate,6)===id);
  assert.ok(sample.method.includes('source'));assert.ok(sample.source_sha256.length===64);
 }
 assert.equal(describeTerrainCell(null,id).elevation,null);
 assert.throws(()=>describeTerrainCell(catalog,'bad'));
 assert.throws(()=>sampleTerrain(catalog,'elevation',181,0));
});
test('exact boundaries and both poles are queryable without out-of-range indices',()=>{
 for(const key of ['elevation','vegetation','cultivation'])
  for(const lon of [-180,180])for(const lat of [-90,90])assert.ok(sampleTerrain(catalog,key,lon,lat));
 assert.deepEqual(sampleTerrain(catalog,'elevation',180,90).coordinate,[180,90]);
 assert.deepEqual(sampleTerrain(catalog,'vegetation',-180,-90).coordinate,[-179.5,-89.5]);
});
test('changed archive, wrong metadata and altered bytes fail closed',async()=>{
 const changed=Buffer.from(raw);changed[0]=0;
 await assert.rejects(loadStrategyTerrain(async()=>new Response(changed)),/checksum/);
 const doc=JSON.parse(raw);doc.vegetation.step=.5;
 await assert.rejects(decodeStrategyTerrain(doc),/grid/);
 doc.vegetation.step=1;doc.vegetation.base64='A'+doc.vegetation.base64.slice(1);
 await assert.rejects(decodeStrategyTerrain(doc),/checksum/);
});
test('palette and source raster orientation are deterministic; no smoothing',()=>{
 const m={width:2,height:2,step:1,origin_lon:-179.5,origin_lat:-89.5};
 const layer={metadata:m,read:i=>[1,2,4,5][i]};let pixels;
 const doc={createElement:()=>({getContext:()=>({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData:i=>pixels=i.data})})};
 const r=createTerrainRaster(doc,{cultivation:layer},'cultivation');
 const rgb=color=>[1,3,5].map(i=>parseInt(color.slice(i,i+2),16));
 assert.deepEqual([...pixels.slice(0,3)],rgb(terrainColor('cultivation',4)));
 assert.deepEqual([...pixels.slice(8,11)],rgb(terrainColor('cultivation',1)));
 assert.equal(r.west,-180);assert.equal(r.north,-88);
 const calls=[],ctx={save(){},restore(){},drawImage(...args){calls.push(args);assert.equal(this.imageSmoothingEnabled,false);}};
 assert.equal(drawTerrainRaster(ctx,r,{width:360,height:180,scale:1,pan:[0,0]},([x,y])=>[x+180,90-y]),true);
 assert.equal(calls.length,1);
 assert.equal(terrainLegend('cultivation').length,7);
});
