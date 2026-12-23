import {test} from 'node:test';
import assert from 'node:assert/strict';
import {SEMANTIC_CONTRACTS,contractForInventory,territoryStories,MEASURE_RELATIONSHIPS} from './world-meaning.mjs';
test('semantic review is explicit and never inferred from domain tags',()=>{
 assert.equal(Object.keys(SEMANTIC_CONTRACTS).length,5);
 assert.equal(contractForInventory({id:'dot:wdi:IT.NET.USER.ZS'}).key,'internet');
 assert.equal(contractForInventory({id:'dot:wdi:UNREVIEWED'}),null);
 assert.equal(contractForInventory({id:'foundation:IT.NET.USER.ZS'}),null);
 assert.ok(MEASURE_RELATIONSHIPS.some(r=>r.kind==='research_question'));
});
test('territory stories preserve units and missingness, derive only complements',()=>{
 const t={development:{internet:{value:95,year:2023,status:'published_value_status_unspecified'},electricityAccess:{value:100,year:2023},urban:{value:null,year:2023},ppp:{value:1,year:2025}}};
 const s=territoryStories({year:2023},t);
 assert.equal(s.find(x=>x.contract.key==='internet').derived.value,5);
 assert.equal(s.find(x=>x.contract.key==='electricityAccess').derived.value,0);
 assert.equal(s.find(x=>x.contract.key==='urban').derived,null);
 assert.equal(s.find(x=>x.contract.key==='ppp').value,null);
});
