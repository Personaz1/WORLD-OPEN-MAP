import {test} from 'node:test';
import assert from 'node:assert/strict';
import {validateComputeSeries,historicalChange,computeSegments} from './compute.mjs';
const fixture=()=>({geography_id:'NLD',geography_scheme:'ISO3',statistic_kind:'grid_delivery',unit:'GWh',license:'CC-BY-4.0',attribution:'Statistics Netherlands (CBS)',source:'https://example.invalid/source',license_url:'https://example.invalid/terms',scope:'Synthetic test scope',modified:'Synthetic',observations:[{year:2025,value:200,release_status:'provisional'},{year:2023,value:100,release_status:'not_marked_provisional'},{year:2024,value:150,release_status:'not_marked_provisional'}]});
test('sort and preserve provisional status without mutation',()=>{const f=fixture(),before=JSON.stringify(f);const s=validateComputeSeries(f);assert.deepEqual(s.rows.map(r=>r.year),[2023,2024,2025]);assert.equal(s.rows.at(-1).release_status,'provisional');assert.equal(JSON.stringify(f),before);});
test('historical change is within one series and carries provisional flag',()=>{assert.deepEqual(historicalChange(validateComputeSeries(fixture()),2023,2025),{first:2023,last:2025,percent:100,provisional:true});});
test('wrong scope kind or missing attribution rejected',()=>{for(const patch of [{statistic_kind:'metered_consumption'},{unit:'TWh'},{attribution:''},{scope:''},{license:'CC-BY-NC-4.0'},{geography_id:'WLD'}])assert.throws(()=>validateComputeSeries({...fixture(),...patch}));});
test('invalid rows rejected',()=>{for(const patch of [{year:2024},{value:-1},{value:Infinity},{value:'200'},{release_status:'unknown'},{value:null}]){const f=fixture();Object.assign(f.observations[0],patch);assert.throws(()=>validateComputeSeries(f));}});
test('zero retained; zero denominator has no change',()=>{const f=fixture();f.observations[1].value=0;const s=validateComputeSeries(f);assert.equal(s.rows[0].value,0);assert.equal(historicalChange(s,2023,2025),null);});
test('no interpolation through missing or omitted years',()=>{const f=fixture();f.observations[2]={year:2024,value:null,release_status:'missing'};const s=validateComputeSeries(f);assert.equal(computeSegments(s).length,2);assert.equal(historicalChange(s,2024,2025),null);f.observations.pop();assert.equal(computeSegments(validateComputeSeries(f)).length,2);});
test('invalid comparison years rejected',()=>assert.throws(()=>historicalChange(validateComputeSeries(fixture()),2025,2023)));
test('Ireland retains different definition and unknown status',()=>{const f=fixture();Object.assign(f,{geography_id:'IRL',statistic_kind:'metered_consumption',attribution:'Central Statistics Office Ireland (CSO)'});f.observations[0].release_status='unspecified';const s=validateComputeSeries(f);assert.equal(s.kind,'metered_consumption');assert.equal(s.rows.at(-1).release_status,'unspecified');});
// Real, pinned research samples; this checks the consumer, not upstream authenticity.
for(const [file,count,first,last,end,kind] of [['cbs-datacenter-annual.json',9,2017,2025,5664,'grid_delivery'],['cso-datacenter-selected.json',2,2024,2025,7663,'metered_consumption']]){
  test('pinned sample: '+file,async()=>{
    const {readFile}=await import('node:fs/promises');
    const s=validateComputeSeries(JSON.parse(await readFile(new URL('./samples/'+file,import.meta.url),'utf8')));
    assert.equal(s.rows.length,count);assert.equal(s.rows[0].year,first);assert.equal(s.rows.at(-1).year,last);assert.equal(s.rows.at(-1).value,end);assert.equal(s.kind,kind);assert.equal(computeSegments(s).length,1);assert.ok(historicalChange(s,first,last).percent>0);
  });
}
