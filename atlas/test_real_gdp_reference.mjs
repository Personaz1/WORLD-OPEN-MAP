import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {decodeRealGdpReference,loadRealGdpReference,realGdpJoin,realGdpGrowth,realGdpColor} from './real-gdp-reference.mjs';
import {normalizeLegacyBoundaries} from './globe-geo.mjs';
const body=await readFile(new URL('./samples/real-gdp-reference.json',import.meta.url)),doc=JSON.parse(body);
const geo=normalizeLegacyBoundaries(JSON.parse(await readFile(new URL('../data/ne110.countries.json',import.meta.url))));
test('direct API archive retains all rows, nulls and provider status',async()=>{
  const d=await loadRealGdpReference(async()=>new Response(body));
  assert.equal(d.index.size,266);assert.equal(d.rowCount,17556);assert.equal(d.observationCount,14561);
  const rows=[...d.index.values()].flatMap(m=>[...m.values()]);
  assert.equal(rows.filter(r=>r.availability==='reported_null').length,2995);
  assert.ok(rows.every(r=>r.api_obs_status===''));assert.equal(d.index.get('WLD').get(2025).value,99658553419775.2);
  assert.equal(d.entries.HIC.code2,'XD');assert.equal(d.entries.INX.kind,'publisher_aggregate');
});
test('real year-on-year growth from consecutive same-vintage estimates',()=>{
  const d=decodeRealGdpReference(doc),growth=realGdpGrowth(d,'ESP',2025);
  assert.ok(Math.abs(growth-100*(1468952188359.05/1428595035672.37-1))<1e-10);
  assert.equal(realGdpGrowth(d,'ESP',1960),null);
  const r=d.index.get('ESP').get(2024);r.value=0;assert.equal(realGdpGrowth(d,'ESP',2025),null);
  r.value=1;r.api_obs_status='F';assert.equal(realGdpGrowth(d,'ESP',2025),null);
});
test('real geography and missing observations stay distinct',()=>{
  const d=decodeRealGdpReference(doc),j=realGdpJoin(geo,d,2025);
  assert.equal(j.total,177);assert.equal(j.matched.get('ESP').value,1468952188359.05);
  assert.equal(j.matched.has('WLD'),false);
  const f=iso3=>({properties:{iso3}}),h=realGdpJoin([f('ESP'),f('ESP'),f('WLD'),f('PRK'),f('FRA')],d,2025);
  assert.equal(h.matched.size,0);assert.equal(h.held.get('ESP'),'ambiguous_code');assert.equal(h.held.get('PRK'),'reported_null');assert.equal(h.held.get('FRA'),'research_hold');
});
test('malformed archive rejects wrong unit, status, alias and counts',()=>{
  for(const mutate of [x=>x.unit='current_USD',x=>x.series[0].obs_status[0]='F',x=>x.series[1].code2=x.series[0].code2,x=>x.row_count--]){
    const d=structuredClone(doc);mutate(d);assert.throws(()=>decodeRealGdpReference(d));
  }
});
test('pinned bytes and distinct zero color',async()=>{
  const b=Buffer.from(body);b[0]=32;
  await assert.rejects(loadRealGdpReference(async()=>new Response(b)),/checksum/);
  await assert.rejects(loadRealGdpReference(async()=>new Response(body.subarray(1))),/size mismatch/);
  assert.notEqual(realGdpColor(0),realGdpColor(null));
});
