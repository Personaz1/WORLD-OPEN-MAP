import {rollingBacktest} from './rolling-backtest.mjs';
export const MODEL_SKILL_CONFIG=Object.freeze({firstCutoff:1985,lastCutoff:2015,trainingYears:5,horizon:5,step:1});
const cache=new WeakMap();
export function modelSkillRows(boundaries,data,horizon){
 const out=new Map();if(!data?.reference||!Number.isInteger(horizon)||horizon<1||horizon>5)return out;
 let scores=cache.get(data);if(!scores){scores=new Map();cache.set(data,scores);}
 const counts=new Map();for(const f of boundaries){const c=f.properties?.iso3;counts.set(c,(counts.get(c)||0)+1);}
 for(const [code,n] of counts){
  if(n!==1||['FRA','NOR','XKX'].includes(code)||data.entries[code]?.kind!=='publisher_economy')continue;
  if(!scores.has(code)){
   const rows=Array.from({length:66},(_,i)=>data.index.get(code).get(1960+i)||{year:1960+i,value:null,availability:'not_returned'});
   scores.set(code,rollingBacktest(rows,MODEL_SKILL_CONFIG).byHorizon);
  }
  const h=scores.get(code)[horizon-1];const skill=h.skill.skill;
  out.set(code,{value:h.skill.count>=10?skill:null,count:h.skill.count,baselineMAE:h.skill.baselineMAE,modelMAE:h.skill.modelMAE,horizon,kind:'retrospective_same_vintage'});
 }
 return out;
}
export function modelSkillColor(v){
 if(!Number.isFinite(v))return '#53636a';
 if(Math.abs(v)<=0.05)return '#b2a57f';
 return v>0?'#329c81':'#c75a50';
}
