import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {loadSectorEnergy,decodeSectorEnergy,sectorAccount,sectorSaving,attachSectorEnergy} from './sector-energy.mjs';
import {normalizeLegacyBoundaries} from './globe-geo.mjs';
import {buildWorldTopology,buildWorldState} from './connected-world.mjs';
import {composeWorldLayers} from './world-layers.mjs';
const read=async p=>JSON.parse(await readFile(new URL(p,import.meta.url)));
const catalog=await loadSectorEnergy(async url=>new Response(await readFile(url)));
const boundaries=normalizeLegacyBoundaries(await read('../data/ne110.countries.json'));
const world=attachSectorEnergy(buildWorldState(buildWorldTopology(boundaries),{year:2023}),catalog);
const a=sectorAccount(catalog,'ES',2023),near=(x,y)=>assert.ok(Math.abs(x-y)<1e-8,x+' != '+y);
test('source-native units and complete fixed EU27 observation coverage',()=>{
 assert.equal(catalog.count,15680);assert.equal(catalog.areas.size,28);assert.equal(catalog.areas.get('EU27_2020').kind,'aggregate');assert.equal(catalog.areas.has('UK'),false);
 assert.equal(a.rows.total.sourceTJ,3261661.227);assert.equal(a.rows.total.sourceGWh,222672.96);
 near(a.rows.total.total,906.0170075);near(a.rows.total.electricity,222.67296);
 near(a.rows.industry.total,218.8069272222222);near(a.rows.industry.electricity,67.1622);
 near(a.rows.transport.total,374.5170566666667);near(a.rows.households.electricity,73.1516);
 near(a.electricityResidual,0);assert.ok(Math.abs(a.totalResidual)<.000001);
 assert.equal(sectorAccount(catalog,'ES',2025),null);assert.equal(sectorAccount(catalog,'US',2023),null);
});
test('all source sectors are preserved, inconsistent subset ratios withheld',()=>{
 let bad=0;
 for(const code of catalog.areas.keys())for(let year=1990;year<=2024;year++){
  const r=sectorAccount(catalog,code,year);
  for(const s of Object.values(r.rows))if(s.status==='inconsistent_subset'){bad++;assert.equal(s.electricShare,null);assert.equal(s.nonElectric,null);}
 }
 assert.equal(bad,3);
});
test('scenario reduces electricity only as a subset, never changes observations',()=>{
 const original=JSON.stringify(a),r=sectorSaving(a,'industry',10);
 near(r.totalSaved,21.88069272222222);near(r.electricitySaved,6.71622);
 near(r.nonElectricSaved,15.164472722222222);near(r.modeledTotal,884.1363147777778);
 near(r.modeledElectricity,215.95674);assert.equal(JSON.stringify(a),original);
 assert.throws(()=>sectorSaving(a,'total',10));assert.throws(()=>sectorSaving(a,'industry',101));
 const broken={...a,rows:{...a.rows,industry:{...a.rows.industry,status:'inconsistent_subset'}}};assert.equal(sectorSaving(broken,'industry',10),null);
});
test('same topology and independent layer composition; research holds retained',()=>{
 const spain=world.territories.get(world.topology.byCode.get('ESP'));
 near(spain.sectorEnergy.rows.total.total,a.rows.total.total);
 const france=[...world.territories.values()].find(t=>t.name==='France');
 if(france)assert.equal(france.sectorEnergy,null);
 assert.equal(world.territories.get(world.topology.byCode.get('USA')).sectorEnergy,null);
 const result=composeWorldLayers(world,{metrics:['finalEnergy','industryEnergy','transportEnergy'],selectedId:spain.id});
 assert.ok(result.symbols.some(s=>s.id===spain.id+':industryEnergy'));
 assert.ok(result.symbols.every(s=>s.year===2023&&s.unit==='TWh/year'));
 assert.equal(result.symbols.filter(s=>s.territory===spain.id).length,3);
});
test('archive pins and schema reject tampering',async()=>{
 await assert.rejects(loadSectorEnergy(async url=>{const b=await readFile(url);b[0]=0;return new Response(b);}),/checksum/);
 const raw=await read('./samples/sector-energy.json');raw.areas[0].total[0][0]=-1;assert.throws(()=>decodeSectorEnergy(raw),/Invalid sector quantity/);
});
