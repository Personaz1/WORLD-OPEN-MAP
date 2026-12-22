import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {loadMaterialFlow,decodeMaterialFlow,materialAccount,materialImportScenario,attachMaterialFlow} from './material-flow.mjs';
import {normalizeLegacyBoundaries} from './globe-geo.mjs';
import {buildWorldTopology,buildWorldState} from './connected-world.mjs';
import {composeWorldLayers} from './world-layers.mjs';
const file=new URL('./samples/material-flow.json',import.meta.url),raw=await readFile(file),c=await loadMaterialFlow(async u=>new Response(await readFile(u)));
const a=materialAccount(c,'ES',2023),near=(x,y)=>assert.ok(Math.abs(x-y)<1e-8,x+' != '+y);
test('observed physical accounts retain source units, totals and sign',()=>{
 assert.deepEqual(c.counts,{numeric:89634,missing:37374,flagged:20082});assert.equal(c.areas.size,28);
 const r=a.materials.TOTAL;assert.equal(r.flows.DE.rawKton,347715.508);near(r.flows.DE.value,347.715508);
 near(r.flows.IMP.value,246.322964);near(r.flows.EXP.value,176.40561);near(r.flows.DMC.value,417.632862);
 near(r.dmcResidual,0);near(r.inputResidual,0);near(r.tradeResidual,0);
 near(r.grossImportShare,41.46582681264456);
 assert.ok(a.materials.MF5.flows.DMC.value<0);assert.equal(a.materials.MF5.flows.DE.value,null);assert.equal(a.materials.MF5.dmcResidual,null);
 assert.equal(a.materials.SM_FIN.flows.DE.value,null);assert.equal(a.materials.SM_FIN.dmcResidual,null);
 assert.equal(materialAccount(c,'US',2023),null);assert.equal(materialAccount(c,'ES',2026),null);
});
test('all observations retained including confidential and discontinuity flags; never reconstruct',()=>{
 let confidential=0,maxResidual=0,estimates=0;
 for(const code of c.areas.keys())for(let year=1990;year<=2025;year++){
  const acct=materialAccount(c,code,year);
  for(const r of Object.values(acct.materials)){
   if(r.dmcResidual!==null)maxResidual=Math.max(maxResidual,Math.abs(r.dmcResidual));
   for(const f of Object.values(r.flows)){
    if(f.flag?.includes('C')){assert.equal(f.value,null);confidential++;}
    if(f.flag==='e'){assert.equal(typeof f.value,'number');estimates++;}
   }
  }
 }
 assert.equal(confidential,993);assert.equal(estimates,400);assert.ok(maxResidual<.000002);
});
test('scenario direct physical balance and no recovery of withheld values',()=>{
 const original=JSON.stringify(a),r=materialImportScenario(a,'MF4',10);
 near(r.importReduction,12.173623);near(r.modeledDMC,59.990218);near(r.modeledImports,109.562607);
 near(r.modeledInputs,109.672813);assert.equal(JSON.stringify(a),original);
 assert.equal(materialImportScenario(a,'MF5',10),null);
 const broken=structuredClone(a);broken.materials.MF4.flows.DE.flag='i';assert.equal(materialImportScenario(broken,'MF4',10),null);
 assert.throws(()=>materialImportScenario(a,'SM_FIN',10));assert.throws(()=>materialImportScenario(a,'TOTAL',101));
});
test('concurrent layers use same territory association and year',async()=>{
 const b=normalizeLegacyBoundaries(JSON.parse(await readFile(new URL('../data/ne110.countries.json',import.meta.url))));
 const w=attachMaterialFlow(buildWorldState(buildWorldTopology(b),{year:2023}),c),id=w.topology.byCode.get('ESP');
 assert.equal(w.territories.get(id).materialFlow.year,2023);
 assert.equal(w.territories.get(w.topology.byCode.get('USA')).materialFlow,null);
 const r=composeWorldLayers(w,{metrics:['extraction','materialUse','fossilMass'],selectedId:id});
 assert.equal(r.symbols.filter(s=>s.territory===id).length,3);assert.ok(r.symbols.every(s=>s.unit==='Mt/year'));
});
test('archive pin and schema fail closed',async()=>{
 const bad=Buffer.from(raw);bad[0]=0;await assert.rejects(loadMaterialFlow(async()=>new Response(bad)),/checksum/);
 const j=JSON.parse(raw);j.areas[0].rows[0][0]=[1,'|C'];assert.throws(()=>decodeMaterialFlow(j),/Invalid material cell/);
});
