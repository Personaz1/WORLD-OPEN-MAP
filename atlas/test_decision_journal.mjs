import {test} from 'node:test';
import assert from 'node:assert/strict';
import {validateEntry,readJournal,recordDecision,sameResult,compareDecisions} from './decision-journal.mjs';
const a={territory:'ne:123',name:'Spain',year:2023,mission:'energy',option:'energy-a',title:'Demand first',outcome:'Gap',savedAt:1,metrics:[{label:'Demand',base:265,after:292,unit:'TWh'},{label:'Generation',base:279,after:299,unit:'TWh'},{label:'Final energy',base:906,after:884,unit:'TWh'}]};
const b={...a,option:'energy-b',title:'Close gap',metrics:a.metrics.map((m,i)=>({...m,after:m.after+(i===1?10:0)}))};
test('journal validates schema and keeps bounded independent entries',()=>{
 assert.ok(validateEntry(a));assert.ok(!validateEntry({...a,year:2030}));assert.ok(!validateEntry({...a,option:'food-a'}));assert.ok(!validateEntry({...a,metrics:[...a.metrics,{base:0,after:1,unit:'USD'}]}));
 const entries=recordDecision(Array(40).fill(a),b);assert.equal(entries.length,40);assert.notEqual(entries[0],b);assert.deepEqual(entries[0],b);
});
test('local storage failure or malformed content does not block the world',()=>{
 assert.equal(readJournal(undefined).status,'unavailable or invalid');
 assert.deepEqual(readJournal({getItem:()=>null}).entries,[]);
 assert.equal(readJournal({getItem:()=>JSON.stringify({version:1,entries:[a]})}).entries.length,1);
 assert.equal(readJournal({getItem:()=>JSON.stringify({version:2,entries:[a]})}).status,'unavailable or invalid');
});
test('replay requires matching source baseline and model result',()=>{
 const o={id:a.option,available:true,metrics:a.metrics};assert.ok(sameResult(a,o));assert.ok(!sameResult(a,{...o,available:false}));assert.ok(!sameResult(a,{...o,metrics:b.metrics}));
});
test('comparison only for matching territory year mission units and baseline',()=>{
 assert.deepEqual(compareDecisions(b,a).map(x=>x.delta),[0,10,0]);
 assert.equal(compareDecisions(b,{...a,year:2024}),null);
 assert.equal(compareDecisions(b,{...a,territory:'ne:124'}),null);
 assert.equal(compareDecisions(b,{...a,metrics:a.metrics.map(m=>({...m,base:m.base+1}))}),null);
});
