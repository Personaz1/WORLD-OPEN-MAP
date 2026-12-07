import {createHistoryQuery,HISTORY_METRICS,lineSegments,historyScale} from './territory-history.mjs';
const colors=['#7bd3d2','#e4c589'];
const exact=v=>v===null?'Unavailable':new Intl.NumberFormat('en',{maximumFractionDigits:4}).format(v);
const compact=v=>new Intl.NumberFormat('en',{notation:'compact',maximumFractionDigits:2}).format(v);
export function createHistoryPanel(doc){
 const $=id=>doc.getElementById(id),metric=$('historyMetric'),comparison=$('historyComparison'),chart=$('historyChart');
 const query=createHistoryQuery();let context=null,geometry=null,comparisonFeature=null,lastRender=null;
 const node=(tag,text='')=>{const el=doc.createElement(tag);el.textContent=text;return el;};
 const svg=(tag,attrs,text)=>{const el=doc.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,String(v));if(text!==undefined)el.textContent=text;return el;};
 for(const [key,m] of Object.entries(HISTORY_METRICS)){const o=node('option',m.label);o.value=key;metric.append(o);}
 metric.value='real-gdp';
 function updateOptions(boundaries){
  if(geometry===boundaries)return;
  geometry=boundaries;comparisonFeature=null;comparison.replaceChildren();
  const o=node('option','No comparison');o.value='';comparison.append(o);
  for(const entry of boundaries.map((f,i)=>({i,p:f.properties})).sort((a,b)=>(a.p.name||'').localeCompare(b.p.name||'')||a.i-b.i)){
   const option=node('option',(entry.p.name||'Unnamed feature')+(entry.p.iso3?' · '+entry.p.iso3:''));option.value=String(entry.i);comparison.append(option);
  }
 }
 function render(){
  if(!context||$('historyPanel').hidden)return;
  const {boundaries,catalogs,selected,year,first,last}=context;
  const currentCatalog=catalogs[HISTORY_METRICS[metric.value].catalog]??null;
  const args=[boundaries,currentCatalog,selected,comparisonFeature,year,first,last,metric.value];
  if(lastRender&&args.every((v,i)=>v===lastRender[i]))return;
  lastRender=args;
  $('historyValues').replaceChildren();chart.replaceChildren();$('historyCaption').textContent='';
  const features=selected?[selected]:[];
  if(selected&&comparisonFeature&&comparisonFeature!==selected)features.push(comparisonFeature);
  if(!features.length){$('historyStatus').textContent='Select a territory to inspect its historical observations.';return;}
  if(!Number.isInteger(first)||!Number.isInteger(last)||first>last){$('historyStatus').textContent='Historical calendar unavailable.';return;}
  const result=query.query({boundaries,catalogs,metric:metric.value,features,first,last});
  $('historyStatus').textContent=result.label+' · '+result.unit+' · '+year;
  for(let i=0;i<result.series.length;i++){
   const s=result.series[i],p=s.points.find(p=>p.year===year),r=node('div');r.className='history-value';
   const label=node('span',s.label),value=node('strong',exact(p?.value??null)+(p?.value==null?'':' '+result.unit));
   label.style.color=colors[i];r.append(label,value,node('small',s.points.filter(p=>p.value!==null).length+' observed years'+(p?.value==null?' · '+(p?.status??'unavailable').replaceAll('_',' '):'')));$('historyValues').append(r);
  }
  const scale=historyScale(result.series);
  if(!scale.hasData){$('historyCaption').textContent=result.sourceAvailable?'No eligible historical values. Missing is not zero.':'Source archive unavailable.';return;}
  const W=300,H=160,L=52,R=8,T=10,B=25;
  const x=y=>L+(W-L-R)*(y-first)/Math.max(1,last-first);
  const y=v=>T+(H-T-B)*(scale.max-v)/(scale.max-scale.min);
  const surface=svg('svg',{viewBox:'0 0 300 160',role:'img','aria-label':result.label+' by year; '+result.unit});
  for(const v of [...new Set([scale.max,(scale.min+scale.max)/2,scale.min])]){
   surface.append(svg('line',{x1:L,x2:W-R,y1:y(v),y2:y(v),stroke:'#344d5c','stroke-width':0.8}),svg('text',{x:L-4,y:y(v)+3,fill:'#a9bec9','font-size':9,'text-anchor':'end'},compact(v)));
  }
  if(scale.min<0&&scale.max>0)surface.append(svg('line',{x1:L,x2:W-R,y1:y(0),y2:y(0),stroke:'#91a9b5','stroke-dasharray':'3 3'}));
  surface.append(svg('text',{x:L,y:H-7,fill:'#a9bec9','font-size':10},String(first)),svg('text',{x:W-R,y:H-7,fill:'#a9bec9','font-size':10,'text-anchor':'end'},String(last)));
  if(year>=first&&year<=last)surface.append(svg('line',{x1:x(year),x2:x(year),y1:T,y2:H-B,stroke:'#e0ebee','stroke-width':1,'stroke-dasharray':'3 3','data-year-marker':year}));
  for(let i=0;i<result.series.length;i++){
   const s=result.series[i];
   for(const segment of lineSegments(s.points)){
    if(segment.length>1)surface.append(svg('path',{d:segment.map((p,j)=>(j?'L':'M')+x(p.year)+' '+y(p.value)).join(' '),fill:'none',stroke:colors[i],'stroke-width':1.8,'stroke-linejoin':'round','data-series':i}));
    else surface.append(svg('circle',{cx:x(segment[0].year),cy:y(segment[0].value),r:2,fill:colors[i],'data-series':i}));
   }
   const current=s.points.find(p=>p.year===year);
   if(current?.value!=null)surface.append(svg('circle',{cx:x(year),cy:y(current.value),r:3,fill:colors[i],stroke:'#08131c','stroke-width':1,'data-current-series':i}));
  }
  chart.append(surface);
  $('historyCaption').textContent=(result.provenance?.attribution??'Pinned source catalog')+'. Fixed common linear scale including zero; gaps are not bridged. Exact calendar years, conditional publisher-code matches; geographic footprints unverified.';
 }
 metric.addEventListener('change',()=>{lastRender=null;render();});
 comparison.addEventListener('change',()=>{comparisonFeature=comparison.value===''?null:geometry?.[Number(comparison.value)]?.properties??null;lastRender=null;render();});
 doc.querySelector('[data-dossier-tab="history"]').addEventListener('click',()=>{lastRender=null;render();});
 return Object.freeze({sync(next){context=next;updateOptions(next.boundaries);comparison.disabled=!next.boundaries.length;render();}});
}
