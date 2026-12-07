import {sampleFlow} from './flow-sample.mjs';

// Pinned research fixtures only. Statistical economy and power-market namespaces
// deliberately remain separate; this is not a geopolitical or causal graph.
function one(doc, predicate) {
  if(doc?.license_url!=='https://creativecommons.org/licenses/by/4.0/' ||
      !Array.isArray(doc.attribution)||!doc.attribution.length||
      !doc.attribution.every(a=>typeof a==='string'&&a.length>0)||
      !Array.isArray(doc.source_urls)||!doc.source_urls.length||
      !doc.source_urls.every(u=>typeof u==='string'&&u.startsWith('https://'))||
      !Array.isArray(doc.rows)||doc.rows.length!==1||!predicate(doc.rows[0]))
    throw Error('Unsupported or incomplete research fixture');
  return doc.rows[0];
}
function provenance(doc) {
  return {attribution:doc.attribution,license:doc.licence,licenseUrl:doc.license_url,
    sourceUrls:doc.source_urls,transforms:doc.transforms};
}
const pct=v=>Number.isFinite(v)&&v>=0&&v<=100;
export function buildGraph({ratioDoc,urbanDoc,flowDoc}, mode='cbpf') {
  if(!['cbpf','cbet'].includes(mode))throw Error('Choose a single physical or commercial series');
  const r=one(ratioDoc,x=>x.economy==='ESP'&&x.year===2024&&x.kind==='derived'&&
    x.status==='qualified_derived'&&x.unit==='kWh_per_person_year'&&
    x.generation_status==='numeric'&&x.population_status==='numeric'&&Number.isFinite(x.value)&&x.value>=0);
  const u=one(urbanDoc,x=>x.economy==='ESP'&&x.year===2024&&x.kind==='derived'&&
    x.status==='descriptive_pair'&&x.urban_status==='numeric'&&x.internet_status==='numeric'&&
    pct(x.urban_pct)&&pct(x.internet_pct));
  const f=sampleFlow(flowDoc,mode);
  const nodes=[
    {id:'ember:ESP:2024:generation',group:'ratio',label:'Electricity generation',namespace:'Ember economy',period:'2024',value:null,unit:'TWh',note:'Input named by the source formula; numeric input is not included in this minimal sample.'},
    {id:'wdi:ESP:2024:population',group:'ratio',label:'Midyear population',namespace:'WDI economy',period:'2024',value:null,unit:'persons',note:'Input named by the source formula; numeric input is not included in this minimal sample.'},
    {id:'derived:ESP:2024:ratio',group:'ratio',label:'Generation per person',namespace:'Qualified derived sample',period:'2024',value:r.value,unit:'kWh/person/year',note:r.scope},
    {id:'wdi:ESP:2024:urban',group:'digital',label:'Urban population',namespace:'WDI economy',period:'2024',value:u.urban_pct,unit:'%',note:u.scope},
    {id:'wdi:ESP:2024:internet',group:'digital',label:'Internet use',namespace:'WDI economy',period:'2024',value:u.internet_pct,unit:'%',note:u.scope},
    {id:'energy-charts:FR',group:'flow',label:'FR reporting area',namespace:'Energy-Charts country series',period:f.window.join(' / '),value:null,unit:null,note:'Source label, not a sovereign boundary assignment.'},
    {id:'energy-charts:ES',group:'flow',label:'ES reporting area',namespace:'Energy-Charts country series',period:f.window.join(' / '),value:null,unit:null,note:'Separate namespace from WDI ESP; no automatic equivalence.'}
  ];
  const edges=[
    {id:'ratio:generation',group:'ratio',from:nodes[0].id,to:nodes[2].id,directed:true,kind:'formula_input',label:'Numerator',period:'2024',value:null,unit:null,note:r.source_formula+'; '+r.not_a_measure_of,provenance:provenance(ratioDoc)},
    {id:'ratio:population',group:'ratio',from:nodes[1].id,to:nodes[2].id,directed:true,kind:'formula_input',label:'Denominator',period:'2024',value:null,unit:null,note:r.source_formula+'; '+r.not_a_measure_of,provenance:provenance(ratioDoc)},
    {id:'digital:pair',group:'digital',from:nodes[3].id,to:nodes[4].id,directed:false,kind:'descriptive_pair',label:'Same-year pair',period:'2024',value:null,unit:null,note:u.scope+'; '+u.not_a_measure_of,provenance:provenance(urbanDoc)},
    {id:'flow:'+mode,group:'flow',from:nodes[5].id,to:nodes[6].id,directed:true,kind:'derived_net_component',label:mode==='cbpf'?'Physical net component':'Scheduled net component',period:f.window.join(' / '),value:f.gwh,unit:'GWh',note:'Eight 15-minute intervals, rectangle integration. Not gross exchange, a grid route, capacity or annual flow. Physical and commercial series are alternatives, never summed.',provenance:{attribution:[f.attribution],license:flowDoc.licence,licenseUrl:f.license,sourceUrls:flowDoc.source_urls,transforms:flowDoc.transforms}}
  ];
  return {schema:'civilization-os-private-research-graph-v1',mode,nodes,edges,
    limitations:['Private attributed sample only; not a complete world graph.',
      'No cross-namespace geometry assignment, causal inference or extrapolation.',
      'Trade values withheld by Dot; no fabricated trade or transport edges.']};
}
export function filterGraph(graph,group='all'){
  if(group==='all')return graph;
  if(!['ratio','digital','flow'].includes(group))throw Error('Unknown relation group');
  return {...graph,nodes:graph.nodes.filter(n=>n.group===group),edges:graph.edges.filter(e=>e.group===group)};
}
