import {test} from 'node:test';
import assert from 'node:assert/strict';
import {decodeEarthquakes,eventFreshness,fetchEarthquakes,EARTHQUAKE_LAYER} from './live-earth.mjs';
const now=Date.now();
const event={type:'Feature',id:'test1',geometry:{type:'Point',coordinates:[10,20,8]},properties:{type:'earthquake',mag:4.2,time:now-60000,updated:now-30000,place:'Example',status:'reviewed'}};
const doc={type:'FeatureCollection',metadata:{generated:now-1000,count:1},features:[event]};
test('recent source observations are distinct from world year and preserve event metadata',()=>{
 const s=decodeEarthquakes(doc,now);assert.equal(s.records.length,1);assert.equal(s.records[0].depthKm,8);assert.equal(s.records[0].time,event.properties.time);assert.equal(eventFreshness(s,now),'recent');assert.equal(eventFreshness(s,now+EARTHQUAKE_LAYER.staleMs),'stale');assert.equal(eventFreshness(null,now),'unavailable');assert.equal(s.records[0].url,'https://earthquake.usgs.gov/earthquakes/eventpage/test1');
});
test('bad geometry, duplicate records, future events, non-earthquakes excluded',()=>{
 const rows=[event,event,{...event,id:'bad',geometry:null},{...event,id:'future',properties:{...event.properties,time:now+600000}},{...event,id:'other',properties:{...event.properties,type:'explosion'}}];
 const r=decodeEarthquakes({...doc,features:rows,metadata:{...doc.metadata,count:rows.length}},now);assert.equal(r.records.length,1);
 assert.throws(()=>decodeEarthquakes({...doc,metadata:{...doc.metadata,count:2}},now),/Invalid/);
});
test('fixed source, bounded feed and rejection of failures',async()=>{
 const r=await fetchEarthquakes(async(url,opts)=>{assert.equal(url,EARTHQUAKE_LAYER.source);assert.equal(opts.credentials,'omit');assert.equal(opts.redirect,'error');return new Response(JSON.stringify(doc));});assert.equal(r.records.length,1);
 await assert.rejects(fetchEarthquakes(async()=>new Response(new Uint8Array(EARTHQUAKE_LAYER.maxBytes+1))),/exceeds/);
 await assert.rejects(fetchEarthquakes(async()=>new Response('no',{status:503})),/unavailable/);
});
