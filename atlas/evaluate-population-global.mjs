import {readFileSync} from 'node:fs';
import {createHash,webcrypto} from 'node:crypto';
import {decodePopulationReference} from './population-reference.mjs';
import {rollingBacktest} from './rolling-backtest.mjs';
import {makeEvaluation,historicalPreference} from './evaluation-journal.mjs';
const bytes=readFileSync(new URL('./samples/population-reference.json',import.meta.url));
const sha=createHash('sha256').update(bytes).digest('hex');
if(sha!=='f6c1176b6f60eb7eed1a7e38c3afeca4b02c928e8b0055a769477d40d2df3a48')throw Error('Archive checksum mismatch');
const data=decodePopulationReference(JSON.parse(bytes));
const config={firstCutoff:1985,lastCutoff:2015,trainingYears:5,horizon:5,step:1};
const counts=Array.from({length:5},(_,i)=>({horizon:i+1,compound:0,persistence:0,abstain:0}));
const economies=[];
for(const [code,entry] of Object.entries(data.entries).sort(([a],[b])=>a.localeCompare(b))){
 if(entry.kind!=='publisher_economy')continue;
 const rows=Array.from({length:66},(_,i)=>data.index.get(code).get(1960+i)||{year:1960+i,value:null,availability:'not_returned'});
 const result=rollingBacktest(rows,config);
 const e=await makeEvaluation(result,{series:code,source:data.provenance.source_url,vintage:data.provenance.last_updated_as_reported,rows,digest:webcrypto.subtle});
 const horizons=e.horizons.map(h=>{const p=historicalPreference(e,h.horizon);counts[h.horizon-1][p.preferred||'abstain']++;return {...h,preferred:p.preferred,reason:p.reason};});
 economies.push({code,name:entry.publisher_country_label,seriesHash:e.seriesHash,horizons});
}
console.log(JSON.stringify({kind:'retrospective_same_vintage',archiveSha256:sha,source:data.provenance.source_url,configuration:config,policy:{minPairs:10,minImprovement:0.05},limitations:['Mirror lacks original observation-status flags.','Same vintage; no live validation.','Overlapping training windows; counts are not independent samples.'],counts,economies}));
