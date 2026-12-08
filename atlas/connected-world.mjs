// Shared world graph: source identities remain distinct from visual reference associations.
import {pickCountry,polygons} from './globe-geo.mjs';
import {territoryAnchor} from './strategy-map.mjs';
import {cellAt,describeCell} from './strategy-world.mjs';
import * as h3 from '../vendor/h3-js.mjs';
const HOLD=new Set(['FRA','NOR','XKX']);
const finite=v=>typeof v==='number'&&Number.isFinite(v);
const val=(r,k='value')=>finite(r?.[k])?r[k]:null;
const difference=(a,b)=>a!==null&&b!==null?a-b:null;
const SOURCE_SCOPE='Conditional visual reference association; publisher footprint and historical validity unverified. Not an identity merge or physical route.';
export function buildWorldTopology(boundaries,places,registry,geology=null){
 const territories=new Map(),features=new Map(),byCode=new Map(),duplicates=new Set();
 for(const f of boundaries){
  if(typeof f.id!=='string'||features.has(f.id))throw Error('Missing or duplicate reference feature ID');
  features.set(f.id,f);const p=f.properties;
  territories.set(f.id,{id:f.id,kind:'territory',name:p.name,code:p.iso3,anchor:territoryAnchor(f),feature:f});
  if(p.iso3){if(byCode.has(p.iso3))duplicates.add(p.iso3);byCode.set(p.iso3,f.id);}
 }
 for(const code of duplicates)byCode.delete(code);
 const objects=new Map(),cells=new Map(),inside=new Map();
 // Bounding boxes accelerate exact point containment; no nearest-country assignment.
 const candidates=boundaries.map(f=>({f,boxes:polygons(f).map(p=>{
  const lons=p[0].map(v=>v[0]),lats=p[0].map(v=>v[1]);
  return [Math.min(...lons),Math.min(...lats),Math.max(...lons),Math.max(...lats)];
 })}));
 for(const p of [...places?.records??[],...geology?.records??[]]){
  const eligible=candidates.filter(({boxes})=>boxes.some(([w,s,e,n])=>p.lon>=w&&p.lon<=e&&p.lat>=s&&p.lat<=n)).map(x=>x.f);
  const feature=pickCountry(eligible,p.lon,p.lat),territory=feature?.id??null,cell=cellAt(p.lon,p.lat,6);
  const obj=Object.freeze({...p,territory,cell,association:territory?'point_in_reference_polygon':'unassigned_reference_geometry'});
  objects.set(p.id,obj);
  if(!cells.has(cell))cells.set(cell,[]);cells.get(cell).push(p.id);
  if(territory){if(!inside.has(territory))inside.set(territory,[]);inside.get(territory).push(p.id);}
 }
 const associations=new Map();
 // Explicitly use review candidates for display placement only. Never change join_allowed.
 if(registry)for(const ns of ['baci','eurostat']){
  for(const n of registry.list({namespace:ns,status:'candidate'})){
   const r=registry.inspect(n.id),a=r?.anchors?.[0];
   if(r?.review?.join_allowed!==false||r.anchors.length!==1||!a?.iso3||a.kind!=='state_in_publisher_model'||HOLD.has(a.iso3))continue;
   const id=byCode.get(a.iso3),f=features.get(id);
   // Exact Natural Earth identifier, ISO3 and ISO2 must agree across both resolutions.
   if(id!==a.id||f?.properties.iso3!==a.iso3||f?.properties.iso2!==a.iso2||!territories.get(id)?.anchor)continue;
   associations.set(n.id,id);
  }
 }
 return {territories,features,byCode,objects,cells,inside,associations,placeScope:places?.scope??null,geology,placeCount:places?.records.length??0,unlocated:new Map((geology?.unlocated??[]).map(p=>[p.id,p]))};
}
export function buildWorldState(topology,annual,{trade=null,electricity=null,resources=null,mineral=null}={}){
 const year=annual.year,territories=new Map();
 for(const [id,n] of topology.territories){
  const c=n.code,eligible=topology.byCode.get(c)===id&&!HOLD.has(c);
  const r=k=>eligible?annual[k]?.matched.get(c):null;
  const p=r('population'),g=r('realGdp'),nom=r('nominalGdp'),e=r('electricity'),t=r('trade');
  const metrics={population:val(p),realGdp:val(g),nominalGdp:val(nom),generation:val(e),demand:val(e,'demand'),exports:val(t,'exports'),imports:val(t,'imports'),tradeBalance:val(t,'balance')};
  const derived={annualElectricityDifference:difference(metrics.generation,metrics.demand),electricityPerPerson:metrics.population>0&&metrics.generation!==null?metrics.generation*1e9/metrics.population:null};
  territories.set(id,{...n,metrics,derived,energyMix:e?.mix??null,resourceRents:eligible?resources?.get(c)??null:null,mineral:eligible?mineral?.rows.get(c)??null:null,
   observations:{population:p??null,realGdp:g??null,nominalGdp:nom??null,electricity:e??null,trade:t??null},
   placeIds:topology.inside.get(id)??[]});
 }
 const edges=[],coverage={merchandise:{available:trade?.year===year,sourceRows:0,mapped:0},electricity:{available:!!electricity?.byYear.has(year),sourceRows:0,mapped:0}};
 function add(kind,row,namespace,measures,provenance){
  const from=namespace+':'+row.from,to=namespace+':'+row.to,source=topology.associations.get(from),target=topology.associations.get(to),c=coverage[kind];c.sourceRows++;
  if(!source||!target||source===target)return;
  c.mapped++;edges.push(Object.freeze({id:kind+':'+row.from+':'+row.to+':'+year,kind,from,to,source,target,year,unit:row.unit,measures,provenance,scope:SOURCE_SCOPE}));
 }
 if(coverage.merchandise.available)for(const row of trade.index.values())if(row.value>0)add('merchandise',row,'baci',{value:row.value},trade.provenance);
 if(coverage.electricity.available)for(const row of electricity.byYear.get(year))if(row.active)add('electricity',row,'eurostat',{exporter:row.exporter,importer:row.importer},electricity.provenance);
 const incident=new Map([...territories.keys()].map(id=>[id,[]]));
 for(const e of edges){incident.get(e.source).push(e);incident.get(e.target).push(e);}
 return {kind:'observed_reference',year,topology,territories,edges,incident,coverage};
}
export function edgeValue(e){return e.kind==='merchandise'?e.measures.value:e.measures.exporter;}
export function selectWorldEdges(world,id,kind='both',limit=8){
 const rows=world.incident.get(id)??[];
 const out=[];
 for(const k of ['merchandise','electricity']){
  if(kind!=='both'&&kind!==k)continue;
  for(const dir of ['incoming','outgoing']){
   const eligible=rows.filter(e=>e.kind===k&&(dir==='incoming'?e.target===id:e.source===id)&&edgeValue(e)>0).sort((a,b)=>edgeValue(b)-edgeValue(a)||a.id.localeCompare(b.id));
   out.push(...eligible.slice(0,limit));
  }
 }
 return out;
}
// Pure, reversible scenario. Reduces observed mapped incoming merchandise edges only.
// No claim of substitution, indirect effects, GDP loss or full import coverage.
export function shockImports(world,id,fraction){
 if(!world.territories.has(id)||!finite(fraction)||fraction<0||fraction>1)throw Error('Invalid shock');
 const affected=new Map(),suppliers=new Map();let total=0,base=0;
 for(const e of world.incident.get(id)??[]){
  if(e.kind!=='merchandise'||e.target!==id)continue;
  const original=e.measures.value,delta=-original*fraction;
  affected.set(e.id,{baseline:original,modeled:original+delta,delta,unit:e.unit});
  suppliers.set(e.source,(suppliers.get(e.source)??0)+delta);base+=original;total+=delta;
 }
 return {kind:'hypothetical_direct_exposure',year:world.year,target:id,fraction,affected,suppliers,baseline:base,delta:total,scope:'Mapped BACI merchandise flows only; direct gross export exposure, not GDP loss or a forecast.'};
}
export function inspectWorldCell(world,id,terrain=null){
 const d=describeCell(id,null),res=d.res;
 const objects=[...world.topology.objects.values()].filter(p=>h3.latLngToCell(p.lat,p.lon,res)===id);
 return {...d,records:objects,counts:{city:objects.filter(p=>p.kind==='city').length,airport:objects.filter(p=>p.kind==='airport').length,port:objects.filter(p=>p.kind==='port').length,deposit:objects.filter(p=>p.kind==='deposit').length},scope:world.topology.placeScope,terrain};
}
