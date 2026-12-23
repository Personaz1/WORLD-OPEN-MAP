// Native read-only advisor briefings, using the same admitted catalogs as the current map.
import {createHistoryQuery,HISTORY_METRICS} from './territory-history.mjs';
export const ADVISORS=Object.freeze({
 chief:{label:'Chief intelligence',metrics:['population','real-gdp','generation','balance']},
 economy:{label:'Economic advisor',metrics:['nominal-gdp','real-gdp','exports','imports']},
 energy:{label:'Energy advisor',metrics:['generation','demand','capacity','intensity']},
 trade:{label:'Trade advisor',metrics:['exports','imports','balance']},
 population:{label:'Population advisor',metrics:['population']},
 compute:{label:'Compute advisor',metrics:[],gap:'Compute catalog is separate; use the Compute dossier. No throughput estimate inferred.'},
 world_systems:{label:'World systems advisor',metrics:['population','real-gdp','generation','demand','emissions','balance']}
});
const fmt=new Intl.NumberFormat('en',{maximumFractionDigits:4});
export function createBriefing(){
 const query=createHistoryQuery();
 return ({boundaries,catalogs,selected,year,role})=>{
  if(!Object.hasOwn(ADVISORS,role)||!Number.isInteger(year)||year<1||year>9999)throw Error('Invalid advisor context');
  if(!selected||!boundaries.some(f=>f.properties===selected))return null;
  const advisor=ADVISORS[role];
  const cards=advisor.metrics.map(metric=>{
   const result=query.query({boundaries,catalogs,metric,features:[selected],first:year,last:year});
   const point=result.series[0].points[0];
   return {metric,label:result.label,unit:result.unit,year,value:point.value,status:point.status,
    kind:point.value===null?'unavailable':metric==='population'?'Publisher estimate':metric==='balance'?'Derived difference':'Publisher reported',
    provenance:result.provenance};
  });
  return {role,label:advisor.label,territory:selected.name||'Unnamed feature',year,cards,gap:advisor.gap??null};
 };
}

export function createAdvisorPanel(doc){
 const $=id=>doc.getElementById(id),role=$('advisorRole'),cards=$('advisorCards');
 const brief=createBriefing();let context=null,last=null,availability=null,busy=false,epoch=0;
 const ask=$('advisorAsk'),answer=$('advisorAnswer'),question=$('advisorQuestion');
 const node=(tag,text='')=>{const el=doc.createElement(tag);el.textContent=text;return el;};
 for(const [key,a] of Object.entries(ADVISORS)){const o=node('option',a.label);o.value=key;role.append(o);}
 function selectedRequest(){
  const code=context?.selected?.iso3,year=context?.year;
  if(typeof code!=='string'||!/^[A-Z]{3}$/.test(code)||!Number.isInteger(year)||year<1960||year>2025)return null;
  if(context.boundaries.filter(f=>f.properties?.iso3===code).length!==1)return null;
  return {code,year,role:role.value};
 }
 function refreshButton(){ask.disabled=busy||availability?.enabled!==true||!selectedRequest();}
 async function checkService(){
  if(availability!==null)return;
  availability={enabled:false};
  try{
   const response=await fetch('/api/advisor/status',{cache:'no-store',credentials:'same-origin'});
   if(!response.ok)throw Error('unavailable');
   const data=await response.json();
   if(data.enabled===true&&['nous','openrouter'].includes(data.provider)&&data.scope==='packaged_reference')availability=data;
  }catch{}
  $('advisorApiStatus').textContent=availability.enabled?'Connected · '+availability.provider+' · packaged reference archives':'LLM disabled or unavailable. Local evidence remains active.';
  refreshButton();
 }
 function displayReport(report){
  answer.replaceChildren();
  answer.append(node('h2','Advisor report'),node('small','Unverified model interpretation · '+report.context.code+' · '+report.context.year),node('p',report.analysis),node('h2','Limitations'),node('p',report.limitations));
  answer.append(node('h2','Retrieved evidence'));
  for(const item of report.evidence){
   const card=node('article');card.className='advisor-card';
   card.append(node('span',item.metric+' · '+item.code+' · '+item.year),node('strong',item.value===null?'Unavailable':fmt.format(item.value)+' '+item.unit),node('small',item.kind+' · '+item.status));
   const detail=node('details');detail.append(node('summary','Source and scope'),node('p',item.reference_scope),node('p',JSON.stringify(item.provenance)),node('small','Evidence: '+item.id));card.append(detail);answer.append(card);
  }
  answer.append(node('small','Snapshot: '+(report.snapshot??'No evidence retrieved')));
 }
 $('advisorAskForm').addEventListener('submit',async event=>{
  event.preventDefault();
  const request=selectedRequest(),q=question.value.trim();
  if(!request||!q||busy||availability?.enabled!==true)return;
  const started=epoch;busy=true;refreshButton();
  answer.replaceChildren(node('p','Request in progress. Changing territory discards the displayed response, not the inference charge.'));
  try{
   const response=await fetch('/api/advisor/ask',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json','X-Civilization-Advisor':'1'},body:JSON.stringify({...request,question:q})});
   const data=await response.json();
   if(epoch!==started)return;
   if(!response.ok){answer.replaceChildren(node('p','Request stopped: '+(data.error??'unavailable')));return;}
   if(data.context?.code!==request.code||data.context?.year!==request.year||data.context?.role!==request.role||data.analysis_status!=='unverified_model_interpretation'||!Array.isArray(data.evidence))throw Error('invalid response');
   displayReport(data);
  }catch{if(epoch===started)answer.replaceChildren(node('p','Advisor request failed. No automatic retry.'));}
  finally{busy=false;refreshButton();}
 });
 function render(){
  if(!context||$('advisorPanel').hidden)return;
  const {boundaries,catalogs,selected,year}=context;
  const signature=[boundaries,selected,year,role.value,...Object.values(catalogs)];
  if(last&&signature.every((v,i)=>v===last[i]))return;
  last=signature;cards.replaceChildren();
  epoch++;answer.replaceChildren();refreshButton();
  const report=brief({...context,role:role.value});
  $('advisorContext').textContent=report?report.territory+' · '+year:'Select a territory on the map.';
  $('advisorStatus').textContent=!report?'No briefing yet.':report.gap??'Local evidence briefing · no LLM request.';
  if(!report)return;
  for(const item of report.cards){
   const card=node('article');card.className='advisor-card';card.dataset.metric=item.metric;
   const value=item.value===null?'Unavailable':fmt.format(item.value)+' '+item.unit;
   card.append(node('span',item.label),node('strong',value),node('small',item.year+' · '+(item.value===null?item.status.replaceAll('_',' '):item.kind)));
   if(item.provenance){
    const detail=node('details'),summary=node('summary','Source and scope');
    detail.append(summary,node('p',item.provenance.attribution??'Pinned catalog'));
    for(const [key,v] of Object.entries(item.provenance)){
     if(v==null||key==='attribution')continue;
     detail.append(node('p',key+': '+(typeof v==='string'?v:JSON.stringify(v))));
    }
    card.append(detail);
   }
   cards.append(card);
  }
 }
 role.addEventListener('change',()=>{last=null;render();});
 doc.querySelector('[data-dossier-tab="advisors"]').addEventListener('click',()=>{last=null;render();checkService();});
 return Object.freeze({sync(next){if(context&&(next.selected!==context.selected||next.year!==context.year||next.boundaries!==context.boundaries)){epoch++;answer.replaceChildren();}context=next;refreshButton();render();}});
}
