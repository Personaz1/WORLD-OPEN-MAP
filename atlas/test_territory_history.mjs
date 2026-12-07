import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHistoryQuery,lineSegments,historyScale,HISTORY_METRICS} from './territory-history.mjs';
import {decodePopulationReference} from './population-reference.mjs';
import {decodeRealGdpReference} from './real-gdp-reference.mjs';
import {decodeEmberYearly} from './ember-yearly.mjs';
import {decodeTrade} from './wdi-trade.mjs';
import {normalizeLegacyBoundaries} from './globe-geo.mjs';
const read=async p=>JSON.parse(await readFile(new URL(p,import.meta.url)));
const boundaries=normalizeLegacyBoundaries(await read('../data/ne110.countries.json'));
const feature=code=>boundaries.find(f=>f.properties.iso3===code).properties;
const catalogs={population:decodePopulationReference(await read('./samples/population-reference.json')),realGdp:decodeRealGdpReference(await read('./samples/real-gdp-reference.json')),electricity:decodeEmberYearly(await read('./samples/ember-yearly.json')),trade:decodeTrade(await read('./samples/wdi-trade.json'))};
const run=(metric,features,more={})=>createHistoryQuery().query({boundaries,catalogs,metric,features,first:1960,last:2025,...more});
test('shared calendar, real historical population and common units',()=>{
 const r=run('population',[feature('ESP'),feature('IND')]);
 assert.equal(r.unit,'persons');assert.equal(r.series[0].points.length,66);
 assert.equal(r.series[0].points[0].value,30455000);assert.equal(r.series[0].points.at(-1).value,49355143);
 assert.equal(r.series[1].points.at(-1).value,1463865525);
 assert.equal(historyScale(r.series).min,0);
});
test('source coverage gaps and existing geographic holds preserved',()=>{
 const held={name:'Synthetic France code for admission test',iso3:'FRA'};
 const r=run('generation',[feature('ESP'),held],{boundaries:[...boundaries,{properties:held}]});
 assert.ok(r.series[0].points.slice(0,25).every(p=>p.value===null));
 assert.equal(r.series[0].points.at(-1).value,288.315);
 assert.ok(r.series[1].points.every(p=>p.value===null));
 assert.equal(r.series[1].points.at(-1).status,'research_hold');
 const duplicate=run('population',[feature('ESP')],{boundaries:[...boundaries,boundaries.find(f=>f.properties.iso3==='ESP')]});
 assert.equal(duplicate.series[0].points.at(-1).status,'ambiguous_code');
});
test('current real GDP, signed trade balance and missing source distinct',()=>{
 const r=run('real-gdp',[feature('ESP')]);assert.equal(r.series[0].points.at(-1).value,1468952188359.05);
 const t=run('balance',[feature('ESP'),feature('USA')]);assert.equal(t.series[0].points.at(-1).value,698476476631.372-625571094598.823);
 assert.ok(t.series[1].points.some(p=>p.value<0));assert.ok(historyScale(t.series).min<0);
 const m=run('nominal-gdp',[feature('ESP')]);assert.equal(m.sourceAvailable,false);assert.ok(m.series[0].points.every(p=>p.status==='source_unavailable'));
});
test('line segments preserve null gaps and observed zero',()=>{
 const points=[{year:1,value:0},{year:2,value:null},{year:3,value:2},{year:4,value:3},{year:5,value:null}];
 assert.deepEqual(lineSegments(points).map(s=>s.map(p=>p.year)),[[1],[3,4]]);
 assert.deepEqual(historyScale([{points:[{value:null}]}]),{min:0,max:1,hasData:false});
 assert.deepEqual(historyScale([{points:[{value:0}]}]),{min:0,max:1,hasData:true});
});
test('cache replacement and feature membership guard',()=>{
 const q=createHistoryQuery(),request={boundaries,catalogs,metric:'population',features:[feature('ESP')],first:2024,last:2025};
 assert.equal(q.query(request).series[0].points.at(-1).value,49355143);
 assert.equal(q.query({...request,catalogs:{}}).series[0].points.at(-1).value,null);
 assert.equal(q.query(request).series[0].points.at(-1).value,49355143);
 assert.equal(q.query({...request,features:[{...feature('ESP')}]}).series[0].points.at(-1).status,'unknown_feature');
 for(const patch of [{metric:'other'},{last:2300},{features:[feature('ESP'),feature('USA'),feature('IND')]}])assert.throws(()=>q.query({...request,...patch}));
 assert.equal(Object.keys(HISTORY_METRICS).length,11);
});
