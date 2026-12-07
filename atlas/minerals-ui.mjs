// Mineral explorer preserves publisher areas and units; no geographic crosswalk.
import {loadMinerals,mineralSlice} from './minerals.mjs';
export function createMineralPanel(doc){
 const $=id=>doc.getElementById(id),root=$('mineralExplorer'),chapter=$('mineralChapter'),series=$('mineralSeries'),year=$('mineralYear'),status=$('mineralStatus');
 let catalog=null,loading=false,last=null;
 const node=(tag,text='')=>{const el=doc.createElement(tag);el.textContent=text;return el;};
 function option(select,value,label){const el=node('option',label);el.value=String(value);select.append(el);}
 function selectChapter(){
  const previous=series.value;series.replaceChildren();
  if(!catalog)return;
  for(const g of catalog.groups.values())if(g.chapter===chapter.value)option(series,g.id,g.commodity+' · '+g.detail+' · '+g.unit);
  if([...series.options].some(o=>o.value===previous))series.value=previous;
  selectSeries();
 }
 function selectSeries(){
  const g=catalog?.groups.get(Number(series.value));if(!g)return;
  const previous=year.value;year.replaceChildren();
  for(const y of [...new Set(g.rows.map(r=>r.year))].sort((a,b)=>b-a))option(year,y,y);
  if([...year.options].some(o=>o.value===previous))year.value=previous;
  render();
 }
 function rowCard(r,g,rank=null){
  const card=node('details');card.className='mineral-row';
  const display=r.raw+' '+(r.status==='numeric'?g.unit:'');
  const label=(rank===null?'':rank+'. ')+r.country+' · '+display+(r.estimate?' (estimated)':'');
  card.append(node('summary',label),node('p','Source notation: '+r.raw+' · '+r.status.replaceAll('_',' ')),node('p','Unit: '+g.unit+' · '+r.year+' · '+g.statistic));
  if(r.notes)card.append(node('p',r.notes));
  if(r.otherNotes)card.append(node('p',r.otherNotes));
  if(r.critical)card.append(node('p','Critical mineral 2025: '+r.critical));
  card.append(node('small','USGS CSV record '+r.sourceRecord+' · '+catalog.sourceSha));
  return card;
 }
 function render(){
  if(!catalog||!series.value||!year.value)return;
  const id=Number(series.value),y=Number(year.value),filter=$('mineralCountry').value.trim().toLowerCase();
  const signature=id+':'+y+':'+filter;if(signature===last)return;last=signature;
  const result=mineralSlice(catalog,id,y),g=result.group,target=$('mineralRows');target.replaceChildren();
  $('mineralSeriesScope').textContent=g.section+' · '+g.statistic+' · '+g.unit+' · '+y+'. Publisher country labels; independent of map year and territory.';
  const matches=r=>!filter||r.country.toLowerCase().includes(filter);
  const groups=[['Reported numeric country rows (ranked)',result.ranked.filter(matches)],['Non-numeric source rows (unranked)',result.other.filter(matches)],['Publisher aggregates (not recomputed)',result.aggregates.filter(matches)]];
  for(const [label,rows] of groups){
   target.append(node('h3',label+' · '+rows.length));
   if(!rows.length)target.append(node('p','No matching rows.'));
   for(const r of rows)target.append(rowCard(r,g,label.startsWith('Reported')?result.ranked.indexOf(r)+1:null));
  }
  if(result.rounded?.rows.length){
   target.append(node('h3','Related rounded aggregate series (separate source rows)'));
   for(const r of result.rounded.rows.filter(matches))target.append(rowCard(r,result.rounded.group));
  }
  status.textContent='USGS MCS 2026 · '+catalog.count.toLocaleString('en')+' records · '+catalog.groups.size+' source series · '+result.count+' rows in selected year.';
 }
 async function load(){
  if(catalog||loading)return;
  loading=true;status.textContent='Verifying pinned USGS archive…';
  try{
   catalog=await loadMinerals();
   for(const name of [...new Set([...catalog.groups.values()].map(g=>g.chapter))].sort())option(chapter,name,name);
   chapter.value='LITHIUM';chapter.disabled=series.disabled=year.disabled=false;selectChapter();
  }catch{status.textContent='Mineral archive unavailable or rejected.';}
  finally{loading=false;}
 }
 root.addEventListener('toggle',()=>{if(root.open)load();});
 chapter.addEventListener('change',selectChapter);series.addEventListener('change',selectSeries);year.addEventListener('change',render);
 $('mineralCountry').addEventListener('input',render);
 return Object.freeze({load});
}
