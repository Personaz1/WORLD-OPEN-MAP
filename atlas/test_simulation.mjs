import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {decodeSectorEnergy,sectorAccount} from './sector-energy.mjs';
import {decodeCarrierEnergy,carrierAccount} from './carrier-energy.mjs';
import {startSimulation,advanceSimulation,undoSimulation,simulationResult} from './simulation.mjs';
import {transitionScenario} from './transition.mjs';
const read=async n=>JSON.parse(await readFile(new URL('./samples/'+n+'.json',import.meta.url)));
const sector=decodeSectorEnergy(await read('sector-energy')),carrier=decodeCarrierEnergy(await read('carrier-energy'));
const t={id:'ES',name:'Spain',energyAccount:{year:2023,generation:279.11,demand:265.15,netImports:-13.96,balance:0},sectorEnergy:sectorAccount(sector,'ES',2023),carrierEnergy:carrierAccount(carrier,'ES',2023)};
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' != '+b);
test('first three decisions equal the existing coupled transition',()=>{
 const s=startSimulation(t,2023),r=simulationResult(['electrify','efficiency','renewables'].reduce(advanceSimulation,s)),ref=transitionScenario(t,2023,{transport:10,industry:10,renewables:20});
 for(const k of ['oilReduced','industrySaved','industryElectricSaved','deltaDemand','deltaBalance','finalEnergyAfter','generationAfter','modeledResidual'])near(r[k],ref[k]);
 assert.equal(s.steps.length,0);
});
test('repeated actions apply to remaining energy rather than original',()=>{
 const s=startSimulation(t,2023),r=simulationResult(['electrify','electrify','efficiency','efficiency','renewables','renewables'].reduce(advanceSimulation,s));
 near(r.oilReduced,s.base.oil*.19);near(r.industrySaved,s.base.industry*.19);near(r.industryElectricSaved,s.base.industryElectric*.19);near(r.renewables,40);
 near(r.finalEnergyBefore-r.finalEnergyAfter,r.industrySaved);
 near(r.finalElectricAfter-r.finalElectricBefore,r.deltaDemand);
 near(r.modeledResidual,s.base.balance+40-r.deltaDemand);
 near(r.steps[1].change,r.steps[0].change*.9);
});
test('undo, bounds, baseline immutability and missing source gate',()=>{
 const original=JSON.stringify(t),s=startSimulation(t,2023);
 let p=s;for(let i=0;i<12;i++)p=advanceSimulation(p,'renewables');
 assert.equal(advanceSimulation(p,'renewables'),null);assert.equal(advanceSimulation(s,'unknown'),null);
 near(simulationResult(undoSimulation(p)).renewables,220);
 assert.equal(JSON.stringify(t),original);assert.equal(startSimulation(t,2024),null);
 assert.equal(startSimulation({...t,carrierEnergy:null},2023),null);
});
