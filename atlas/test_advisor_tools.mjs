import {test} from 'node:test';
import assert from 'node:assert/strict';
import {loadAdvisorWorld,createAdvisorTools,ADVISOR_TOOLS} from './advisor-tools.mjs';

const world=await loadAdvisorWorld();
const ask=(metric,codes=['ESP'],first=2025,last=2025)=>world.call('compare_series',{metric,codes,first,last});
test('all eleven indicators use existing admitted data and units',()=>{
 for(const metric of ADVISOR_TOOLS[0].function.parameters.properties.metric.enum){
  const r=ask(metric);
  assert.equal(r.source_available,true);
  assert.equal(typeof r.series[0].points[0].value,'number');
  assert.equal(r.snapshot,world.snapshot);
  assert.ok(r.provenance);
 }
 assert.equal(ask('population').series[0].points[0].value,49355143);
 assert.equal(ask('generation').series[0].points[0].value,288.315);
 assert.equal(ask('real-gdp').series[0].points[0].value,1468952188359.05);
});
test('exact-year missingness and conditional association preserved',()=>{
 const r=ask('generation',['ESP'],1960,1961);
 assert.ok(r.series[0].points.every(p=>p.value===null&&p.kind==='unavailable'));
 assert.match(r.reference_scope,/conditional publisher-code/);
});
test('comparison and evidence are deterministic and scoped',()=>{
 const r=ask('population',['ESP','IND'],2024,2025);
 const p=r.series[1].points[1],e=world.call('get_evidence',{id:p.evidence_id});
 assert.equal(p.value,1463865525);
 assert.equal(e.code,'IND');assert.equal(e.year,2025);
 assert.equal(e.kind,'publisher_estimate');assert.equal(e.unit,'persons');
 assert.equal(ask('population',['IND']).series[0].points[0].evidence_id,p.evidence_id);
 e.value=0;
 assert.equal(world.call('get_evidence',{id:p.evidence_id}).value,p.value);
 assert.throws(()=>world.call('get_evidence',{id:'a'.repeat(64)}));
});
test('signed derived trade balance is not an observed flow',()=>{
 const p=ask('balance',['USA'],2024,2024).series[0].points[0];
 assert.ok(p.value<0);assert.equal(p.kind,'derived_difference');
});
test('reject arbitrary tools, code and overbroad or malformed queries',()=>{
 for(const x of [{codes:['ESP','ESP']},{codes:['XXX']},{codes:['ESP','IND','USA']},
 {metric:'constructor'},{first:1960,last:2025},{first:2026,last:2026},{extra:1}]){
  assert.throws(()=>world.call('compare_series',{metric:'population',codes:['ESP'],first:2025,last:2025,...x}));
 }
 assert.throws(()=>world.call('run_shell',{}));
});
test('held reference remains null and duplicate geometry rejected',()=>{
 const feature={properties:{iso3:'FRA',name:'Synthetic hold fixture'}};
 const catalogs={population:{first:2025,last:2025,entries:{FRA:{kind:'publisher_economy'}},
 index:new Map([['FRA',new Map([[2025,{year:2025,value:100,availability:'present',observation_kind:'midyear_de_facto_estimate'}]])]])}};
 const config={boundaries:[feature],catalogs,snapshot:'b'.repeat(64)};
 const args={metric:'population',codes:['FRA'],first:2025,last:2025};
 const p=createAdvisorTools(config).call('compare_series',args).series[0].points[0];
 assert.equal(p.status,'research_hold');assert.equal(p.value,null);
 assert.throws(()=>createAdvisorTools({...config,boundaries:[feature,feature]}).call('compare_series',args));
});
