// Curated semantic contracts: each describes a specific measured phenomenon,
// not a generic domain tag or a causal claim. Unknown sources remain unreviewed.
import {DEVELOPMENT} from './development.mjs';
const definitions={
 electricityAccess:{domain:'Energy access',entity:'publisher economy / year',question:'Who is connected to electricity?',story:'A country can generate substantial electricity without universal access. Access is a population coverage measure, not a measure of reliability.',dependsOn:['generation','demand','population'],scenario:'Evaluate a specified increase in access in percentage points; do not infer new generating capacity.',limits:'Does not establish reliability, hours of service, affordability or demand.',derived:'accessGap'},
 internet:{domain:'Digital participation',entity:'publisher economy / year',question:'How much of society participates in the connected world?',story:'Internet adoption is the human side of digital infrastructure. Compare it with electricity access and income without treating correlation as causation.',dependsOn:['electricityAccess','ppp','urban'],scenario:'Specify an adoption target; infrastructure investment and adoption elasticity require separate evidence.',limits:'Internet use is not bandwidth, data-center capacity, coverage, or number of connections.',derived:'internetGap'},
 ppp:{domain:'Material prosperity',entity:'publisher economy / year',question:'What is output per person after adjusting for price levels?',story:'PPP-adjusted output provides context for the economic resources available per person. It is not household income.',dependsOn:['realGdp','population','longevity'],scenario:'An assumed change in per-capita output can be compared over time; welfare and distribution do not follow automatically.',limits:'Constant 2021 international dollars; not nominal USD or median disposable income.',derived:null},
 longevity:{domain:'Human outcomes',entity:'publisher economy / year',question:'What do mortality conditions imply for length of life?',story:'Life expectancy is a demographic outcome that can be compared with access and prosperity. It is not a forecast of the lifetime of a particular person.',dependsOn:['ppp','electricityAccess','urban'],scenario:'Health interventions require age-specific mortality and evidence of effects before modeling a longevity response.',limits:'Period life expectancy; no causal coefficient linking energy, income or healthcare.',derived:null},
 urban:{domain:'Settlement structure',entity:'publisher economy / year',question:'How concentrated is the population in urban settlements?',story:'Urban share describes the distribution of population between urban and nonurban classifications. Explore it alongside cities, transport and electricity, without allocating national totals to specific cities.',dependsOn:['population','city','port','generation'],scenario:'A specified urban share shift changes the percentage allocation only; city migration and housing demand require local data.',limits:'Publisher urban definitions differ; not city population, density, or land cover.',derived:'nonurbanShare'}
};
export const SEMANTIC_CONTRACTS=Object.freeze(Object.fromEntries(Object.entries(definitions).map(([key,v])=>[key,Object.freeze({...v,id:'wdi:'+DEVELOPMENT[key].code,key,unit:DEVELOPMENT[key].unit,stage:'reviewed_observational',dependsOn:Object.freeze(v.dependsOn)})])));
export const MEASURE_RELATIONSHIPS=Object.freeze([
 {from:'generation',to:'demand',kind:'accounting_comparison',rule:'annual generation minus demand; not instantaneous shortage'},
 {from:'population',to:'generation',kind:'derived_ratio',rule:'annual generation per person; not household consumption'},
 {from:'merchandise_imports',to:'supplier_exports',kind:'hypothetical_direct_accounting',rule:'specified import reduction is allocated to baseline mapped supplier edges'},
 {from:'electricityAccess',to:'internet',kind:'research_question',rule:'comparison only; no causal parameter admitted'},
 {from:'urban',to:'city',kind:'scope_context',rule:'national urban share never assigned to individual settlements'}
].map(Object.freeze));
export function contractForInventory(record){
 const id=record?.id;
 if(typeof id!=='string'||!id.startsWith('dot:wdi:'))return null;
 return Object.values(SEMANTIC_CONTRACTS).find(c=>'dot:'+c.id===id)??null;
}
export function territoryStories(world,territory){
 if(!territory)return [];
 return Object.values(SEMANTIC_CONTRACTS).map(c=>{
  const r=territory.development?.[c.key],valid=typeof r?.value==='number'&&Number.isFinite(r.value)&&r.year===world.year;
  const derived=valid&&c.derived?{key:c.derived,value:100-r.value,unit:'percentage points',kind:'derived_complement',formula:'100 − reported percentage',scope:'Complement within publisher definition; not a count of persons.'}:null;
  return {contract:c,year:world.year,value:valid?r.value:null,status:valid?r.status:r?.status??'source_unavailable',derived,source:r?.source??null};
 });
}
