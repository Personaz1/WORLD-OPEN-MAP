import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {decodeMinerals} from './minerals.mjs';
import {mineralMap,mineralColor,USGS_CODES} from './mineral-map.mjs';
import {normalizeLegacyBoundaries} from './globe-geo.mjs';
import {modeForLayer} from './workspace.mjs';
const read=async p=>JSON.parse(await readFile(new URL(p,import.meta.url)));
const catalog=decodeMinerals(await read('./samples/usgs-minerals.json'));
const boundaries=normalizeLegacyBoundaries(await read('../data/ne110.countries.json'));
const roster=await read('./samples/wdi-trade.json');
const group=[...catalog.groups.values()].find(g=>g.chapter==='LITHIUM'&&g.detail==='Mine production');
const run=(year=2025,geo=boundaries,id=group.id)=>mineralMap({catalog,id,year,boundaries:geo});
test('explicit crosswalk covers every nonaggregate USGS publisher label and classified codes',()=>{
 const labels=new Set([...catalog.groups.values()].flatMap(g=>g.rows.filter(r=>!r.aggregate).map(r=>r.country)));
 assert.equal(labels.size,115);assert.equal(Object.keys(USGS_CODES).length,115);
 assert.equal(new Set(Object.values(USGS_CODES)).size,115);
 const codes=new Set(roster.series.filter(s=>s.kind==='publisher_economy').map(s=>s.code));
 for(const name of labels)assert.ok(codes.has(USGS_CODES[name]),name);
 assert.equal(USGS_CODES['Congo (Kinshasa)'],'COD');assert.equal(USGS_CODES['Korea, Republic of'],'KOR');
});
test('actual lithium data are on map, US withheld remains nonnumeric, no aggregate allocations',()=>{
 const r=run();assert.equal(r.rows.get('AUS').value,92000);assert.equal(r.rows.get('CHN').value,62000);
 assert.equal(r.rows.get('USA').value,null);assert.equal(r.rows.get('USA').status,'withheld');
 assert.equal(r.rows.has('WLD'),false);assert.equal(r.max,92000);assert.equal(run(2024).max,r.max);
 assert.equal(r.rows.size+r.unmapped.length,group.rows.filter(x=>x.year===2025&&!x.aggregate).length);
 assert.equal(run(1960).rows.size,0);assert.equal(modeForLayer('minerals'),'resources');
});
test('missing geometry, duplicated code and held footprint are disclosed',()=>{
 const f=boundaries.find(x=>x.properties.iso3==='AUS');
 const r=run(2025,[f,f]);assert.equal(r.rows.size,0);
 assert.equal(r.unmapped.find(x=>x.code==='AUS').reason,'ambiguous_geometry');
 assert.equal(r.unmapped.find(x=>x.code==='CHN').reason,'no_reference_geometry');
 const france=[...catalog.groups.values()].find(g=>g.rows.some(r=>r.country==='France'&&r.year===2025));
 const h=run(2025,[{properties:{iso3:'FRA',name:'France'}}],france.id);
 assert.equal(h.unmapped.find(r=>r.code==='FRA').reason,'research_hold');
});
test('separate visual states for source zero, numeric, uncertainty and withheld',()=>{
 const get=status=>mineralColor({status,value:status==='numeric'?42:status==='source_zero'?0:null},42);
 assert.equal(new Set(['numeric','source_zero','withheld','range','qualitative'].map(get)).size,5);
 assert.equal(mineralColor(null,42),get('not_available'));
 const examples=[...catalog.groups.values()].flatMap(g=>g.rows);
 assert.equal(examples.filter(r=>r.status==='source_zero').length,161);
 assert.ok(examples.filter(r=>r.status==='bound'||r.status==='range').every(r=>r.value===null&&r.interval));
});

test('whole archive audit accounts for every source record without double counting',()=>{
 let mapped=0,unmapped=0,aggregates=0;const held={};
 for(const g of catalog.groups.values()){
  aggregates+=g.rows.filter(r=>r.aggregate).length;
  for(const year of [2023,2024,2025]){
   const r=run(year,boundaries,g.id);mapped+=r.rows.size;unmapped+=r.unmapped.length;
   for(const u of r.unmapped)held[u.country]=(held[u.country]??0)+1;
  }
 }
 assert.deepEqual({mapped,unmapped,aggregates},{mapped:2779,unmapped:66,aggregates:458});
 assert.deepEqual(held,{France:40,Norway:22,Bahrain:4});
 assert.equal(mapped+unmapped+aggregates,catalog.count);
});
