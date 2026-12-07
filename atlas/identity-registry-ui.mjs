import {loadIdentityRegistry} from './identity-registry.mjs';
const $=id=>document.getElementById(id);
const el=(tag,text='')=>{const n=document.createElement(tag);n.textContent=text;return n;};
let registry=null;
function render(){
  $('peers').replaceChildren();$('anchors').replaceChildren();
  $('decision').textContent='';$('reason').textContent='';$('validity').textContent='';
  const r=registry.inspect($('identity').value);
  if(!r){$('decision').textContent='No identity in this selection.';return;}
  $('decision').textContent=r.node.id+' · '+r.node.label+' · '+r.review.status+' · Join prohibited';
  $('reason').textContent=r.review.reason;
  $('validity').textContent='Validity: unknown, not unbounded. Method: '+r.review.method+'.';
  for(const a of r.anchors)$('anchors').append(el('p',a.id+' · '+a.label+' · '+a.kind));
  if(!r.anchors.length)$('anchors').append(el('p','No geographic candidate.'));
  for(const p of r.peerCandidates){
    const row=el('tr');
    for(const text of [p.node.id,p.node.label,p.status,p.anchor,'Prohibited'])row.append(el('td',text));
    $('peers').append(row);
  }
}
function refresh(preferred=null){
  const list=registry.list({namespace:$('namespace').value,status:$('reviewStatus').value});
  $('identity').replaceChildren();
  for(const n of list){const o=el('option',n.label+' · '+n.id);o.value=n.id;$('identity').append(o);}
  if(preferred&&list.some(n=>n.id===preferred))$('identity').value=preferred;
  $('identity').disabled=!list.length;
  $('summary').textContent=list.length+' identities in selection';
  render();
}
async function init(){
  try{
    registry=await loadIdentityRegistry();
    $('status').textContent=registry.list().length+' source identities · '+registry.statuses.candidate+' candidates · '+registry.statuses.scope_mismatch+' scope holds · '+registry.statuses.unresolved+' unresolved · '+registry.statuses.aggregate+' aggregates';
    $('provenance').textContent=JSON.stringify({version:registry.version,geometry:registry.geometry,sourcePins:registry.sourcePins,policy:'review_only_no_identity_merge'},null,2);
    for(const id of ['namespace','reviewStatus','identity'])$(id).disabled=false;
    const requested=new URLSearchParams(location.search).get('node');
    for(const id of ['namespace','reviewStatus'])$(id).addEventListener('change',()=>refresh());
    $('identity').addEventListener('change',render);
    refresh(requested||'eurostat:ES');
  }catch(e){$('status').textContent='Registry rejected: '+e.message;for(const id of ['namespace','reviewStatus','identity'])$(id).disabled=true;}
}
init();
