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
 const brief=createBriefing();let context=null,last=null;
 const node=(tag,text='')=>{const el=doc.createElement(tag);el.textContent=text;return el;};
 for(const [key,a] of Object.entries(ADVISORS)){const o=node('option',a.label);o.value=key;role.append(o);}
 function render(){
  if(!context||$('advisorPanel').hidden)return;
  const {boundaries,catalogs,selected,year}=context;
  const signature=[boundaries,selected,year,role.value,...Object.values(catalogs)];
  if(last&&signature.every((v,i)=>v===last[i]))return;
  last=signature;cards.replaceChildren();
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
 doc.querySelector('[data-dossier-tab="advisors"]').addEventListener('click',()=>{last=null;render();});
 return Object.freeze({sync(next){context=next;render();}});
}
