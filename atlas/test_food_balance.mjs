import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {loadFoodBalance,decodeFoodBalance,foodBalance,attachFoodBalance,additionalFoodSupply} from './food-balance.mjs';
import {normalizeLegacyBoundaries} from './globe-geo.mjs';
import {buildWorldTopology,buildWorldState} from './connected-world.mjs';
import {composeWorldLayers} from './world-layers.mjs';
const file=new URL('./samples/food-balance.json',import.meta.url),raw=await readFile(file),c=await loadFoodBalance(async u=>new Response(await readFile(u)));
const a=foodBalance(c,'203',2023,'2905');
test('native supply account, units and flags; missing tourist use not zero',()=>{
 assert.equal(c.areas.size,219);assert.equal(c.anchors.size,156);assert.equal(c.index.size,41594);
 assert.deepEqual(c.counts,{E:486623,L:356,I:99344,A:236});
 assert.equal(a.values['5511'].value,11990);assert.equal(a.values['5611'].value,26849);assert.equal(a.values['5072'].value,-322);
 assert.equal(a.values['5301'].value,36116);assert.equal(a.supplyResidual,0);assert.equal(a.useRemainder,0);
 assert.equal(a.values['5521'].value,27278);assert.equal(a.values['5142'].value,5459);
 assert.equal(a.values['5511'].flag,'E');assert.deepEqual(a.unknownUses,['5171']);
 assert.equal(a.values['5171'].value,null);assert.equal(foodBalance(c,'203',2025,'2905'),null);
});
test('incremental allocation conserves mass and keeps baseline intact',()=>{
 const orig=JSON.stringify(a),r=additionalFoodSupply(a,1,25);
 assert.equal(r.modeledProduction,12.99);assert.equal(r.modeledSupply,37.116);
 assert.equal(r.additionalFood,.25);assert.equal(r.additionalFeed,.75);assert.equal(r.modeledFood,5.709);assert.equal(r.modeledFeed,28.028);
 assert.equal(r.additionalFood+r.additionalFeed,1);assert.equal(JSON.stringify(a),orig);
 assert.equal(additionalFoodSupply({...a,supplyResidual:4},1,25),null);
 assert.equal(additionalFoodSupply({...a,supplyResidual:null},1,25),null);
 assert.equal(additionalFoodSupply(foodBalance(c,'203',2023,'2901'),1,25),null);
 assert.throws(()=>additionalFoodSupply(a,1,101));
});
test('conditional geographic matching and independent nutrition channels',async()=>{
 const b=normalizeLegacyBoundaries(JSON.parse(await readFile(new URL('../data/ne110.countries.json',import.meta.url))));
 const w=attachFoodBalance(buildWorldState(buildWorldTopology(b),{year:2023}),c),id=w.topology.byCode.get('ESP'),t=w.territories.get(id);
 assert.equal(t.foodBalance['2901'].values['664'].value,3362.29);assert.equal(t.foodBalance['2901'].values['674'].value,116.58);
 const r=composeWorldLayers(w,{metrics:['foodCalories','foodProtein','cerealFeed'],selectedId:id});
 assert.equal(r.symbols.filter(s=>s.territory===id).length,3);
 for(const t of w.territories.values())if(['FRA','NOR','XKX','CHN'].includes(t.code))assert.equal(t.foodBalance,null);
});
test('pin and invalid missing flag rejected',async()=>{
 const b=Buffer.from(raw);b[0]=0;await assert.rejects(loadFoodBalance(async()=>new Response(b)),/checksum/);
 const j=JSON.parse(raw);j.rows[0][3][0]=[1,'L'];assert.throws(()=>decodeFoodBalance(j),/Invalid FBS cell/);
});
