import {test} from 'node:test';
import assert from 'node:assert/strict';
import {REGION,validateRegion,storyStep} from './regional-story.mjs';
test('regional references are coherent and all story links resolve',()=>{assert.equal(validateRegion(),true);assert.equal(Object.keys(REGION.nodes).length,7);assert.equal(REGION.links.length,6);assert.equal(storyStep('coast',0).focus,'airport');assert.equal(storyStep('salt',1).focus,'rosa');assert.equal(storyStep('salt',2),null);});
test('rejects nonexistent endpoints and unrecognized link type',()=>{const r=structuredClone(REGION);r.links[0].b='unknown';assert.throws(()=>validateRegion(r));const s=structuredClone(REGION);s.links[0].type='measured';assert.throws(()=>validateRegion(s));});
