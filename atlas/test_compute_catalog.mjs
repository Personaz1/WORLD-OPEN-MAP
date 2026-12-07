import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {CATALOG,loadComputeCatalog,territoryCompute} from './compute-catalog.mjs';
const fetchLocal=async url=>new Response(await readFile(url));
const selected={iso3:'NLD',name:'Netherlands'},boundaries=[{properties:selected}];
test('exact checked-in source samples and independent scopes',async()=>{
  const c=await loadComputeCatalog(fetchLocal);assert.equal(c.id,CATALOG.id);assert.equal(c.series.size,2);
  assert.equal(c.series.get('NLD').rows.at(-1).value,5664);assert.equal(c.series.get('IRL').rows.at(-1).value,7663);
  assert.notEqual(c.series.get('NLD').kind,c.series.get('IRL').kind);
});
test('same-length corruption rejected',async()=>{
  await assert.rejects(loadComputeCatalog(async url=>{const b=await readFile(url);b[0]=32;return new Response(b);}),/checksum/);
});
test('oversize and truncated response rejected',async()=>{
  for(const delta of [-1,1])await assert.rejects(loadComputeCatalog(async url=>new Response(new Uint8Array((await readFile(url)).length+delta))),/size mismatch/);
});
test('missing response rejected',async()=>assert.rejects(loadComputeCatalog(async()=>new Response(null,{status:404})),/unavailable/));
test('unique ISO3 association carries explicit scope and provisional flag',async()=>{
  const r=territoryCompute(await loadComputeCatalog(fetchLocal),selected,boundaries);
  assert.equal(r.status,'code_match_only');assert.equal(r.latest.release_status,'provisional');assert.equal(r.latest.year,2025);
});
test('ambiguous and stale selection rejected',async()=>{
  const c=await loadComputeCatalog(fetchLocal);assert.equal(territoryCompute(c,selected,[...boundaries,{properties:{iso3:'NLD'}}]).status,'ambiguous_geography');assert.equal(territoryCompute(c,{...selected},boundaries).status,'ambiguous_geography');
});
test('unknown geography, no selection and unavailable catalog remain distinct',async()=>{
  const c=await loadComputeCatalog(fetchLocal);assert.equal(territoryCompute(c,{iso3:'ESP'},[]).status,'no_sample');assert.equal(territoryCompute(c,null,[]).status,'no_selection');assert.equal(territoryCompute(null,selected,boundaries).status,'unavailable');
});
