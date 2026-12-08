import {test} from 'node:test';
import assert from 'node:assert/strict';
import {REGION,validateRegion,storyStep,chapterView,allocationSegments,WATER_ALLOCATION,regionalConnections,frameRegion,playbackAllowed} from './regional-story.mjs';
test('regional references are coherent and all story links resolve',()=>{assert.equal(validateRegion(),true);assert.equal(Object.keys(REGION.nodes).length,8);assert.equal(REGION.links.length,7);assert.equal(storyStep('coast',0).focus,'airport');assert.equal(storyStep('salt',1).focus,'rosa');assert.equal(storyStep('salt',2),null);});
test('rejects nonexistent endpoints and unrecognized link type',()=>{const r=structuredClone(REGION);r.links[0].b='unknown';assert.throws(()=>validateRegion(r));const s=structuredClone(REGION);s.links[0].type='measured';assert.throws(()=>validateRegion(s));});

test('chapters use geographically distinct camera views',()=>{
 assert.notDeepEqual(chapterView('coast',0),chapterView('coast',2));
 assert.deepEqual(chapterView('water',0).center,[-.80,38.085]);
 assert.equal(chapterView('water',4),null);
 for(const [id,story] of Object.entries(REGION.stories))story.steps.forEach((s,i)=>{const v=chapterView(id,i);assert.ok(v.center.every(Number.isFinite)&&v.radius>0);});
});
test('historical water allocation conserves the authorized amount without inferring delivery',()=>{
 const parts=allocationSegments();assert.equal(WATER_ALLOCATION.year,2023);assert.equal(parts.reduce((n,p)=>n+p.value,0),40);assert.deepEqual(parts.map(p=>p.share),[.5,.5]);
 assert.throws(()=>allocationSegments({...WATER_ALLOCATION,released:30}));
 assert.throws(()=>allocationSegments({...WATER_ALLOCATION,authorized:0}));
 assert.equal(storyStep('water',2).allocation,true);assert.equal(storyStep('water',2).links.length,0);
});

test('network overview includes all documented links without inventing relationships',()=>{
 const overview=storyStep('overview',0);
 assert.equal(overview.links.length,REGION.links.length);
 assert.deepEqual(frameRegion('overview',0).center,[-.715,38.17]);
 assert.deepEqual(regionalConnections('torrevieja').map(e=>[e.peer,e.direction]),[['airport','both'],['alicante','both']]);
 assert.equal(regionalConnections('mata')[0].direction,'out');
 assert.equal(regionalConnections('rosa')[0].direction,'in');
 assert.deepEqual(regionalConnections('unknown'),[]);
});
test('playback requires active visible regional view and honors reduced motion',()=>{
 const state={active:true,playing:true,visible:true,city:false,regional:true,reduced:false};
 assert.equal(playbackAllowed(state),true);
 for(const key of ['active','playing','visible','regional'])assert.equal(playbackAllowed({...state,[key]:false}),false);
 for(const key of ['city','reduced'])assert.equal(playbackAllowed({...state,[key]:true}),false);
});
