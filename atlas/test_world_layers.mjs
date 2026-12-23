import {test} from 'node:test';
import assert from 'node:assert/strict';
import {composeWorldLayers,symbolHeight} from './world-layers.mjs';
const world={year:2023,territories:new Map([['a',{id:'a',anchor:[1,2],metrics:{population:1e6,realGdp:2e9,generation:0},mineralRecords:[{value:null}]}],['b',{id:'b',anchor:[2,3],metrics:{population:null,realGdp:3e9,generation:10}}]]),topology:{objects:new Map([['city',{id:'city',kind:'city'}],['port',{id:'port',kind:'port'}]])},edges:[{id:'e'}]};
test('concurrent layers retain independent values and zero, no mutation',()=>{
 const snapshot=JSON.stringify([...world.territories]);
 const result=composeWorldLayers(world,{metrics:['population','realGdp','generation'],mineral:true,places:['city','port'],objectId:'port'});
 assert.equal(result.symbols.length,6);assert.equal(result.objects.length,2);
 assert.equal(result.symbols.find(s=>s.id==='a:generation').value,0);
 assert.equal(result.symbols.find(s=>s.id==='a:minerals').value,1);
 assert.equal(result.symbols.find(s=>s.id==='a:minerals').unit,'source records');
 assert.equal(result.symbols.some(s=>s.id==='b:population'),false);
 assert.equal(JSON.stringify([...world.territories]),snapshot);assert.equal(world.edges.length,1);
});
test('toggle leaves other channels untouched, fixed metric scale and bounded display',()=>{
 const a=composeWorldLayers(world,{metrics:['population','realGdp'],places:['port'],objectId:'city'});
 const b=composeWorldLayers(world,{metrics:['realGdp'],places:['port']});
 assert.deepEqual(a.symbols.filter(s=>s.key==='realGdp'),b.symbols);
 assert.deepEqual(a.objects,b.objects);assert.equal(a.objectId,null);
 assert.equal(symbolHeight(null,1),null);assert.equal(symbolHeight(0,1),.004);assert.ok(symbolHeight(10,1)>symbolHeight(1,1));
 const many={...world,territories:new Map(Array.from({length:50},(_,i)=>['x'+i,{id:'x'+i,anchor:[0,0],metrics:{realGdp:i}}]))};
 const r=composeWorldLayers(many,{metrics:['realGdp'],selectedId:'x0'});
 assert.equal(r.symbols.length,32);assert.equal(r.symbols[0].territory,'x0');assert.equal(r.counts.realGdp.eligible,50);
 assert.equal(composeWorldLayers(many,{metrics:['realGdp'],allSymbols:true}).symbols.length,50);
});

test('reference mineral overlay retains independent source year and cannot alter baseline',()=>{const r=composeWorldLayers(world,{mineral:true,mineralReference:{year:2025,records:new Map([['b',[{},{}]]])}});assert.equal(r.symbols.length,1);assert.equal(r.symbols[0].territory,'b');assert.equal(r.symbols[0].year,2025);assert.equal(world.year,2023);assert.equal(world.territories.get('b').mineralRecords,undefined);});
