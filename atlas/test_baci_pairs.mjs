import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {decodeBaciPairs,loadBaciPairs,baciIncident} from './baci-pairs.mjs';
const body=await readFile(new URL('./samples/baci-pairs-2023.json',import.meta.url)),doc=JSON.parse(body);
test('full pinned BACI archive and actual directed totals',async()=>{
 const d=await loadBaciPairs(async()=>new Response(body));
 assert.equal(d.index.size,30121);assert.equal(d.codes.size,226);assert.equal(d.productRows,11641922);
 assert.equal(d.index.get('724:251').value,61929517467);assert.equal(d.index.get('251:724').value,46781298006);
 assert.equal(d.index.get('724:251').productRows,5130);assert.equal(d.index.get('251:724').productRows,5215);
});
test('publisher identities, exact year and incident direction',()=>{
 const d=decodeBaciPairs(doc),q=baciIncident(d,'724',2023);
 assert.ok(q.incoming.every(r=>r.to==='724'));assert.ok(q.outgoing.every(r=>r.from==='724'));
 assert.equal(q.observedCount,q.incoming.length+q.outgoing.length);
 assert.ok(q.outgoing.every((r,i,a)=>i===0||a[i-1].value>=r.value));
 assert.equal(baciIncident(d,'724',2024),null);assert.equal(baciIncident(d,'ESP',2023),null);
 assert.equal(d.codes.get('251').iso3,'FRA');assert.equal(d.index.has('724:250'),false);
});
test('reject duplicates, incorrect units, fractions and source-row counts',()=>{
 for(const mutate of [x=>x.unit='GWh',x=>x.rows[1]=x.rows[0],x=>x.rows[0][2]=0.1,x=>x.rows[0][2]=-1,x=>x.rows[0][3]++,x=>x.rows[0][0]='ESP']){
  const d=structuredClone(doc);mutate(d);assert.throws(()=>decodeBaciPairs(d));
 }
});
test('reject altered bytes and truncated data',async()=>{
 const b=Buffer.from(body);b[0]=32;
 await assert.rejects(loadBaciPairs(async()=>new Response(b)),/checksum/);
 await assert.rejects(loadBaciPairs(async()=>new Response(body.subarray(1))),/size mismatch/);
});
