import {loadBaciPairs,baciIncident} from './baci-pairs.mjs';
const $=id=>document.getElementById(id);
const fmt=v=>new Intl.NumberFormat('en').format(v);
const node=(tag,text='',cls='')=>{const el=document.createElement(tag);el.textContent=text;if(cls)el.className=cls;return el;};
let data=null;
function name(code){return data.codes.get(code).name+' ('+code+')';}
function direction(row){return name(row.from)+' → '+name(row.to);}
function edge(row,max){
  const block=node('div','','edge');block.append(node('h3',direction(row)));
  const line=node('div','','report'),track=node('div','','track'),bar=node('div','','bar');
  bar.style.width=row.value/max*100+'%';track.append(bar);
  line.append(track,node('span',fmt(row.value)+' USD','number'));block.append(line);
  return block;
}
function render(){
  for(const id of ['incoming','outgoing','rows'])$(id).replaceChildren();
  $('summary').textContent='';
  if(!data)return;
  const year=Number($('year').value),q=baciIncident(data,$('area').value,year);
  if(!q){$('summary').textContent='No observations in the pinned 2023 archive for '+year+'. Not zero.';return;}
  const limit=$('all').checked?Infinity:20,incoming=q.incoming.slice(0,limit),outgoing=q.outgoing.slice(0,limit);
  const rows=[...incoming,...outgoing];
  $('summary').textContent=name(q.code)+' · '+year+' · '+q.incoming.length+' observed incoming · '+q.outgoing.length+' observed outgoing · '+rows.length+' displayed directions';
  const max=Math.max(1,...rows.map(r=>r.value));
  for(const [id,items] of [['incoming',incoming],['outgoing',outgoing]]){
    if(!items.length)$(id).append(node('p','No observed directions for this statistical area. Not zero.','muted'));
    for(const row of items)$(id).append(edge(row,max));
  }
  for(const row of rows){
    const tr=node('tr');
    for(const v of [direction(row),fmt(row.value),fmt(row.productRows)])tr.append(node('td',v));
    $('rows').append(tr);
  }
}
async function init(){
  try{
    data=await loadBaciPairs();
    for(const [code] of [...data.codes].sort((a,b)=>a[1].name.localeCompare(b[1].name)||Number(a[0])-Number(b[0]))){const o=node('option',name(code));o.value=code;$('area').append(o);}
    for(let y=1960;y<=2025;y++){const o=node('option',String(y));o.value=String(y);$('year').append(o);}
    const requested=new URLSearchParams(location.search).get('year');
    $('year').value=requested&&/^\d{4}$/.test(requested)&&Number(requested)>=1960&&Number(requested)<=2025?requested:'2023';
    $('area').value='724';
    for(const id of ['area','year','all']){$(id).disabled=false;$(id).addEventListener('change',render);}
    $('status').textContent=fmt(data.pairCount)+' directed pairs · '+fmt(data.codes.size)+' publisher areas · '+fmt(data.productRows)+' aggregated product rows.';
    render();
  }catch(e){data=null;$('status').textContent='Archive rejected: '+e.message;for(const id of ['area','year','all'])$(id).disabled=true;}
}
init();
