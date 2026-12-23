// Internal one-shot bridge, invoked by the trusted Python orchestrator, not the browser.
import {loadAdvisorWorld,ADVISOR_TOOLS} from './advisor-tools.mjs';
let bytes=0;const chunks=[];
for await(const chunk of process.stdin){bytes+=chunk.length;if(bytes>16384)throw Error('input limit');chunks.push(chunk);}
try{
 const request=JSON.parse(Buffer.concat(chunks).toString('utf8'));
 if(request?.name==='schema'&&Object.keys(request).length===1){
  console.log(JSON.stringify({tools:ADVISOR_TOOLS}));
 }else if(request?.name==='compare_series'&&Object.keys(request).length===2){
  const world=await loadAdvisorWorld();
  const result=world.call('compare_series',request.args);
  const evidence=result.series.flatMap(s=>s.points.map(p=>world.call('get_evidence',{id:p.evidence_id})));
  console.log(JSON.stringify({result,evidence}));
 }else throw Error('unsupported request');
}catch{console.log(JSON.stringify({error:'invalid_world_query'}));process.exitCode=1;}
