import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {decodeSectorEnergy,sectorAccount} from './sector-energy.mjs';
import {decodeCarrierEnergy,carrierAccount} from './carrier-energy.mjs';
import {decodeFoodBalance,foodBalance} from './food-balance.mjs';
import {councilOptions} from './council.mjs';
const read=async n=>JSON.parse(await readFile(new URL('./samples/'+n+'.json',import.meta.url)));
const sector=decodeSectorEnergy(await read('sector-energy')),carrier=decodeCarrierEnergy(await read('carrier-energy')),food=decodeFoodBalance(await read('food-balance'));
const t={id:'ES',name:'Spain',energyAccount:{year:2023,generation:279.11,demand:265.15,netImports:-13.96,balance:0},sectorEnergy:sectorAccount(sector,'ES',2023),carrierEnergy:carrierAccount(carrier,'ES',2023),foodBalance:{'2905':foodBalance(food,'203',2023,'2905')}};
const edges=[{id:'one',source:'DE',target:'ES',kind:'merchandise',unit:'USD',measures:{value:100}},{id:'two',source:'ES',target:'DE',kind:'merchandise',unit:'USD',measures:{value:80}}];
const world={year:2023,territories:new Map([['ES',t],['DE',{id:'DE'}]]),edges,incident:new Map([['ES',edges],['DE',edges]])};
test('energy alternatives compare actual ledger outcomes without altering observations',()=>{
 const snapshot=JSON.stringify(t),o=councilOptions(world,'ES','energy');
 assert.equal(o.length,3);assert.ok(o.every(x=>x.available));
 assert.equal(o[0].tone,'gap');assert.equal(o[1].tone,'covered');
 assert.equal(o[0].metrics[0].base,265.15);assert.equal(o[0].metrics[0].after,o[1].metrics[0].after);
 assert.equal(JSON.stringify(t),snapshot);
});
test('food alternatives allocate exactly one additional million tonnes',()=>{
 const o=councilOptions(world,'ES','food');assert.ok(o.every(x=>x.available));
 for(const x of o){assert.equal(x.metrics[0].after,37.116);assert.ok(Math.abs((x.metrics[1].after-x.metrics[1].base)+(x.metrics[2].after-x.metrics[2].base)-1)<1e-8);}
 assert.equal(o[2].metrics[1].after,6.209);
});
test('trade comparison is assumption sensitivity, not new observation',()=>{
 const o=councilOptions(world,'ES','trade');assert.ok(o.every(x=>x.available));assert.ok(o.every(x=>x.metrics[0].after===80));assert.equal(o[0].metrics[2].after,0);assert.ok(o[2].metrics[2].after>o[1].metrics[2].after);
 assert.equal(edges[0].measures.value,100);
});
test('unavailable accounts cannot produce a selectable option',()=>{
 assert.ok(councilOptions(world,'DE','energy').every(x=>!x.available));
 assert.ok(councilOptions({...world,year:2024},'ES','food').every(x=>!x.available));
 assert.deepEqual(councilOptions(world,'unknown','energy'),[]);
});
