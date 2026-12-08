import {test} from 'node:test';
import assert from 'node:assert/strict';
import {tradeCascade,territoryBrief,flowAppearance} from './world-story.mjs';
function model(){
 const territories=new Map(['A','B','C','D'].map(id=>[id,{id,name:id,metrics:{},placeIds:[]}]));
 const edges=[['B','A',100],['C','B',50],['D','B',50],['D','C',10],['A','D',20]].map(([source,target,value],i)=>({id:String(i),source,target,kind:'merchandise',unit:'USD',measures:{value}}));
 const incident=new Map([...territories.keys()].map(id=>[id,edges.filter(e=>e.source===id||e.target===id)]));
 return {territories,edges,incident,year:2023,topology:{objects:new Map()}};
}
test('direct-only mode preserves existing shock exactly',()=>{const w=model(),r=tradeCascade(w,'A',.2,0);assert.equal(r.total,20);assert.equal(r.indirect,0);assert.equal(r.affected.size,1);assert.equal(r.direct.delta,-20);});
test('feedback follows observed directed edges and conserves incremental losses',()=>{
 const w=model(),r=tradeCascade(w,'A',.2,.5,2);
 assert.equal(r.stages.length,3);assert.equal(r.stages[0].loss,20);assert.equal(r.stages[1].loss,10);assert.equal(r.stages[2].loss,5);
 assert.equal(r.total,35);assert.equal(r.indirect,15);
 assert.equal(r.affected.get('0').modeled,80);
 for(const x of r.affected.values()){assert.ok(x.modeled>=0&&x.modeled<=x.baseline);assert.ok(Math.abs(x.modeled-x.baseline-x.delta)<1e-8);}
 assert.equal(w.edges[0].measures.value,100);
});
test('feedback caps remaining imports and rejects invalid settings',()=>{
 const w=model();const r=tradeCascade(w,'A',1,.5,3);for(const x of r.affected.values())assert.ok(x.modeled>=0);
 assert.throws(()=>tradeCascade(w,'A',.2,.51));assert.throws(()=>tradeCascade(w,'A',.2,.5,4));
});
test('brief preserves missing observations and real partner links',()=>{
 const w=model(),b=territoryBrief(w,w.territories.get('A'),'trade');
 assert.equal(b.links[0].id,'B');assert.equal(b.links[0].value,100);assert.ok(b.nodes.some(x=>x[1]==='100 USD FOB'));
 assert.equal(territoryBrief(w,w.territories.get('D'),'energy').nodes[0][1],'Unavailable');
});

test("flow legend distinguishes direct, secondary and baseline trade",()=>{const e={kind:"merchandise"};assert.equal(flowAppearance(e).color,0x62ddd3);assert.equal(flowAppearance({...e,modeled:{delta:-5,round:0}}).color,0xff9a73);assert.equal(flowAppearance({...e,modeled:{delta:-1,round:1}}).color,0xc0a1ff);});
