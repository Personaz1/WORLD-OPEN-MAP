import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {decodeIdentityRegistry,loadIdentityRegistry} from './identity-registry.mjs';
const body=await readFile(new URL('./samples/identity-registry.json',import.meta.url)),doc=JSON.parse(body);
const d=decodeIdentityRegistry(doc);
test('full pinned registry, source identities and candidate counts',async()=>{
 const r=await loadIdentityRegistry(async()=>new Response(body));
 assert.deepEqual(r.counts,{wdi:266,baci:226,eurostat:27,ember:224});
 assert.equal(r.list().length,743);assert.equal(r.list({status:'candidate'}).length,646);
 assert.equal(r.list({status:'aggregate'}).length,64);
});
test('same anchor remains review only across four namespaces',()=>{
 const r=d.inspect('eurostat:ES');
 assert.equal(r.review.status,'candidate');assert.equal(r.review.join_allowed,false);
 assert.equal(r.review.valid_from,null);assert.equal(r.review.valid_to,null);
 assert.equal(r.anchors[0].id,'ne:1159320587');
 for(const id of ['baci:724','wdi:ESP','ember:ESP'])assert.ok(r.peerCandidates.some(p=>p.node.id===id&&!p.join_allowed));
 assert.equal(d.canJoin('eurostat:ES','baci:724',2023),false);
 assert.equal(d.inspect('ESP'),null);
});
test('scope holds, aggregates and unresolved aliases never promote to joins',()=>{
 for(const id of ['baci:251','wdi:FRA','ember:NOR','wdi:XKX'])assert.equal(d.inspect(id).review.status,'scope_mismatch');
 assert.equal(d.inspect('eurostat:EL').review.status,'unresolved');
 assert.equal(d.inspect('wdi:WLD').review.status,'aggregate');
 assert.equal(d.inspect('wdi:WLD').anchors.length,0);
 assert.equal(d.list({namespace:'eurostat',status:'scope_mismatch'}).length,1);
});
test('tampering with policy, validity, duplicate identity and references rejects',()=>{
 for(const mutate of [x=>x.links[0].join_allowed=true,x=>x.links[0].valid_from=1960,x=>x.nodes[1]=x.nodes[0],x=>x.links[0].candidates=['ne:0'],x=>x.policy='merge',x=>x.reference_geometry='current']){
  const x=structuredClone(doc);mutate(x);assert.throws(()=>decodeIdentityRegistry(x));
 }
 assert.throws(()=>d.list({namespace:'unknown'}));
});
test('byte and hash guards reject changed archive',async()=>{
 const b=Buffer.from(body);b[0]=32;
 await assert.rejects(loadIdentityRegistry(async()=>new Response(b)),/checksum/);
 await assert.rejects(loadIdentityRegistry(async()=>new Response(body.subarray(1))),/size mismatch/);
});
