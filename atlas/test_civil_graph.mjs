import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {decodeBaciPairs} from './baci-pairs.mjs';
import {decodeElectricityPairs} from './eurostat-pairs.mjs';
import {createCivilGraph} from './civil-graph.mjs';
const read=async p=>JSON.parse(await readFile(new URL(p,import.meta.url)));
const electricity=decodeElectricityPairs(await read('./samples/eurostat-electricity-pairs.json'));
const merchandise=decodeBaciPairs(await read('./samples/baci-pairs-2023.json'));
const g=createCivilGraph({electricity,merchandise});
test('source namespaces never merge and retain original identities',()=>{
 assert.equal(g.listNodes('electricity').length,27);assert.equal(g.listNodes('merchandise').length,226);
 assert.equal(g.getNode('eurostat:ES').code,'ES');assert.equal(g.getNode('baci:724').code,'724');
 assert.equal(g.getNode('ESP'),null);assert.throws(()=>g.query({layer:'electricity',node:'baci:724',year:2024}),/namespace/);
});
test('energy reports preserve both perspectives of the same direction',()=>{
 const q=g.query({layer:'electricity',node:'eurostat:ES',year:2024});
 assert.equal(q.observedCount,52);assert.equal(q.filteredCount,4);assert.equal(q.unit,'GWh');
 const e=q.edges.find(e=>e.source==='eurostat:FR'&&e.target==='eurostat:ES');
 assert.deepEqual(e.measures,{exporter_report:10085.534,importer_report:10106.359});
 assert.equal(e.reportDifference,e.measures.exporter_report-e.measures.importer_report);
 const full=g.query({layer:'electricity',node:'eurostat:ES',year:2024,includeZero:true,limit:200});
 assert.equal(full.edges.length,52);assert.ok(full.edges.some(e=>e.measures.exporter_report===0&&e.measures.importer_report===0));
});
test('merchandise queries are ordered, paginated and directional',()=>{
 const params={layer:'merchandise',node:'baci:724',year:2023,direction:'incoming',limit:20};
 const first=g.query(params),second=g.query({...params,offset:first.nextOffset});
 assert.equal(first.observedCount,225);assert.equal(first.filteredCount,225);assert.equal(first.edges.length,20);
 assert.equal(first.unit,'current_USD_FOB');assert.ok(first.edges.every(e=>e.target==='baci:724'));
 assert.equal(new Set([...first.edges,...second.edges].map(e=>e.id)).size,40);
 const all=g.query({...params,direction:'outgoing',limit:200});
 assert.equal(all.observedCount,220);assert.equal(all.nextOffset,200);
 const france=all.edges.find(e=>e.target==='baci:251');
 assert.equal(france.measures.harmonized_value,61929517467);assert.equal(france.productRows,5130);
 assert.equal(Object.keys(france.measures).length,1);
});
test('explicit absence, missing catalog and invalid query arguments',()=>{
 const p={layer:'merchandise',node:'baci:724',year:2023};
 assert.equal(g.query({...p,year:2024}).status,'year_unavailable');
 assert.equal(g.query({...p,node:'baci:999'}).status,'unknown_node');
 assert.equal(createCivilGraph().query(p).status,'source_unavailable');
 for(const patch of [{measure:'importer_report'},{limit:201},{offset:-1},{direction:'other'},{year:2023.5},{includeZero:'yes'}])assert.throws(()=>g.query({...p,...patch}));
 assert.equal(g.query({...p,offset:1000}).nextOffset,null);
});
test('all pages reproduce the full observed set without duplicate edges',()=>{
 const p={layer:'merchandise',node:'baci:724',year:2023,limit:31};
 const ids=[];let offset=0;
 do{const q=g.query({...p,offset});ids.push(...q.edges.map(e=>e.id));offset=q.nextOffset;}while(offset!==null);
 assert.equal(ids.length,445);assert.equal(new Set(ids).size,445);
});
