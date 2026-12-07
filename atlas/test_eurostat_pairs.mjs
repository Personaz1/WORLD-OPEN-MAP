import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {decodeElectricityPairs,loadElectricityPairs,incidentReports} from './eurostat-pairs.mjs';
const body=await readFile(new URL('./samples/eurostat-electricity-pairs.json',import.meta.url)),doc=JSON.parse(body);
test('full pinned real pair archive and mirror orientation',async()=>{
 const d=await loadElectricityPairs(async()=>new Response(body));
 assert.equal(d.index.size,10530);assert.equal(d.observationCount,21060);assert.equal(d.activeCount,1146);assert.equal(d.disagreementCount,969);
 const r=d.index.get('FR:ES:2024');
 assert.equal(r.exporter,10085.534);assert.equal(r.importer,10106.359);
 assert.equal(r.difference,r.exporter-r.importer);assert.notEqual(d.index.get('ES:FR:2024').exporter,r.exporter);
});
test('incident query preserves both directions, explicit zero and outside-range absence',()=>{
 const d=decodeElectricityPairs(doc),q=incidentReports(d,'ES',2024);
 assert.equal(q.rows.length,4);assert.equal(q.eligible,52);assert.equal(q.incoming.length,2);assert.equal(q.outgoing.length,2);
 const all=incidentReports(d,'ES',2024,{includeZero:true});
 assert.equal(all.rows.length,52);assert.ok(all.rows.some(r=>r.exporter===0&&r.importer===0));
 assert.equal(incidentReports(d,'ES',2025),null);assert.equal(incidentReports(d,'WLD',2024),null);
});
test('full real year counts and no conflation of mirror reports',()=>{
 const d=decodeElectricityPairs(doc);
 assert.equal(d.byYear.get(2024).filter(r=>r.active).length,84);
 assert.equal(d.index.get('ES:PT:2024').exporter,14356.428);
 assert.equal(d.index.get('ES:PT:2024').importer,14356.449);
});
test('reject invalid keys, units, null substitution, duplicate and negative values',()=>{
 for(const mutate of [x=>x.unit='TWh',x=>x.rows[0][0]='TOTAL',x=>x.rows[1]=x.rows[0],x=>x.rows[0][3]=-1,x=>x.rows[0][3]=null]){
  const d=structuredClone(doc);mutate(d);assert.throws(()=>decodeElectricityPairs(d));
 }
});
test('reject altered bytes and size',async()=>{
 const b=Buffer.from(body);b[0]=32;
 await assert.rejects(loadElectricityPairs(async()=>new Response(b)),/checksum/);
 await assert.rejects(loadElectricityPairs(async()=>new Response(body.subarray(1))),/size mismatch/);
});
