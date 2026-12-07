import {validateComputeSeries,historicalChange,computeSegments} from './compute.mjs';
const entries=[['Netherlands','cbs-datacenter-annual.json','NLD'],['Ireland','cso-datacenter-selected.json','IRL']];
const fmt=new Intl.NumberFormat('en',{maximumFractionDigits:2});
function el(tag,content,parent,cls){const node=document.createElement(tag);node.textContent=content;if(cls)node.className=cls;parent.append(node);return node;}
function link(parent,label,url){const a=el('a',label,parent);a.href=url;}
function chart(parent,series){
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 480 210');svg.setAttribute('role','img');svg.setAttribute('aria-label','Separate annual electricity series in GWh; no interpolation across gaps');parent.append(svg);
  function draw(tag,attrs,label){const node=document.createElementNS(svg.namespaceURI,tag);for(const [k,v] of Object.entries(attrs))node.setAttribute(k,v);if(label!==undefined)node.textContent=label;svg.append(node);}
  const first=series.rows[0].year,last=series.rows.at(-1).year,max=Math.max(1,...series.rows.map(r=>r.value??0));
  const x=y=>64+(y-first)/Math.max(1,last-first)*402,y=v=>174-v/max*150;
  for(let i=0;i<=4;i++){const value=max*i/4;draw('line',{x1:64,x2:466,y1:y(value),y2:y(value),stroke:'#354d5e'});draw('text',{x:58,y:y(value)+4,'text-anchor':'end',fill:'#a7bac4','font-size':11},fmt.format(value));}
  for(const yr of new Set([first,Math.floor((first+last)/2),last]))draw('text',{x:x(yr),y:194,'text-anchor':'middle',fill:'#a7bac4','font-size':11},yr);
  for(const seg of computeSegments(series)){
    if(seg.length>1)draw('polyline',{points:seg.map(r=>x(r.year)+','+y(r.value)).join(' '),fill:'none',stroke:'#7bd3d2','stroke-width':2});
    for(const r of seg)draw('circle',{cx:x(r.year),cy:y(r.value),r:3.5,stroke:'#7bd3d2',fill:r.release_status==='provisional'?'#101f2a':'#7bd3d2'});
  }
}
async function render(panel,filename,code){
  try{
    const response=await fetch('./samples/'+filename);if(!response.ok)throw Error('Local sample unavailable');const s=validateComputeSeries(await response.json());if(s.code!==code)throw Error('Unexpected geography');
    el('p',s.scope,panel);const last=s.rows.at(-1),first=s.rows[0];el('div',last.value===null?'Unavailable':fmt.format(last.value)+' GWh',panel,'metric');el('small',last.year+' · '+last.release_status.replaceAll('_',' '),panel);
    chart(panel,s);const change=first.year===last.year?null:historicalChange(s,first.year,last.year);if(change)el('p',first.year+'–'+last.year+' change within this series: '+fmt.format(change.percent)+'%'+(change.provisional?' (includes provisional value)':''),panel);
    const table=el('table','',panel),head=el('thead','',table),hr=el('tr','',head);for(const label of ['Year','GWh','Release status'])el('th',label,hr);const body=el('tbody','',table);
    for(const r of s.rows){const tr=el('tr','',body);for(const v of [r.year,r.value===null?'—':fmt.format(r.value),r.release_status.replaceAll('_',' ')])el('td',v,tr);}
    const credits=el('p',s.attribution+' · '+s.license+' · Release: '+(s.release??'not recorded in selected sample')+'. '+s.modified+' ',panel,'credits');link(credits,'Official source',s.source);credits.append(' · ');link(credits,'License terms',s.licenseUrl);
  }catch(e){el('p','Series unavailable: '+e.message,panel,'error');}
}
const root=document.getElementById('series');
for(const [name,file,code] of entries){const panel=el('section','',root,'panel');el('h2',name,panel);render(panel,file,code);}
