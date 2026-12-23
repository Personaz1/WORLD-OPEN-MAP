import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {loadIndustry,decodeIndustry,industryAccount,clinkerExpansion,attachIndustry} from './industry.mjs';
import {normalizeLegacyBoundaries} from './globe-geo.mjs';
import {buildWorldTopology,buildWorldState} from './connected-world.mjs';
import {composeWorldLayers} from './world-layers.mjs';
const file=new URL('./samples/industry.json',import.meta.url),raw=await readFile(file),c=await loadIndustry(async u=>new Response(await readFile(u)));
const a=industryAccount(c,'ES',2023),near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8);
test('publisher units and actual versus sold quantity remain distinct',()=>{
 assert.equal(c.areas.size,28);assert.equal(c.sources.sold.counts.numeric,1842);assert.equal(c.sources.actual.counts.numeric,83);
 const r=a.products['23511100'];near(r.actual.value,15.510971);near(r.sold.value,4.065492);
 near(a.products['23511210'].sold.value,18.127426);assert.equal(a.products['23511210'].actual.value,null);
 assert.equal(a.products['24102110'].sold.value,null);assert.equal(industryAccount(c,'ES',2025),null);
 assert.equal(industryAccount(c,'USA',2023),null);
});
test('confidential and missing observations stay unavailable',()=>{
 let confidential=0;
 for(const code of c.areas.keys())for(const year of [2023,2024])for(const p of Object.values(industryAccount(c,code,year).products))for(const r of [p.actual,p.sold,p.own,p.subcontracted])if(r.flag===':C'){assert.equal(r.value,null);assert.equal(r.raw,null);confidential++;}
 assert.ok(confidential>0);
});
test('hypothetical recipe is incremental, keeps observations and provenance',()=>{
 const snapshot=JSON.stringify(a),r=clinkerExpansion(a,1);near(r.modeledMt,16.510971);near(r.dryMixMt,1.57);near(r.thermalTWh,1);
 assert.equal(JSON.stringify(a),snapshot);assert.ok(r.recipe.rawMixSource);assert.ok(r.recipe.thermalSource);
 const changed=structuredClone(a);changed.products['23511100'].actual.flag=':R';assert.equal(clinkerExpansion(changed,1),null);
 assert.throws(()=>clinkerExpansion(a,-1));
});
test('independent globe symbols compose with existing world topology',async()=>{
 const b=normalizeLegacyBoundaries(JSON.parse(await readFile(new URL('../data/ne110.countries.json',import.meta.url))));
 const w=attachIndustry(buildWorldState(buildWorldTopology(b),{year:2023}),c),id=w.topology.byCode.get('ESP');
 assert.equal(w.territories.get(w.topology.byCode.get('USA')).industry,null);
 const r=composeWorldLayers(w,{metrics:['clinkerOutput','cementSold'],selectedId:id});
 assert.equal(r.symbols.filter(s=>s.territory===id).length,2);
});
test('checksum and unit schema reject changed archives',async()=>{
 const bad=Buffer.from(raw);bad[0]=0;await assert.rejects(loadIndustry(async()=>new Response(bad)),/checksum/);
 const j=JSON.parse(raw);j.areas[0].sold[0][6]='L';assert.throws(()=>decodeIndustry(j),/Invalid industry value/);
});
