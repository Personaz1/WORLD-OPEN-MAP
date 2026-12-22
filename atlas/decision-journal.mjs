// Local experiment journal. Never changes the historical baseline or treats experiments as elapsed years.
const KEY='civilization-os:decision-journal:v1',LIMIT=40;
const finite=Number.isFinite;
export function validateEntry(e){
 return !!e&&typeof e==='object'&&typeof e.territory==='string'&&/^ne:\d+$/.test(e.territory)&&typeof e.name==='string'&&e.name.length<=160&&Number.isInteger(e.year)&&e.year>=1960&&e.year<=2025&&['energy','food','trade'].includes(e.mission)&&typeof e.option==='string'&&new RegExp('^'+e.mission+'-[abc]$').test(e.option)&&typeof e.title==='string'&&e.title.length<=100&&typeof e.outcome==='string'&&e.outcome.length<=200&&Number.isInteger(e.savedAt)&&e.savedAt>=0&&Array.isArray(e.metrics)&&e.metrics.length===3&&e.metrics.every(m=>m&&typeof m.label==='string'&&m.label.length<=100&&['TWh','Mt','USD'].includes(m.unit)&&finite(m.base)&&finite(m.after));
}
export function readJournal(storage){
 try{const raw=storage.getItem(KEY);if(raw===null)return {entries:[],status:'local'};if(raw.length>150000)throw Error('Journal too large');const v=JSON.parse(raw);if(v.version!==1||!Array.isArray(v.entries)||v.entries.length>LIMIT||!v.entries.every(validateEntry))throw Error('Invalid journal');return {entries:v.entries,status:'local'};}catch{return {entries:[],status:'unavailable or invalid'};}
}
export function recordDecision(entries,entry){
 if(!validateEntry(entry))throw Error('Invalid decision');
 return [structuredClone(entry),...entries].slice(0,LIMIT);
}
export function sameResult(entry,option){
 return !!option?.available&&entry.option===option.id&&entry.metrics.length===option.metrics.length&&entry.metrics.every((m,i)=>{
  const o=option.metrics[i];return m.label===o.label&&m.unit===o.unit&&Math.abs(m.base-o.base)<=1e-8*Math.max(1,Math.abs(m.base))&&Math.abs(m.after-o.after)<=1e-8*Math.max(1,Math.abs(m.after));
 });
}
export function compareDecisions(a,b){
 if(!a||!b||a.territory!==b.territory||a.year!==b.year||a.mission!==b.mission||a.metrics.length!==b.metrics.length||!a.metrics.every((m,i)=>m.label===b.metrics[i].label&&m.unit===b.metrics[i].unit&&m.base===b.metrics[i].base))return null;
 return a.metrics.map((m,i)=>({label:m.label,unit:m.unit,previous:b.metrics[i].after,current:m.after,delta:m.after-b.metrics[i].after}));
}
export function createJournal(doc,{restore,options,storage}){
 const $=id=>doc.getElementById(id),node=(tag,t='',cls='')=>{const el=doc.createElement(tag);el.textContent=t;if(cls)el.className=cls;return el;};
 let {entries,status}=readJournal(storage),selected=0;
 const dialog=$('worldJournal'),root=$('journalContent');
 const fmt=new Intl.NumberFormat('en',{maximumFractionDigits:2}),compact=new Intl.NumberFormat('en',{notation:'compact',maximumFractionDigits:2});
 const show=(v,u)=>(u==='USD'?compact:fmt).format(v)+' '+u;
 function persist(){try{storage.setItem(KEY,JSON.stringify({version:1,entries}));status='local';}catch{status='session only';}}
 function render(){
  $('worldJournalCount').textContent=entries.length+' saved decision'+(entries.length===1?'':'s');
  $('journalStorage').textContent=status==='local'?'Saved in this browser on this local address.':'Local storage '+status+'; new entries may exist only in this session.';
  if(!dialog.open)return;
  root.replaceChildren();
  if(!entries.length){root.append(node('p','Launch a decision from Development Council to begin your journal.'));return;}
  selected=Math.min(selected,entries.length-1);
  const a=entries[selected],list=node('div','','journal-list'),detail=node('div','','journal-detail');
  entries.forEach((e,i)=>{const b=node('button','','journal-entry');b.type='button';b.setAttribute('aria-pressed',String(i===selected));b.append(node('small','Decision '+(entries.length-i)+' · '+e.name+' · '+e.year),node('strong',e.title),node('span',e.outcome));b.onclick=()=>{selected=i;render();};list.append(b);});
  detail.append(node('span',a.name+' · '+a.year+' · '+a.mission.toUpperCase(),'brief-eyebrow'),node('h3',a.title),node('p',a.outcome,'journal-outcome'));
  for(const m of a.metrics){const r=node('div','','journal-metric');r.append(node('span',m.label),node('strong',show(m.base,m.unit)+' → '+show(m.after,m.unit)));detail.append(r);}
  const prior=entries.slice(selected+1).find(b=>compareDecisions(a,b)!==null);
  if(prior){
   detail.append(node('h4','Compared with '+prior.title));
   for(const m of compareDecisions(a,prior)){const r=node('div','','journal-metric');r.append(node('span',m.label),node('strong',(m.delta>0?'+':'')+show(m.delta,m.unit)));detail.append(r);}
  }
  detail.append(node('p','Saved hypothetical result. Replay rechecks the original territory, year and calculation; no cumulative effects.','council-scope'));
  const b=node('button','Replay on world');b.type='button';b.id='journalReplay';
  b.onclick=()=>{
   const result=restore(a);
   if(result.ok){dialog.close();}else $('journalMessage').textContent=result.reason;
  };
  detail.append(b);root.append(list,detail);
 }
 $('worldJournalOpen').onclick=()=>{selected=0;$('journalMessage').textContent='';dialog.showModal();render();};
 $('journalClose').onclick=()=>dialog.close();
 $('journalClear').onclick=()=>{if(!entries.length)return; if(!confirm('Remove all locally saved decisions?'))return;entries=[];persist();render();};
 render();
 return {record(entry){entries=recordDecision(entries,entry);persist();render();},refresh:render};
}
