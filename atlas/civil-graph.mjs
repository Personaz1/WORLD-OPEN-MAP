import {incidentReports} from './eurostat-pairs.mjs';
import {baciIncident} from './baci-pairs.mjs';

// Read-only federated graph. Identity, measure and calendar scope are explicit.
const descriptors=Object.freeze({
  'electricity':Object.freeze({namespace:'eurostat',kind:'annual_electricity_reports',unit:'GWh',first:2010,last:2024,measures:Object.freeze(['exporter_report','importer_report']),defaultMeasure:'exporter_report'}),
  'merchandise':Object.freeze({namespace:'baci',kind:'harmonized_merchandise_value',unit:'current_USD_FOB',first:2023,last:2023,measures:Object.freeze(['harmonized_value']),defaultMeasure:'harmonized_value'})
});
const has=(o,k)=>Object.hasOwn(o,k);
function assert(v,msg){if(!v)throw Error(msg);}
function nodeId(ns,code){return ns+':'+code;}
function makeEdge(d,from,to,year,values,extra={}){
  const source=nodeId(d.namespace,from),target=nodeId(d.namespace,to);
  return {id:d.kind+':'+from+':'+to+':'+year,kind:d.kind,source,target,year,unit:d.unit,measures:values,...extra};
}
function nodesFor(layer,data){
  if(!data)return [];
  const d=descriptors[layer];
  const entries=layer==='electricity'?Object.entries(data.codes):[...data.codes].map(([c,a])=>[c,a.name]);
  return entries.map(([code,label])=>({id:nodeId(d.namespace,code),namespace:d.namespace,code,label}));
}
export function createCivilGraph({electricity=null,merchandise=null}={}){
  const catalogs={electricity,merchandise},nodes=new Map();
  for(const layer of Object.keys(descriptors)){
    for(const n of nodesFor(layer,catalogs[layer]))nodes.set(n.id,Object.freeze(n));
  }
  function layers(){
    return Object.entries(descriptors).map(([id,d])=>({id,...d,available:!!catalogs[id],nodeCount:nodesFor(id,catalogs[id]).length,provenance:catalogs[id]?.provenance??null}));
  }
  function listNodes(layer){
    assert(has(descriptors,layer),'Unknown graph layer');
    return [...nodes.values()].filter(n=>n.namespace===descriptors[layer].namespace).sort((a,b)=>a.label.localeCompare(b.label)||a.id.localeCompare(b.id));
  }
  function query({layer,node,year,direction='both',measure,includeZero=false,offset=0,limit=40}={}){
    assert(has(descriptors,layer),'Unknown graph layer');
    const d=descriptors[layer],data=catalogs[layer];
    measure=measure??d.defaultMeasure;
    assert(d.measures.includes(measure),'Invalid layer measure');
    assert(Number.isInteger(year)&&year>=1&&year<=9999,'Invalid calendar year');
    assert(['both','incoming','outgoing'].includes(direction),'Invalid direction');
    assert(typeof includeZero==='boolean','Invalid zero filter');
    assert(Number.isSafeInteger(offset)&&offset>=0&&Number.isInteger(limit)&&limit>=1&&limit<=200,'Invalid pagination');
    assert(typeof node==='string'&&node.startsWith(d.namespace+':'),'Incompatible node namespace');
    const result={layer,node,year,direction,measure,unit:d.unit,offset,limit,status:'ok',observedCount:0,filteredCount:0,edges:[],nextOffset:null,provenance:data?.provenance??null};
    if(!data)return {...result,status:'source_unavailable'};
    if(!nodes.has(node))return {...result,status:'unknown_node'};
    if(year<d.first||year>d.last)return {...result,status:'year_unavailable'};
    const code=nodes.get(node).code;
    let edges;
    if(layer==='electricity'){
      const q=incidentReports(data,code,year,{includeZero:true});
      if(!q)return {...result,status:'year_unavailable'};
      edges=q.rows.map(r=>makeEdge(d,r.from,r.to,year,{exporter_report:r.exporter,importer_report:r.importer},{active:r.active,reportDifference:r.difference}));
    }else{
      const q=baciIncident(data,code,year);
      if(!q)return {...result,status:'year_unavailable'};
      edges=[...q.incoming,...q.outgoing].map(r=>makeEdge(d,r.from,r.to,year,{harmonized_value:r.value},{active:r.value>0,productRows:r.productRows}));
    }
    const directed=edges.filter(e=>direction==='both'||(direction==='incoming'?e.target===node:e.source===node));
    // Keep an edge with a positive alternative report even if the chosen report is zero.
    const filtered=directed.filter(e=>includeZero||e.active||Object.values(e.measures).includes(null));
    filtered.sort((a,b)=>{
      const x=a.measures[measure],y=b.measures[measure];
      if(x===null&&y!==null)return 1;
      if(y===null&&x!==null)return -1;
      return (y??0)-(x??0)||a.id.localeCompare(b.id);
    });
    const page=filtered.slice(offset,offset+limit);
    return {...result,observedCount:directed.length,filteredCount:filtered.length,edges:page,nextOffset:offset+page.length<filtered.length?offset+page.length:null};
  }
  return Object.freeze({layers,listNodes,query,getNode:id=>nodes.get(id)??null});
}
