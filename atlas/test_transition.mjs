import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {decodeSectorEnergy,sectorAccount} from './sector-energy.mjs';
import {decodeCarrierEnergy,carrierAccount} from './carrier-energy.mjs';
import {transitionScenario} from './transition.mjs';
const read=async n=>JSON.parse(await readFile(new URL('./samples/'+n+'.json',import.meta.url)));
const sector=decodeSectorEnergy(await read('sector-energy')),carrier=decodeCarrierEnergy(await read('carrier-energy'));
const t={id:'ES',name:'Spain',energyAccount:{year:2023,generation:279.11,demand:265.15,netImports:-13.96,balance:0},sectorEnergy:sectorAccount(sector,'ES',2023),carrierEnergy:carrierAccount(carrier,'ES',2023)};
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' != '+b);
test('coupled ledger uses pinned sector and carrier observations',()=>{
 const orig=JSON.stringify(t),r=transitionScenario(t,2023,{transport:10,industry:10,renewables:20});
 assert.ok(r);near(r.oilReduced,34.38742858);near(r.transportElectricAdded,r.oilReduced);
 near(r.industrySaved,21.88069272);near(r.industryElectricSaved,6.71622);
 near(r.deltaDemand,27.67120858);near(r.additionalSupplyNeeded,7.67120858);
 near(r.finalEnergyBefore-r.finalEnergyAfter,r.industrySaved);
 near(r.finalElectricAfter-r.finalElectricBefore,r.deltaDemand);
 near(r.generationAfter-r.generationBefore,20);near(r.modeledResidual,-r.additionalSupplyNeeded);
 assert.equal(JSON.stringify(t),orig);
});
test('baseline and negative demand change do not double count electricity',()=>{
 const zero=transitionScenario(t,2023);near(zero.deltaDemand,0);near(zero.modeledResidual,0);
 const save=transitionScenario(t,2023,{industry:10});near(save.deltaDemand,-6.71622);near(save.incrementalExcess,6.71622);
 const newSupply=transitionScenario(t,2023,{renewables:30});near(newSupply.deltaDemand,0);near(newSupply.incrementalExcess,30);
});
test('missing, incompatible or inconsistent accounts withheld',()=>{
 assert.equal(transitionScenario(t,2024),null);
 assert.equal(transitionScenario({...t,carrierEnergy:null},2023),null);
 const wrong=structuredClone(t);wrong.carrierEnergy.sectors.FC_TRA_E.E7000.value+=1;
 assert.equal(transitionScenario(wrong,2023),null);
 assert.equal(transitionScenario({...t,energyAccount:{...t.energyAccount,balance:null}},2023),null);
 assert.throws(()=>transitionScenario(t,2023,{transport:31}));assert.throws(()=>transitionScenario(t,2023,{renewables:-1}));
});
