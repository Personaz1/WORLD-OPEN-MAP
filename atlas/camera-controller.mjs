// Camera lifecycle is independent from map data and selection state.
export function createCameraController({flatCanvas,globeCanvas,mode,status,redraw,onGlobe,createGlobe,allowGlobe=()=>true}) {
  const option=[...mode.options].find(o=>o.value==='globe');
  if(!option)throw Error('Missing globe camera option');
  let view=null,unavailable=false,started=false;
  option.disabled=true;mode.value='flat';flatCanvas.hidden=false;globeCanvas.hidden=true;
  function sync(){
    const permitted=!!view&&allowGlobe();
    option.disabled=!permitted;
    if(!permitted)mode.value='flat';
    const enabled=permitted&&mode.value==='globe';
    flatCanvas.hidden=enabled;globeCanvas.hidden=!enabled;
    redraw();if(enabled&&view)view.schedule();
  }
  function stop(candidate){
    // Failure in a lost renderer must not prevent the flat fallback.
    try{candidate?.stop();}catch(err){console.warn('Globe shutdown failed',err);}
  }
  function fallback(message){
    if(unavailable)return;
    unavailable=true;const previous=view;view=null;onGlobe(null);
    option.disabled=true;mode.value='flat';status.textContent=message;
    stop(previous);sync();
  }
  globeCanvas.addEventListener('webglcontextlost',()=>fallback('WebGL context lost; flat map remains available. Reload to retry 3D.'));
  mode.addEventListener('change',sync);
  async function init(){
    if(started||unavailable)return false;started=true;
    let candidate;
    try{candidate=await createGlobe();}
    catch(err){fallback('WebGL unavailable; flat map remains available.');return false;}
    // The context may have been lost while the module/renderer was initializing.
    if(unavailable){stop(candidate);return false;}
    view=candidate;onGlobe(view);option.disabled=false;mode.value='globe';
    status.textContent='Local WebGL · drag to rotate';sync();return true;
  }
  return {init,sync};
}
