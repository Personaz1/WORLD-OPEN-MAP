// Server-side, read-only advisor tools over the existing admitted annual catalogs.
import {createHash,webcrypto} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {createHistoryQuery,HISTORY_METRICS} from './territory-history.mjs';
import {normalizeLegacyBoundaries} from './globe-geo.mjs';
import {loadPopulationReference} from './population-reference.mjs';
import {loadGdpReference} from './gdp-reference.mjs';
import {loadRealGdpReference} from './real-gdp-reference.mjs';
import {loadEmberYearly} from './ember-yearly.mjs';
import {loadTrade} from './wdi-trade.mjs';

const hash=value=>createHash('sha256').update(value).digest('hex');
const metrics=Object.freeze(Object.keys(HISTORY_METRICS));
const codePattern=/^[A-Z]{3}$/;
const LIMIT=12; // annual points per territory
const own=(o,k)=>Object.hasOwn(o,k);
const plain=o=>o!==null&&typeof o==='object'&&!Array.isArray(o)&&Object.getPrototypeOf(o)===Object.prototype;
const exact=(o,keys)=>plain(o)&&Object.keys(o).length===keys.length&&keys.every(k=>own(o,k));
const assert=(condition,message)=>{if(!condition)throw Error(message);};
const manifest=Object.freeze({
 population:'population-reference.json',nominalGdp:'gdp-reference.json',
 realGdp:'real-gdp-reference.json',electricity:'ember-yearly.json',trade:'wdi-trade.json'
});
const loaders={population:loadPopulationReference,nominalGdp:loadGdpReference,
 realGdp:loadRealGdpReference,electricity:loadEmberYearly,trade:loadTrade};
const referenceScope='Present-day reference geography; conditional publisher-code association, not certified territorial equivalence.';
const statuses={population:'publisher_estimate',balance:'derived_difference'};

export const ADVISOR_TOOLS=Object.freeze([
 {type:'function',function:{name:'compare_series',description:'Read admitted annual indicators for one or two reference territories. Null means missing or held, never zero. Maximum 12 years.',parameters:{type:'object',additionalProperties:false,required:['codes','metric','first','last'],properties:{codes:{type:'array',minItems:1,maxItems:2,uniqueItems:true,items:{type:'string',pattern:'^[A-Z]{3}$'}},metric:{type:'string',enum:[...metrics]},first:{type:'integer',minimum:1960,maximum:2025},last:{type:'integer',minimum:1960,maximum:2025}}}}},
 {type:'function',function:{name:'get_evidence',description:'Retrieve one evidence record previously returned by compare_series in this session.',parameters:{type:'object',additionalProperties:false,required:['id'],properties:{id:{type:'string',pattern:'^[a-f0-9]{64}$'}}}}}
]);

// A trusted process loads only packaged files, with existing catalog checksum gates.
// No network or browser-supplied paths, codes are not canonical entity identities.
export async function loadAdvisorWorld(){
 if(!globalThis.crypto)globalThis.crypto=webcrypto;
 const bytes=await readFile(new URL('../data/ne110.countries.json',import.meta.url));
 const boundaries=normalizeLegacyBoundaries(JSON.parse(bytes.toString('utf8')));
 const digests={geometry:hash(bytes)},catalogs={};
 for(const [name,file] of Object.entries(manifest)){
  const url=new URL('./samples/'+file,import.meta.url);
  const buffer=await readFile(url);
  catalogs[name]=await loaders[name](async requested=>{
   assert(requested.href===url.href,'unexpected catalog path');
   return new Response(buffer);
  });
  digests[name]=hash(buffer);
 }
 return createAdvisorTools({boundaries,catalogs,snapshot:hash(JSON.stringify(digests))});
}

// Trusted caller must pass admitted immutable catalogs, geometry and content identity.
// This factory is not a data admission boundary.
export function createAdvisorTools({boundaries,catalogs,snapshot}){
 assert(Array.isArray(boundaries)&&plain(catalogs)&&typeof snapshot==='string'&&/^[a-f0-9]{64}$/.test(snapshot),'invalid world context');
 const query=createHistoryQuery(),evidence=new Map();
 function compare(args){
  assert(exact(args,['codes','metric','first','last']),'invalid query fields');
  const {codes,metric,first,last}=args;
  assert(Array.isArray(codes)&&codes.length>=1&&codes.length<=2&&new Set(codes).size===codes.length&&codes.every(c=>typeof c==='string'&&codePattern.test(c)),'invalid territory codes');
  assert(metrics.includes(metric)&&Number.isInteger(first)&&Number.isInteger(last)&&first>=1960&&last<=2025&&first<=last&&last-first<LIMIT,'invalid metric or period');
  const features=codes.map(code=>{
   const matches=boundaries.filter(f=>f.properties?.iso3===code);
   assert(matches.length===1,'unknown or ambiguous reference code');
   return matches[0].properties;
  });
  const result=query.query({boundaries,catalogs,metric,features,first,last});
  const provenance=result.provenance===null?null:JSON.parse(JSON.stringify(result.provenance));
  const pending=new Map();
  const series=result.series.map(s=>({code:s.code,label:s.label,points:s.points.map(p=>{
   const record={snapshot,reference_scope:referenceScope,metric,code:s.code,year:p.year,
    unit:result.unit,value:p.value,status:p.status,
    kind:p.value===null?'unavailable':statuses[metric]??'publisher_reported',
    provenance};
   const id=hash(JSON.stringify(record));
   pending.set(id,record);
   return {year:p.year,value:p.value,status:p.status,kind:record.kind,evidence_id:id};
  })}));
  const newCount=[...pending.keys()].filter(k=>!evidence.has(k)).length;
  assert(evidence.size+newCount<=512,'session evidence limit');
  for(const [id,record] of pending)evidence.set(id,record);
  return {snapshot,reference_scope:referenceScope,metric,label:result.label,unit:result.unit,
   source_available:result.sourceAvailable,provenance,series};
 }
 function call(name,args){
  if(name==='compare_series')return compare(args);
  if(name==='get_evidence'){
   assert(exact(args,['id'])&&typeof args.id==='string'&&evidence.has(args.id),'unknown evidence id');
   return JSON.parse(JSON.stringify({id:args.id,...evidence.get(args.id)}));
  }
  throw Error('tool not permitted');
 }
 return Object.freeze({snapshot,call});
}
