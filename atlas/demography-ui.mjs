import {loadPopulationReference} from './population-reference.mjs';
import {loadGlobal,timeline,segments} from './demography.mjs';
import {backtest, baselineSkill} from './backtest.mjs';
import {rollingBacktest} from './rolling-backtest.mjs';
import {makeEvaluation,readEvaluations,saveEvaluation} from './evaluation-journal.mjs';
const $=id=>document.getElementById(id), svg=$('chart');
let data=null,generation=0,pendingEvaluation=null,evaluationRevision=0;
const number=new Intl.NumberFormat('en');
const label=c=>`${data.entries[c].publisher_country_label||data.entries[c].source_2_label||c} (${c})`;
const display=r=>!r?'—':r.value===null?(r.availability==='reported_null'?'Reported null':'Not returned'):`${number.format(r.value)}${r.observation_kind==='forecast_flagged_by_provider'?' (forecast)':''}`;
function element(name,attrs,text){const e=document.createElementNS('http://www.w3.org/2000/svg',name);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);if(text!==undefined)e.textContent=text;svg.append(e);return e;}
function redraw(){if(!data)return;const a=$('a').value,b=$('b').value,year=Number($('year').value);$('yearValue').textContent=year;const aa=timeline(data,a),bb=b?timeline(data,b):[];const labels=[label(a),b?label(b):'—'];$('headA').textContent=labels[0];$('headB').textContent=labels[1];$('summary').textContent=`${year}: ${labels[0]} — ${display(aa[year-data.first])}${b?`; ${labels[1]} — ${display(bb[year-data.first])}`:''}`;
  svg.replaceChildren();const max=Math.max(1,...aa.concat(bb).filter(r=>r.value!==null).map(r=>r.value));const x=y=>64+(y-data.first)/Math.max(1,data.last-data.first)*672;const y=v=>290-v/max*254;
  for(let i=0;i<=4;i++){const v=max*i/4;element('line',{x1:64,x2:736,y1:y(v),y2:y(v),stroke:'#425667'});element('text',{x:58,y:y(v)+4,'text-anchor':'end',fill:'#b4cad7','font-size':11},new Intl.NumberFormat('en',{notation:'compact',maximumFractionDigits:1}).format(v));}
  for(const yr of new Set([data.first,Math.floor((data.first+data.last)/2),data.last]))element('text',{x:x(yr),y:315,'text-anchor':'middle',fill:'#b4cad7','font-size':12},yr);
  element('line',{x1:x(year),x2:x(year),y1:30,y2:290,stroke:'#e0d4ad','stroke-dasharray':'3 4'});
  [aa,bb].forEach((rs,i)=>{const color=['#80ded0','#f5b875'][i];for(const s of segments(rs)){const forecast=s.kind==='forecast_flagged_by_provider';if(s.rows.length>1)element('polyline',{points:s.rows.map(r=>`${x(r.year)},${y(r.value)}`).join(' '),fill:'none',stroke:color,'stroke-width':2.5,...(forecast?{'stroke-dasharray':'5 4'}:{})});for(const r of s.rows)if(s.rows.length===1||r.year===year)element('circle',{cx:x(r.year),cy:y(r.value),r:3,fill:forecast?'none':color,stroke:color});}});
  $('rows').replaceChildren();aa.forEach((r,i)=>{const tr=document.createElement('tr');for(const v of [r.year,display(r),display(bb[i])]){const td=document.createElement('td');td.textContent=v;tr.append(td);}$('rows').append(tr);});
}
function clearEvaluation(){ $('btRows').replaceChildren();$('btSummary').textContent=$('btRun').disabled?'Evaluation requires at least four annual states.':'Choose a training and holdout window, then evaluate.'; }
function estimateNotice(){return data?.reference?' Mirror does not retain original WDI observation-status flags.':'';}
function evaluate(){
  clearEvaluation();if(!data)return;
  try{
    const num=id=>{const el=$(id);if(!el.value.trim()||!el.validity.valid)throw Error('Invalid '+id);return Number(el.value);};
    const cutoff=num('btCutoff'),trainingYears=num('btTraining'),horizon=num('btHorizon');
    if(cutoff-trainingYears<data.first||cutoff+horizon>data.last)throw Error('Window must fit the imported series range');
    const r=backtest(timeline(data,$('a').value),{cutoff,trainingYears,horizon});
    const fmt=new Intl.NumberFormat('en',{maximumFractionDigits:2});
    const metric=s=>s.count?('MAE '+fmt.format(s.mae)+' persons; MAPE '+fmt.format(s.mapePercent)+'%'):'no eligible years';
    const skill=baselineSkill(r);
    const skillLabel=skill.skill===null?'Unavailable ('+skill.reason+')':fmt.format(skill.skill*100)+'% relative MAE improvement';
    $('btSummary').textContent=label($('a').value)+' · Training '+r.trainingStart+'–'+r.cutoff+' · '+r.scores.compound.count+'/'+r.horizon+' eligible holdout years · Annual compound rate '+fmt.format(r.compoundRate*100)+'% · Constant: '+metric(r.scores.persistence)+' · Compound: '+metric(r.scores.compound)+' · Skill: '+skillLabel+' · Same-vintage retrospective only; not independently verified.'+estimateNotice();
    for(const entry of r.rows){const tr=document.createElement('tr');for(const v of [entry.year,entry.actual===null?'—':number.format(entry.actual),fmt.format(entry.persistence),fmt.format(entry.compound),entry.status]){const td=document.createElement('td');td.textContent=v;tr.append(td);}$('btRows').append(tr);}
  }catch(e){$('btSummary').textContent='Evaluation unavailable: '+e.message;}
}
function clearRolling(){
  evaluationRevision++;pendingEvaluation=null;$('saveEvaluation').disabled=true;$('evaluationStatus').textContent='';
  $('rollRows').replaceChildren();$('rollSkipped').textContent='';$('rollSummary').textContent=$('rollRun').disabled?'Evaluation requires at least four annual states.':'Choose a cutoff range, then evaluate windows.';
}
function evaluateRolling(){
  clearRolling();if(!data)return;
  try{
    const num=id=>{const el=$(id);if(!el.value.trim()||!el.validity.valid)throw Error('Invalid '+id);return Number(el.value);};
    const firstCutoff=num('rollFirst'),lastCutoff=num('rollLast'),trainingYears=num('btTraining'),horizon=num('btHorizon'),step=num('rollStep');
    if(firstCutoff-trainingYears<data.first||lastCutoff+horizon>data.last)throw Error('All windows must fit the imported series range');
    const series=$('a').value,rows=timeline(data,series);
    const r=rollingBacktest(rows,{firstCutoff,lastCutoff,trainingYears,horizon,step});
    const fmt=new Intl.NumberFormat('en',{maximumFractionDigits:2});
    const val=(v,unit='')=>v===null?'—':fmt.format(v)+unit;
    $('rollSummary').textContent=label($('a').value)+' · '+r.windows.length+'/'+r.attempted+' training windows eligible · '+r.skipped.length+' skipped · MAE in persons, MAPE in percent · Same-vintage retrospective only.'+estimateNotice();
    for(const entry of r.byHorizon){const tr=document.createElement('tr');for(const v of [entry.horizon,entry.compound.count,val(entry.persistence.mae),val(entry.compound.mae),val(entry.persistence.mapePercent,'%'),val(entry.compound.mapePercent,'%'),entry.skill.skill===null?'Unavailable ('+entry.skill.reason+')':val(entry.skill.skill*100,'%')]){const td=document.createElement('td');td.textContent=v;tr.append(td);}$('rollRows').append(tr);}
    $('rollSkipped').textContent=r.skipped.length?'Skipped cutoffs (ineligible training years): '+r.skipped.map(w=>w.cutoff+' ('+w.years.join(', ')+')').join('; '):'No training windows skipped.';
    const p=data.provenance;
    pendingEvaluation={result:r,metadata:{series,rows,source:p.source_url||p.indicator_glossary_url||'World Bank WDI SP.POP.TOTL',vintage:String(p.last_updated_as_reported||'unknown')+'; retrieved '+String(p.retrieved_at_utc||'unknown')}};
    $('saveEvaluation').disabled=false;
  }catch(e){$('rollSummary').textContent='Evaluation unavailable: '+e.message;}
}
function populate(){for(const id of ['a','b']){const el=$(id);el.replaceChildren();if(id==='b')el.add(new Option('None',''));for(const [kind,title] of [['publisher_economy','Publisher economies'],['publisher_aggregate','Publisher aggregates'],['unclassified','Unclassified']]){const g=document.createElement('optgroup');g.label=title;Object.keys(data.entries).filter(c=>data.entries[c].kind===kind).sort((a,b)=>label(a).localeCompare(label(b))).forEach(c=>g.append(new Option(label(c),c)));if(g.children.length)el.append(g);}}if(data.index.has('ESP'))$('a').value='ESP';$('b').value='';$('year').min=data.first;$('year').max=data.last;$('year').value=data.last;$('btCutoff').min=data.first;$('btCutoff').max=data.last;const span=data.last-data.first,tooShort=span<3,training=Math.min(5,Math.max(2,Math.floor(span/2))),horizon=Math.max(1,Math.min(5,span-training));for(const id of ['btCutoff','btTraining','btHorizon','btRun','rollFirst','rollLast','rollStep','rollRun'])$(id).disabled=tooShort;$('btCutoff').value=Math.max(data.first,data.last-horizon);$('btTraining').value=training;$('btHorizon').value=horizon;$('rollFirst').min=data.first;$('rollFirst').max=data.last;$('rollLast').min=data.first;$('rollLast').max=data.last;$('rollFirst').value=Math.min(data.last,data.first+training);$('rollLast').value=Math.max(data.first,data.last-horizon);$('rollStep').value=1;clearRolling();clearEvaluation();const p=data.provenance;$('credits').textContent=`${p.attribution||'Attribution missing — do not publish'}. Source: ${p.indicator_glossary_url||'World Bank WDI SP.POP.TOTL'} · Licence: ${p.license_url||'unknown'} · Terms: ${p.binding_terms_url||'unknown'} · Reported revision: ${p.last_updated_as_reported} · Retrieved: ${p.retrieved_at_utc||'unknown'}. Transformation: selected annual series and gap-aware chart. Research only.`;$('referenceNotes').hidden=!data.reference;$('referenceNotes').textContent=data.reference?`Source archive: ${p.source_url} · Packaging licence: ${p.packaging_license}. ${p.notes}`:'';}
async function loadReference(){const token=++generation;data=null;$('controls').hidden=true;$('status').textContent='Checking built-in historical archive…';try{const d=await loadPopulationReference();if(token!==generation)return;data=d;populate();redraw();$('controls').hidden=false;$('status').textContent='Historical WDI-derived archive · '+d.index.size+' publisher entries · '+number.format(d.observationCount)+' values · 1960–2025 · no live API.';}catch(err){if(token===generation){data=null;$('controls').hidden=true;$('status').textContent='Built-in archive unavailable: '+err.message+'. Import a verified local WDI export.';}}}
$('referenceRun').onclick=loadReference;
$('folder').onchange=async e=>{const token=++generation;data=null;$('controls').hidden=true;$('status').textContent='Checking local export…';try{const d=await loadGlobal(e.target.files);if(token!==generation)return;data=d;populate();redraw();$('controls').hidden=false;$('status').textContent=`Local checks passed: ${data.index.size} publisher entries. No upload or API request.`;}catch(err){if(token===generation){data=null;$('status').textContent=`Rejected: ${err.message}`;}}};
$('a').onchange=()=>{redraw();clearEvaluation();clearRolling();};$('b').onchange=redraw;$('year').oninput=redraw;$('btRun').onclick=evaluate;for(const id of ['btCutoff','btTraining','btHorizon'])$(id).oninput=()=>{clearEvaluation();clearRolling();};$('rollRun').onclick=evaluateRolling;for(const id of ['rollFirst','rollLast','rollStep'])$(id).oninput=clearRolling;

