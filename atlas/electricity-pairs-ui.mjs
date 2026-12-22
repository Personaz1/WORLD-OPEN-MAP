import {loadElectricityPairs,incidentReports} from './eurostat-pairs.mjs';
const $=id=>document.getElementById(id);
const fmt=v=>v===null?'Unavailable':new Intl.NumberFormat('en',{maximumFractionDigits:3}).format(v);
const node=(tag,text='',cls='')=>{const el=document.createElement(tag);el.textContent=text;if(cls)el.className=cls;return el;};
let data=null;
function name(code){return data.codes[code]+' ('+code+')';}
function direction(row){return name(row.from)+' → '+name(row.to);}
function edge(row,max){
  const block=node('div','','edge');block.append(node('h3',direction(row)));
  for(const [label,value,cls] of [['Exporter report',row.exporter,''],['Importer report',row.importer,'importer']]){
    const line=node('div','','report'),track=node('div','','track'),bar=node('div','','bar '+cls);
    bar.style.width=(value===null?0:value/max*100)+'%';track.append(bar);
    line.append(node('span',label),track,node('span',fmt(value),'number'));block.append(line);
  }
  return block;
}
function render(){
  for(const id of ['incoming','outgoing','rows'])$(id).replaceChildren();
  $('summary').textContent='';
  if(!data)return;
  const year=Number($('year').value),q=incidentReports(data,$('area').value,year,{includeZero:$('zeros').checked});
  if(!q){$('summary').textContent='No observations in the pinned 2010–2024 archive for '+year+'. Not zero.';return;}
  $('summary').textContent=name(q.code)+' · '+year+' · '+q.active+' active directions of '+q.eligible+' selected pairs · '+q.disagreements+' report differences';
  const max=Math.max(1,...q.rows.flatMap(r=>[r.exporter??0,r.importer??0]));
  for(const [id,rows] of [['incoming',q.incoming],['outgoing',q.outgoing]]){
    if(!rows.length)$(id).append(node('p','No visible directions. Enable explicit zero pairs to inspect reported zeros.','muted'));
    for(const row of rows)$(id).append(edge(row,max));
  }
  for(const row of q.rows){
    const tr=node('tr');
    for(const v of [direction(row),fmt(row.exporter),fmt(row.importer),fmt(row.difference)])tr.append(node('td',v));
    $('rows').append(tr);
  }
}
async function init(){
  try{
    data=await loadElectricityPairs();
    for(const code of Object.keys(data.codes).sort((a,b)=>data.codes[a].localeCompare(data.codes[b]))){const o=node('option',name(code));o.value=code;$('area').append(o);}
    for(let y=1960;y<=2025;y++){const o=node('option',String(y));o.value=String(y);$('year').append(o);}
    const params=new URLSearchParams(location.search),requested=params.get('year');
    $('year').value=requested&&/^\d{4}$/.test(requested)&&Number(requested)>=1960&&Number(requested)<=2025?requested:'2024';
    $('area').value='ES';
    for(const id of ['area','year','zeros']){$(id).disabled=false;$(id).addEventListener('change',render);}
    $('status').textContent=fmt(data.observationCount)+' numerical reports · '+fmt(data.rowCount)+' directed pair-years · '+fmt(data.disagreementCount)+' mirror differences across archive.';
    $('revision').textContent='Source updated '+data.provenance.source_updated+'.';
    render();
  }catch(e){data=null;$('status').textContent='Archive rejected: '+e.message;for(const id of ['area','year','zeros'])$(id).disabled=true;}
}
init();
