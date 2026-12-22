import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {loadResourceRents,decodeResourceRents,resourceRows,resourceColor,isResourceView,RESOURCE_VIEWS} from './resources.mjs';
import {decodeEmberYearly,emberJoin} from './ember-yearly.mjs';
import {normalizeLegacyBoundaries} from './globe-geo.mjs';
import {modeForLayer,modeLayer} from './workspace.mjs';
const file=new URL('./samples/resource-rents.json',import.meta.url),raw=await readFile(file);
const catalog=await loadResourceRents(async url=>{assert.equal(url.href,file.href);return new Response(raw);});
const read=async p=>JSON.parse(await readFile(new URL(p,import.meta.url)));
const boundaries=normalizeLegacyBoundaries(await read('../data/ne110.countries.json'));
const ember=decodeEmberYearly(await read('./samples/ember-yearly.json'));
const query=(view,year=2021,geo=boundaries)=>resourceRows({boundaries:geo,catalog,electricity:emberJoin(geo,ember,year),year,view});
test('pinned resource archive preserves real source counts and country estimates',()=>{
 assert.equal(catalog.observationCount,67538);assert.equal(catalog.entries.size,266);assert.equal(catalog.lastNumericYear,2021);
 assert.equal(catalog.entries.get('WLD').kind,'publisher_aggregate');
 assert.equal(query('rent-total').rows.get('ESP').value,0.115181021827658);
 assert.equal(query('rent-minerals').rows.get('ESP').value,0.0964957986887776);
 assert.equal(query('rent-coal').rows.get('ESP').value,0);
 assert.equal(query('rent-total').rows.get('ESP').kind,'publisher_estimate');
 assert.equal(query('rent-total').rows.get('ESP').unit,'% of GDP');
});
test('exact-year unavailability, missingness and research holds',()=>{
 assert.equal(query('rent-total',2025).rows.size,0);
 assert.equal(query('rent-total',2025).held.get('ESP'),'year_unavailable');
 assert.equal(query('rent-total',2021,[{properties:{iso3:'FRA'}}]).held.get('FRA'),'research_hold');
 const f=boundaries.find(f=>f.properties.iso3==='ESP');
 assert.equal(query('rent-total',2021,[f,f]).held.get('ESP'),'ambiguous_code');
 assert.equal(query('rent-total',2021,[{properties:{iso3:'WLD'}}]).held.get('WLD'),'not_matched_economy');
 assert.notEqual(resourceColor(0,'rent-coal'),resourceColor(null,'rent-coal'));
});
test('nine physical generation sources reuse admitted Ember records, not capacity',()=>{
 const e=emberJoin(boundaries,ember,2025).matched.get('ESP');
 assert.ok(e);
 for(const [key,s] of Object.entries(RESOURCE_VIEWS).filter(([,s])=>s.kind==='fuel')){
  const row=query(key,2025).rows.get('ESP');
  assert.equal(row?.value??null,e.mix[s.key]);if(row)assert.equal(row.unit,'TWh');
 }
 assert.equal(query('fuel-6',1960).rows.size,0);
 assert.equal(query('fuel-6',2025,[{properties:{iso3:'FRA'}}]).held.get('FRA'),'research_hold');
 assert.equal(Object.keys(RESOURCE_VIEWS).length,15);
});
test('native workspace mode and fixed resource colors',()=>{
 assert.equal(modeForLayer('rent-oil'),'resources');assert.equal(modeForLayer('fuel-6'),'resources');
 assert.equal(modeLayer('resources',['fuel-6']),'fuel-6');
 assert.equal(modeLayer('resources',['rent-total','fuel-6']),'rent-total');
 assert.notEqual(resourceColor(1,'rent-oil'),resourceColor(20,'rent-oil'));
 assert.equal(isResourceView('constructor'),false);
 assert.throws(()=>query('constructor'));
});
test('reject altered archive, invalid classes and out-of-vintage numbers',async()=>{
 const changed=Buffer.from(raw);changed[0]=0;
 await assert.rejects(loadResourceRents(async()=>new Response(changed)),/checksum/);
 const doc=JSON.parse(raw);doc.series[0].values[0][55]=1;
 assert.throws(()=>decodeResourceRents(doc),/Invalid resource value/);
 const duplicate=JSON.parse(raw);duplicate.series[1].code=duplicate.series[0].code;
 assert.throws(()=>decodeResourceRents(duplicate),/Invalid resource series/);
});
