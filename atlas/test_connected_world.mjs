import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
import {normalizeLegacyBoundaries} from './globe-geo.mjs';
import {decodeStrategyPlaces} from './strategy-world.mjs';
import {decodeIdentityRegistry} from './identity-registry.mjs';
import {decodeBaciPairs} from './baci-pairs.mjs';
import {decodeElectricityPairs} from './eurostat-pairs.mjs';
import {buildWorldTopology,buildWorldState,selectWorldEdges,shockImports,inspectWorldCell} from './connected-world.mjs';
const j=p=>JSON.parse(read(new URL(p,import.meta.url)));
const b=normalizeLegacyBoundaries(j('../data/ne110.countries.json')),places=decodeStrategyPlaces(j('./samples/strategy-places.json')),registry=decodeIdentityRegistry(j('./samples/identity-registry.json'));
const t=buildWorldTopology(b,places,registry),trade=decodeBaciPairs(j('./samples/baci-pairs-2023.json')),electricity=decodeElectricityPairs(j('./samples/eurostat-electricity-pairs.json'));
const w=buildWorldState(t,{year:2023},{trade,electricity}),id=t.byCode.get('ESP');
test('unified topology accounts for all places without inventing territorial membership',()=>{
 assert.equal(t.territories.size,177);assert.equal(t.objects.size,9222);assert.equal(t.cells.size,8743);
 assert.equal([...t.objects.values()].filter(p=>p.territory).length,8375);
 const madrid=t.objects.get('ne:1159151503');assert.equal(madrid.territory,id);
 assert.ok(inspectWorldCell(w,madrid.cell).records.some(p=>p.id===madrid.id));
 assert.equal(registry.canJoin(),false);assert.equal(t.associations.has('baci:251'),false);
});
test('source edges coexist with territory and place state in exact reference year',()=>{
 assert.deepEqual(w.coverage.merchandise,{available:true,sourceRows:30121,mapped:20373});
 assert.deepEqual(w.coverage.electricity,{available:true,sourceRows:83,mapped:68});
 assert.ok(selectWorldEdges(w,id).some(e=>e.kind==='electricity'));
 assert.ok(selectWorldEdges(w,id).some(e=>e.kind==='merchandise'));
 const e=w.edges.find(e=>e.kind==='electricity'&&e.from==='eurostat:PT'&&e.to==='eurostat:ES');
 assert.equal(e.measures.exporter,electricity.index.get('PT:ES:2023').exporter);
 assert.equal(e.measures.importer,electricity.index.get('PT:ES:2023').importer);
 assert.equal(buildWorldState(t,{year:2025},{trade,electricity}).edges.length,0);
});
test('direct shock affects all mapped imports and suppliers, not just displayed edges',()=>{
 const s=shockImports(w,id,.2);assert.ok(s.affected.size>5);assert.ok(s.suppliers.size>5);
 assert.ok(Math.abs(s.delta+82954588377.8)<.01);
 assert.ok(Math.abs([...s.suppliers.values()].reduce((a,b)=>a+b,0)-s.delta)<.01);
 for(const e of w.incident.get(id).filter(e=>e.kind==='merchandise'&&e.target===id)){
  assert.equal(s.affected.get(e.id).baseline,e.measures.value);
  assert.ok(Math.abs(s.affected.get(e.id).modeled-e.measures.value*.8)<Math.max(.00001,e.measures.value*1e-14));
 }
 assert.equal(shockImports(w,id,0).delta,0);assert.throws(()=>shockImports(w,id,1.1));
});
