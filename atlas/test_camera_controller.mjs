import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createCameraController} from './camera-controller.mjs';
function fixture(createGlobe,allowGlobe){
  const flatCanvas={hidden:false},globeCanvas=new EventTarget(),mode=new EventTarget(),status={textContent:''};
  mode.options=[{value:'flat',disabled:false},{value:'globe',disabled:false}];mode.value='flat';
  let globe=null,draws=0;
  const controller=createCameraController({flatCanvas,globeCanvas,mode,status,createGlobe,allowGlobe,onGlobe:g=>{globe=g;},redraw:()=>draws++});
  return {flatCanvas,globeCanvas,mode,status,controller,get globe(){return globe;},get draws(){return draws;}};
}
const candidate=()=>({scheduled:0,stopped:0,schedule(){this.scheduled++;},stop(){this.stopped++;}});
test('initialization failure leaves flat map visible and disables globe',async()=>{
  const f=fixture(async()=>{throw Error('No WebGL');});
  assert.equal(await f.controller.init(),false);assert.equal(f.globe,null);assert.equal(f.mode.value,'flat');
  assert.equal(f.flatCanvas.hidden,false);assert.equal(f.globeCanvas.hidden,true);assert.equal(f.mode.options[1].disabled,true);assert.match(f.status.textContent,/unavailable/);
});
test('successful initialization, manual camera switches and context loss',async()=>{
  const g=candidate(),f=fixture(async()=>g);assert.equal(await f.controller.init(),true);assert.equal(f.globe,g);assert.equal(f.flatCanvas.hidden,true);
  f.mode.value='flat';f.mode.dispatchEvent(new Event('change'));assert.equal(f.flatCanvas.hidden,false);
  f.mode.value='globe';f.mode.dispatchEvent(new Event('change'));assert.equal(f.flatCanvas.hidden,true);
  f.globeCanvas.dispatchEvent(new Event('webglcontextlost'));assert.equal(f.globe,null);assert.equal(g.stopped,1);assert.equal(f.flatCanvas.hidden,false);assert.equal(f.mode.options[1].disabled,true);assert.match(f.status.textContent,/context lost/);
  f.globeCanvas.dispatchEvent(new Event('webglcontextlost'));assert.equal(g.stopped,1);assert.equal(await f.controller.init(),false);
});
test('loss during asynchronous initialization discards late renderer',async()=>{
  let resolve;const f=fixture(()=>new Promise(r=>resolve=r)),g=candidate();const pending=f.controller.init();
  f.globeCanvas.dispatchEvent(new Event('webglcontextlost'));resolve(g);assert.equal(await pending,false);assert.equal(g.stopped,1);assert.equal(f.globe,null);assert.equal(f.mode.value,'flat');assert.equal(g.scheduled,0);
});
test('shutdown exception cannot block flat fallback',async()=>{
  const g={schedule(){},stop(){throw Error('lost renderer');}},f=fixture(async()=>g);await f.controller.init();
  f.globeCanvas.dispatchEvent(new Event('webglcontextlost'));assert.equal(f.globe,null);assert.equal(f.flatCanvas.hidden,false);assert.equal(f.globeCanvas.hidden,true);
});

test('unsupported thematic mode forces visible flat map and restores globe option on exit',async()=>{
 let allowed=true;const g=candidate(),f=fixture(async()=>g,()=>allowed);await f.controller.init();
 allowed=false;f.controller.sync();assert.equal(f.mode.value,'flat');assert.equal(f.flatCanvas.hidden,false);assert.equal(f.globeCanvas.hidden,true);assert.equal(f.mode.options[1].disabled,true);
 f.mode.value='globe';f.controller.sync();assert.equal(f.mode.value,'flat');
 allowed=true;f.controller.sync();assert.equal(f.mode.options[1].disabled,false);assert.equal(f.mode.value,'flat');
 f.mode.value='globe';f.controller.sync();assert.equal(f.flatCanvas.hidden,true);
});
test('unsupported mode during initialization stays flat',async()=>{
 const f=fixture(async()=>candidate(),()=>false);await f.controller.init();assert.equal(f.mode.value,'flat');assert.equal(f.globeCanvas.hidden,true);
});
