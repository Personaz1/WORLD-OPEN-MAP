import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {decodeTrade,loadTrade,tradeJoin,tradeBalance,tradeView,tradeColor} from './wdi-trade.mjs';
import {normalizeLegacyBoundaries} from './globe-geo.mjs';
const body=await readFile(new URL('./samples/wdi-trade.json',import.meta.url)),doc=JSON.parse(body);
const geo=normalizeLegacyBoundaries(JSON.parse(await readFile(new URL('../data/ne110.countries.json',import.meta.url))));
test('pinned full paired archive and actual values',async()=>{
 const d=await loadTrade(async()=>new Response(body));
 assert.equal(d.index.size,266);assert.equal(d.observationCount,22938);assert.equal(d.rowCount,35112);
 const e=d.index.get('ESP').get(2025);
 assert.equal(e.exports,698476476631.372);assert.equal(e.imports,625571094598.823);
 assert.equal(e.balance,e.exports-e.imports);
 assert.equal(d.index.get('WLD').get(2025).exports,34890517618618.1);
});
test('balance sign, zero and explicit missing operands',()=>{
 assert.equal(tradeBalance(10,20),-10);assert.equal(tradeBalance(0,0),0);
 assert.equal(tradeBalance(null,20),null);assert.equal(tradeBalance(10,null),null);
 assert.equal(tradeBalance(-1,5),null);
 assert.notEqual(tradeColor(-1e9,'trade-balance'),tradeColor(1e9,'trade-balance'));
 assert.notEqual(tradeColor(0,'trade-balance'),tradeColor(null,'trade-balance'));
});
test('exact-year real geography and separate map views',()=>{
 const d=decodeTrade(doc),j=tradeJoin(geo,d,2025);
 assert.equal(j.total,177);assert.equal(j.matched.get('ESP').exports,698476476631.372);
 assert.equal(j.matched.has('WLD'),false);
 const f=iso3=>({properties:{iso3}}),h=tradeJoin([f('ESP'),f('ESP'),f('WLD'),f('FRA')],d,2025);
 assert.equal(h.matched.size,0);assert.equal(h.held.get('ESP'),'ambiguous_code');
 const m={matched:new Map([['A',{exports:0,imports:null,balance:null}],['B',{exports:1,imports:2,balance:-1}]])};
 assert.equal(tradeView(m,'trade-exports').size,2);assert.equal(tradeView(m,'trade-balance').size,1);assert.equal(tradeView(m,'trade-balance').get('B').value,-1);
});
test('invalid schema, values and identity rejected',()=>{
 for(const mutate of [x=>x.unit='constant_USD',x=>x.series[0].exports[0]=-1,x=>x.series[1].code=x.series[0].code,x=>x.obs_status_encoding='unknown']){
  const d=structuredClone(doc);mutate(d);assert.throws(()=>decodeTrade(d));
 }
});
test('archive integrity rejects changed bytes',async()=>{
 const b=Buffer.from(body);b[0]=32;
 await assert.rejects(loadTrade(async()=>new Response(b)),/checksum/);
 await assert.rejects(loadTrade(async()=>new Response(body.subarray(1))),/size mismatch/);
});
