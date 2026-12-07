import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {loadDevelopment,decodeDevelopment,developmentForTerritory,attachDevelopment,loadInventory,searchInventory,decodeInventory} from './development.mjs';
import {composeWorldLayers} from './world-layers.mjs';
const fetcher=async url=>new Response(await readFile(url));
const dev=await loadDevelopment(fetcher),inv=await loadInventory(fetcher);
const t={id:'spain',code:'ESP',anchor:[-3,40],metrics:{}};
const world={year:2023,topology:{byCode:new Map([['ESP','spain']]),objects:new Map()},territories:new Map([['spain',t]])};
test('reviewed five global WDI series, original observations, units and nulls',()=>{
 assert.equal(dev.observationCount,58404);assert.equal(dev.entries.size,266);
 const r=developmentForTerritory(dev,world,t);
 assert.equal(r.electricityAccess.value,100);assert.equal(r.internet.value,95.44564516);
 assert.equal(r.ppp.value,47322.5937004504);assert.equal(r.ppp.source.base_year,2021);
 assert.equal(r.longevity.value,83.9341463414634);assert.equal(r.urban.value,80.128491001856);
 assert.equal(developmentForTerritory(dev,{...world,year:2025},t).internet.value,null);
 assert.equal(developmentForTerritory(dev,{...world,year:2025},t).internet.status,'explicit_source_null');
 assert.equal(developmentForTerritory(dev,world,{...t,id:'other'}).internet.status,'ambiguous_or_missing_identity');
 assert.equal(developmentForTerritory(null,world,t).internet.status,'source_unavailable');
 assert.equal(developmentForTerritory(dev,{...world,topology:{byCode:new Map([['FRA','f']])}},{id:'f',code:'FRA'}).internet.status,'research_hold');
});
test('development channels share the world, do not overwrite existing metrics',()=>{
 attachDevelopment(world,dev);
 const r=composeWorldLayers(world,{metrics:['electricityAccess','internet','ppp','longevity','urban']});
 assert.equal(r.symbols.length,5);assert.equal(r.symbols.find(s=>s.key==='internet').value,95.44564516);assert.equal(r.symbols.find(s=>s.key==='ppp').year,2023);assert.deepEqual(t.metrics,{});
});
test('registry distinguishes discovery, contracts and admission, searchable without executing',()=>{
 assert.equal(inv.rows.length,2634);assert.equal(inv.contractCount,100);assert.deepEqual(inv.origins,{foundation:474,dot:2147,dot_contract:13});
 assert.ok(inv.rows.every(r=>r.state==='metadata_only'));
 assert.ok(searchInventory(inv,'World Bank','dot').total>=656);
 assert.equal(searchInventory(inv,'','foundation').total,474);
 assert.equal(searchInventory(inv,'','all',5).rows.length,5);
 assert.throws(()=>searchInventory(inv,'','bad'));
});
test('archive integrity and validation reject corruption, invalid ranges, duplicate IDs',async()=>{
 await assert.rejects(loadDevelopment(async u=>{const b=await readFile(u);b[0]=0;return new Response(b);}),/checksum/);
 const raw=JSON.parse(await readFile(new URL('./samples/development.json',import.meta.url)));raw.series[0].values[0][0]=101;
 assert.throws(()=>decodeDevelopment(raw),/Invalid development value/);
 const d=JSON.parse(await readFile(new URL('./samples/source-inventory.json',import.meta.url)));d.rows[1].id=d.rows[0].id;
 assert.throws(()=>decodeInventory(d),/Invalid inventory row/);
});
