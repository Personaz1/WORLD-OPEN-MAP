import {contractForInventory} from './world-meaning.mjs';
import {loadInventory,searchInventory} from './development.mjs';
export function createInventoryPanel(doc){
 const $=id=>doc.getElementById(id),root=$('sourceInventory'),node=(tag,t='')=>{const el=doc.createElement(tag);el.textContent=t;return el;};
 let inventory=null,pending=false;
 function render(){
  if(!inventory)return;
  const r=searchInventory(inventory,$('inventoryQuery').value,$('inventoryOrigin').value);
  $('inventoryStatus').textContent=inventory.rows.length.toLocaleString('en')+' registry entries · '+inventory.contractCount+' contracts · '+r.total.toLocaleString('en')+' matching. Metadata, not loaded observations.';
  const target=$('inventoryResults');target.replaceChildren();
  for(const x of r.rows){
   const el=node('details');el.append(node('summary',x.title),node('p',x.provider+' · '+x.origin+' · '+x.verification),node('p','Admission: metadata only; review workload and license before executing.'));
   const meaning=contractForInventory(x);el.append(node('p',meaning?'Semantic contract: '+meaning.question:'Semantic contract: not yet individually reviewed.'));if(meaning)el.append(node('p',meaning.story),node('p',meaning.limits));
   if(x.license)el.append(node('p',x.license));if(x.contract_gate)el.append(node('p','Contract gate: '+x.contract_gate));
   if(x.evidence)el.append(node('p',x.evidence));if(x.notes)el.append(node('p',x.notes));
   try{const u=new URL(x.official_url);if(u.protocol==='https:'&&!u.username&&!u.password){const a=node('a','Publisher source');a.href=u.href;a.target='_blank';a.rel='noopener noreferrer';el.append(a);}}catch{}
   if(x.contract){const a=node('a','Pinned DOT connector contract');a.href='https://github.com/Personaz1/WORLD-OPEN-MAP/blob/'+inventory.commit+'/research/dot/connectors/'+x.contract;a.target='_blank';a.rel='noopener noreferrer';el.append(a);}
   target.append(el);
  }
  if(r.total>r.rows.length)target.append(node('small','First '+r.rows.length+' results; refine search.'));
 }
 async function load(){
  if(inventory||pending)return;pending=true;$('inventoryStatus').textContent='Checking pinned inventory…';
  try{inventory=await loadInventory();render();}catch{$('inventoryStatus').textContent='Inventory unavailable or checksum/schema rejected.';}finally{pending=false;}
 }
 root.addEventListener('toggle',()=>{if(root.open)load();});$('inventoryQuery').addEventListener('input',render);$('inventoryOrigin').addEventListener('change',render);
}
