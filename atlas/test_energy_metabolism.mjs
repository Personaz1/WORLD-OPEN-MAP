import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {decodeEmberYearly,emberJoin} from './ember-yearly.mjs';
import {normalizeLegacyBoundaries} from './globe-geo.mjs';
import {buildWorldTopology,buildWorldState} from './connected-world.mjs';
import {decodeIdentityRegistry} from './identity-registry.mjs';
import {decodeElectricityPairs} from './eurostat-pairs.mjs';
import {electricityAccount,attachEnergyAccounts,energyExpansion} from './energy-metabolism.mjs';
const read=async p=>JSON.parse(await readFile(new URL(p,import.meta.url)));
const b=normalizeLegacyBoundaries(await read('../data/ne110.countries.json'));
const ember=decodeEmberYearly(await read('./samples/ember-yearly.json'));
const reg=decodeIdentityRegistry(await read('./samples/identity-registry.json'));
const pairs=decodeElectricityPairs(await read('./samples/eurostat-electricity-pairs.json'));
const top=buildWorldTopology(b,null,reg);
const world=attachEnergyAccounts(buildWorldState(top,{year:2023,electricity:emberJoin(b,ember,2023)},{electricity:pairs}));
const spain=world.territories.get(top.byCode.get('ESP')),a=spain.energyAccount;
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-8, x+' != '+y);
test('annual observed account uses signed publisher net imports and exact fuel categories',()=>{
 assert.equal(a.generation,279.11);assert.equal(a.demand,265.15);assert.equal(a.netImports,-13.96);near(a.balance,0);
 assert.equal(a.capacityGW,121.81);assert.equal(a.emissionsMtCO2e,47.354);near(a.lowCarbonTWh,200.65);
 near(a.fossilTWh,78.46);near(a.mixDifference,0);assert.ok(a.lowCarbonShare>70);
 assert.equal(a.demandPerRealGdp,null);assert.equal(a.demandPerPersonKWh,null);
});
test('bilateral reports stay separate and are not added to the annual account',()=>{
 assert.ok(a.bilateral.incoming>0);assert.ok(a.bilateral.outgoing>0);
 assert.ok(a.bilateral.incomingExporter!==null&&a.bilateral.incomingImporter!==null);
 assert.notEqual(a.bilateral.incomingExporter,a.bilateral.incomingImporter);
 near(a.balance,a.generation+a.netImports-a.demand);
});
test('additional annual demand and generation are conserved, not a forecast',()=>{
 const original=JSON.stringify(a),r=energyExpansion(a,{additionalDemandTWh:20,additionalWindSolarTWh:8});
 near(r.modeledResidualTWh,-12);assert.equal(r.incrementalSupplyRequiredTWh,12);
 near(r.generationTWh,287.11);near(r.demandTWh,285.15);assert.equal(r.netImportsTWh,-13.96);
 assert.ok(r.lowCarbonShare>a.lowCarbonShare);assert.equal(JSON.stringify(a),original);
 const extra=energyExpansion(a,{additionalDemandTWh:2,additionalWindSolarTWh:10});assert.equal(extra.incrementalExcessTWh,8);
 assert.throws(()=>energyExpansion(a,{additionalDemandTWh:-1}));
});
test('missing input, incomplete fuel mix and incorrect source year stay missing',()=>{
 const t={...spain,observations:{...spain.observations,electricity:{...spain.observations.electricity,netImports:null,mix:{...a.mix,Coal:null}}}};
 const r=electricityAccount(world,t);assert.equal(r.balance,null);assert.equal(r.mixSum,null);assert.equal(r.fossilTWh,null);
 assert.equal(energyExpansion(r,{additionalDemandTWh:1}).modeledResidualTWh,null);
 assert.equal(electricityAccount({...world,year:2025},spain),null);
 assert.equal(electricityAccount(world,{observations:{}}),null);
});

test('world coverage is exact-year, including incomplete balance and fuel rows',()=>{const a=[...world.territories.values()].map(t=>t.energyAccount).filter(Boolean);assert.equal(a.length,167);assert.equal(a.filter(x=>x.netImports!==null).length,162);assert.equal(a.filter(x=>x.mixSum!==null).length,139);const newer=attachEnergyAccounts(buildWorldState(top,{year:2025,electricity:emberJoin(b,ember,2025)}));assert.equal([...newer.territories.values()].filter(t=>t.energyAccount).length,90);});
