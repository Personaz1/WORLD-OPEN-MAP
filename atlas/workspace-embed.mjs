// Standalone tools remain unchanged when not embedded in World Command.
if(window.parent!==window){
  document.addEventListener('click',event=>{
    const a=event.target?.closest?.('a[href]');
    if(!a||event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||a.target==='_blank')return;
    let url;try{url=new URL(a.href);}catch{return;}
    if(url.origin!==location.origin){
      if(['http:','https:'].includes(url.protocol)){a.target='_blank';a.rel='noopener noreferrer';}
      return;
    }
    const allowed=['/atlas/','/atlas/index.html','/atlas','/atlas/demography.html','/atlas/energy.html','/atlas/compute.html','/atlas/scenario.html','/atlas/world-graph.html','/atlas/electricity-pairs.html','/atlas/merchandise-pairs.html','/atlas/civil-graph.html','/atlas/identity-registry.html'];
    if(!allowed.includes(url.pathname))return;
    event.preventDefault();
    window.parent.postMessage({type:'civilization-workspace-navigation',path:url.pathname,year:url.searchParams.get('year'),node:url.searchParams.get('node')},location.origin);
  },true);
}
