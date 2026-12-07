import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {loadMinerals,decodeMinerals,parseMineralValue,mineralSlice} from './minerals.mjs';
const file=new URL('./samples/usgs-minerals.json',import.meta.url),raw=await readFile(file);
const catalog=await loadMinerals(async url=>{assert.equal(url.href,file.href);return new Response(raw);});
const lithium=[...catalog.groups.values()].find(g=>g.chapter==='LITHIUM'&&g.detail==='Mine production');
test('complete source world table preserves all records and chapters',()=>{
 assert.equal(catalog.count,3303);assert.equal(catalog.groups.size,377);
 assert.equal(new Set([...catalog.groups.values()].map(g=>g.chapter)).size,83);
 assert.equal(new Set([...catalog.groups.values()].map(g=>g.commodity)).size,90);
 assert.ok([...catalog.groups.values()].every(g=>g.unit.trim()));
});
test('lithium 2025 ranks exact source series, estimates and exclusions',()=>{
 const r=mineralSlice(catalog,lithium.id,2025);
 assert.equal(r.group.unit,'metric tons');
 assert.equal(r.ranked[0].country,'Australia');assert.equal(r.ranked[0].value,92000);assert.equal(r.ranked[0].estimate,true);
 assert.equal(r.other.find(x=>x.country==='United States').status,'withheld');
 assert.equal(r.rounded.rows.find(x=>x.country==='World total').value,290000);
 assert.match(r.rounded.rows.find(x=>x.country==='World total').notes,/Excludes U.S. production/);
 assert.equal(mineralSlice(catalog,lithium.id,2022).count,0);
 assert.equal(r.rounded.group.detail,'Mine production: rounded');assert.equal(r.aggregates.length,1);assert.equal(r.aggregates[0].country,'Other countries');
 assert.ok(r.ranked.every(x=>!x.aggregate));
});
test('bounds, ranges, symbols and exact zeros cannot mix',()=>{
 assert.deepEqual(parseMineralValue('0'),{status:'numeric',value:0});
 assert.deepEqual(parseMineralValue('—'),{status:'source_zero',value:0});
 assert.deepEqual(parseMineralValue('>540,000'),{status:'bound',value:null,interval:{lower:540000,upper:null,lowerInclusive:false,upperInclusive:false}});
 assert.deepEqual(parseMineralValue('<200,000'),{status:'bound',value:null,interval:{lower:0,upper:200000,lowerInclusive:true,upperInclusive:false}});
 assert.deepEqual(parseMineralValue('330 - 390'),{status:'range',value:null,interval:{lower:330,upper:390,lowerInclusive:true,upperInclusive:true}});
 assert.deepEqual(parseMineralValue('12,345.6'),{status:'numeric',value:12345.6});
 for(const [raw,status] of [['Large','qualitative'],['s','source_symbol'],['NA','not_available'],['W','withheld'],['XX','inconsistent_aggregate']]){
  assert.deepEqual(parseMineralValue(raw),{status,value:null});
 }
});
test('separate commodity bases and source years; no cross-unit aggregation',()=>{
 const groups=[...catalog.groups.values()].filter(g=>g.chapter==='IRON ORE');
 assert.ok(groups.length>3);assert.ok(new Set(groups.map(g=>g.detail)).size>3);
 const reserves=[...catalog.groups.values()].find(g=>g.chapter==='LITHIUM'&&g.statistic==='Reserves'&&g.detail==='Reserves');
 assert.ok(reserves);assert.notEqual(reserves.id,lithium.id);
 assert.equal(mineralSlice(catalog,reserves.id,2024).count,0);
});
test('checksum and duplicate source records fail closed',async()=>{
 const changed=Buffer.from(raw);changed[0]=0;
 await assert.rejects(loadMinerals(async()=>new Response(changed)),/checksum/);
 const doc=JSON.parse(raw);doc.groups[0].rows.push(doc.groups[0].rows[0]);
 assert.throws(()=>decodeMinerals(doc),/Invalid mineral record/);
 assert.throws(()=>mineralSlice(catalog,-1,2025));
});