function renderEvaluationHistory(){
  const root=$('evaluationHistory');root.replaceChildren();
  try{
    const entries=readEvaluations(localStorage);
    if(!entries.length){root.textContent='No saved evaluations in this browser.';return;}
    const fmt=new Intl.NumberFormat('en',{maximumFractionDigits:2});
    for(const entry of entries){
      const detail=document.createElement('details'),head=document.createElement('summary'),body=document.createElement('p');
      head.textContent=entry.series+' · '+entry.configuration.firstCutoff+'–'+entry.configuration.lastCutoff+' · '+entry.eligible+'/'+entry.attempted+' windows';
      body.textContent=entry.source+' · '+entry.vintage+' · '+new Date(entry.savedAt).toISOString()+' · SHA-256 '+entry.seriesHash;
      body.style.overflowWrap='anywhere';detail.append(head,body);
      for(const h of entry.horizons){const line=document.createElement('p');line.textContent=h.horizon+' yr · '+h.count+' pairs · relative MAE improvement: '+(h.skill===null?'Unavailable':fmt.format(h.skill*100)+'%');detail.append(line);}
      root.append(detail);
    }
  }catch(e){root.textContent='Saved evaluations unavailable: '+e.message;}
}
$('saveEvaluation').onclick=async()=>{
  const pending=pendingEvaluation,revision=evaluationRevision;
  if(!pending)return;
  $('saveEvaluation').disabled=true;
  try{
    const record=await makeEvaluation(pending.result,pending.metadata);
    if(revision!==evaluationRevision)return;
    const entries=saveEvaluation(localStorage,record);
    $('evaluationStatus').textContent='Saved locally · '+entries.length+'/40 records · retrospective, not independent validation.';
    renderEvaluationHistory();
  }catch(e){if(revision===evaluationRevision)$('evaluationStatus').textContent='Save failed: '+e.message;}
  finally{if(revision===evaluationRevision)$('saveEvaluation').disabled=false;}
};
renderEvaluationHistory();
loadReference();
