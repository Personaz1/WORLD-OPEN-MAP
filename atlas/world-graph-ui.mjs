import {buildGraph,filterGraph} from './world-graph.mjs';
const $=id=>document.getElementById(id),svg=$('graph'),ns='http://www.w3.org/2000/svg';
const fmt=new Intl.NumberFormat('en',{maximumFractionDigits:3});
const pos={
  'ember:ESP:2024:generation':[22,48],'wdi:ESP:2024:population':[22,132],
  'derived:ESP:2024:ratio':[474,90],
  'wdi:ESP:2024:urban':[22,262],'wdi:ESP:2024:internet':[474,262],
  'energy-charts:FR':[22,426],'energy-charts:ES':[474,426]
};
let docs=null,selected=null;
function svgEl(tag,attrs={},text){const e=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);if(text!==undefined)e.textContent=text;svg.append(e);return e;}
function paragraph(text){const p=document.createElement('p');p.textContent=text;return p;}
function inspect(e){
  selected=e.id;$('detail').replaceChildren();
  const p=e.provenance;
  $('detail').append(paragraph(e.label),paragraph(e.kind+' · '+e.period),
    paragraph(e.value===null?'No independent edge quantity':fmt.format(e.value)+' '+e.unit),
    paragraph(e.note),paragraph('Attribution: '+p.attribution.join(' · ')),
    paragraph('Transformation: '+p.transforms),paragraph('License: '+p.license));
  for(const url of [...p.sourceUrls,p.licenseUrl]){
    const link=document.createElement('a');link.href=url;link.textContent=url;link.target='_blank';link.rel='noopener noreferrer';$('detail').append(link);
  }
  for(const button of $('relations').children)button.classList.toggle('active',button.dataset.id===selected);
}
function redraw(){
  if(!docs)return;
  const graph=filterGraph(buildGraph(docs,$('mode').value),$('group').value);
  svg.replaceChildren();$('relations').replaceChildren();
  for(const [group,title,y] of [['ratio','01 / FORMULA DEPENDENCIES',22],['digital','02 / DESCRIPTIVE PAIR',226],['flow','03 / HISTORICAL NET EXCHANGE',390]]){
    if(graph.nodes.some(n=>n.group===group)){
      svgEl('text',{x:22,y,fill:'#e4c589','font-size':12,'letter-spacing':1.4},title);
      svgEl('line',{x1:22,x2:738,y1:y+10,y2:y+10,stroke:'#2b4654'});
    }
  }
  for(const e of graph.edges){
    const [x,y]=pos[e.from],[u,v]=pos[e.to],x1=x+260,y1=y+33,x2=u,y2=v+33;
    const color=e.group==='flow'?'#e4c589':'#7bd3d2';
    svgEl('path',{d:`M${x1} ${y1} C${x1+75} ${y1} ${x2-75} ${y2} ${x2} ${y2}`,fill:'none',stroke:color,'stroke-width':2,'stroke-dasharray':e.directed?'none':'6 5'});
    if(e.directed)svgEl('path',{d:`M${x2-9} ${y2-5} L${x2} ${y2} L${x2-9} ${y2+5}`,fill:'none',stroke:color,'stroke-width':2});
    const label=e.value===null?e.label:fmt.format(e.value)+' '+e.unit;
    svgEl('text',{x:(x1+x2)/2,y:(y1+y2)/2-12,fill:color,'font-size':11,'text-anchor':'middle'},label);
    const button=document.createElement('button');button.textContent=e.label;button.dataset.id=e.id;button.onclick=()=>inspect(e);$('relations').append(button);
  }
  for(const node of graph.nodes){
    const [x,y]=pos[node.id];
    svgEl('rect',{x,y,width:260,height:66,rx:6,fill:'#172c3a',stroke:'#41616e'});
    svgEl('text',{x:x+12,y:y+19,fill:'#dce7e9','font-size':14,'font-weight':600},node.label);
    svgEl('text',{x:x+12,y:y+36,fill:'#91a9b5','font-size':11},node.namespace);
    svgEl('text',{x:x+12,y:y+54,fill:'#7bd3d2','font-size':11},node.value===null?(node.group==='ratio'?'Input value withheld':'15 Jan 2025 · 00:00–02:00 UTC'):fmt.format(node.value)+' '+node.unit);
  }
  const current=graph.edges.find(e=>e.id===selected)||graph.edges[0];
  if(current)inspect(current);
  $('status').textContent=graph.nodes.length+' evidence nodes · '+graph.edges.length+' relations · pinned samples';
}
async function load(){
  try{
    const names=['energy-per-person-minimal','urban-internet-minimal','electricity-integral-minimal'];
    const values=await Promise.all(names.map(async name=>{const r=await fetch('./samples/'+name+'.json');if(!r.ok)throw Error('Local sample unavailable: '+name);return r.json();}));
    const candidate={ratioDoc:values[0],urbanDoc:values[1],flowDoc:values[2]};
    // Validate both exchange alternatives before publishing the shared graph state.
    buildGraph(candidate,'cbpf');buildGraph(candidate,'cbet');
    docs=candidate;redraw();
  }catch(e){docs=null;selected=null;svg.replaceChildren();$('relations').replaceChildren();$('detail').textContent='No validated relations available.';$('status').textContent='Sample rejected: '+e.message;}
}
$('mode').onchange=redraw;$('group').onchange=redraw;load();
