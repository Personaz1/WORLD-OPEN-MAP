import {loadElectricityPairs} from './eurostat-pairs.mjs';
import {loadBaciPairs} from './baci-pairs.mjs';
import {createCivilGraph} from './civil-graph.mjs';
const $=id=>document.getElementById(id);
const fmt=v=>v===null?'Unavailable':new Intl.NumberFormat('en',{maximumFractionDigits:3}).format(v);
const el=(tag,text='')=>{const n=document.createElement(tag);n.textContent=text;return n;};
const option=(select,value,label)=>{const o=el('option',label);o.value=value;$(select).append(o);};
const labels={electricity:'Annual electricity reports',merchandise:'Harmonized merchandise',exporter_report:'Exporter report',importer_report:'Importer report',harmonized_value:'Harmonized value'};
const controls=['layer','node','year','direction','measure','zeros'];
const pageSize=40;
let graph=null,offset=0,nextOffset=null;
function refreshLayer(){
  $('node').replaceChildren();$('measure').replaceChildren();
  const layer=$('layer').value,d=graph.layers().find(x=>x.id===layer);
  if(!d)return;
  for(const n of graph.listNodes(layer))option('node',n.id,n.label+' · '+n.id);
  for(const m of d.measures)option('measure',m,labels[m]);
  $('measure').value=d.defaultMeasure;
  const preferred=layer==='electricity'?'eurostat:ES':'baci:724';
  if(graph.getNode(preferred))$('node').value=preferred;
  $('zeros').checked=false;
  offset=0;render();
}
function render(){
  $('columns').replaceChildren();$('rows').replaceChildren();
  $('evidence').textContent='Select an edge to inspect its exact values and provenance.';
  $('prev').disabled=true;$('next').disabled=true;nextOffset=null;
  $('page').textContent='No rows';
  if(!graph||!$('node').value)return;
  const request={layer:$('layer').value,node:$('node').value,year:Number($('year').value),direction:$('direction').value,measure:$('measure').value,includeZero:$('zeros').checked,offset,limit:pageSize};
  $('query').textContent=JSON.stringify(request,null,2);
  $('identityReview').href='identity-registry.html?node='+encodeURIComponent(request.node);
  try{
    const r=graph.query(request);
    if(r.status!=='ok'){$('summary').textContent=r.status+' · No available observations, not zero.';return;}
    $('summary').textContent=r.filteredCount+' matching directions of '+r.observedCount+' observed · '+r.unit+' · '+r.year;
    const electricity=r.layer==='electricity',measures=electricity?['exporter_report','importer_report']:['harmonized_value'];
    for(const text of ['Directed statistical pair',...measures.map(m=>labels[m]+' ('+r.unit+')'),electricity?'Difference (GWh)':'HS6 product rows','Evidence'])$('columns').append(el('th',text));
    for(const edge of r.edges){
      const tr=el('tr'),from=graph.getNode(edge.source),to=graph.getNode(edge.target);
      for(const value of [from.label+' ('+from.code+') → '+to.label+' ('+to.code+')',...measures.map(m=>fmt(edge.measures[m])),fmt(electricity?edge.reportDifference:edge.productRows)])tr.append(el('td',value));
      const td=el('td'),button=el('button','Inspect');button.type='button';
      button.addEventListener('click',()=>{$('evidence').textContent=JSON.stringify({edge,source:from,target:to,provenance:r.provenance},null,2);});
      td.append(button);tr.append(td);$('rows').append(tr);
    }
    $('page').textContent=r.edges.length?(offset+1)+'–'+(offset+r.edges.length)+' / '+r.filteredCount:'No rows';
    $('prev').disabled=offset===0;nextOffset=r.nextOffset;$('next').disabled=nextOffset===null;
  }catch(e){$('summary').textContent='Query rejected: '+e.message;}
}
async function init(){
  const [electricity,merchandise]=await Promise.allSettled([loadElectricityPairs(),loadBaciPairs()]);
  graph=createCivilGraph({electricity:electricity.status==='fulfilled'?electricity.value:null,merchandise:merchandise.status==='fulfilled'?merchandise.value:null});
  const catalog=graph.layers();
  $('status').textContent=catalog.map(d=>labels[d.id]+': '+(d.available?d.nodeCount+' identities, '+d.first+'–'+d.last:'unavailable')).join(' · ');
  for(const d of catalog){option('layer',d.id,labels[d.id]);$('layer').lastElementChild.disabled=!d.available;}
  const available=catalog.find(d=>d.available);if(!available)return;
  $('layer').value=available.id;
  for(let y=1960;y<=2025;y++)option('year',String(y),String(y));
  const requested=new URLSearchParams(location.search).get('year');
  $('year').value=requested&&/^\d{4}$/.test(requested)&&Number(requested)>=1960&&Number(requested)<=2025?requested:String(available.last);
  for(const id of controls)$(id).disabled=false;
  $('layer').addEventListener('change',refreshLayer);
  for(const id of controls.slice(1))$(id).addEventListener('change',()=>{offset=0;render();});
  $('prev').addEventListener('click',()=>{offset=Math.max(0,offset-pageSize);render();});
  $('next').addEventListener('click',()=>{if(nextOffset!==null){offset=nextOffset;render();}});
  refreshLayer();
}
init().catch(e=>{$('status').textContent='Graph unavailable: '+e.message;for(const id of controls)$(id).disabled=true;});
