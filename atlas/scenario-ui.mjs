import {simulate} from './scenario-engine.mjs';
import {simulateLinked} from './linked-scenario.mjs';
import {illustrativeRanges,sensitivity} from './sensitivity.mjs';
const $=id=>document.getElementById(id);
const form=$('scenario');
const fields=[['populationPersons','Population (persons)',1000000,1],['realGdpIndex','Real GDP index',100,2],['generationTWh','Generation (TWh/year)',10,3],['otherDemandTWh','Other demand (TWh/year)',8,0],['itCapacityMW','Installed IT capacity (MW)',100,10]];
function cell(row,text){const td=document.createElement('td');td.textContent=text;row.append(td);return td;}
for(const [key,label,value,rate] of fields){
  const row=document.createElement('tr');cell(row,label);
  for(const [prefix,v,min,max] of [['base',value,0,null],['growth',rate,-100,1000]]){
    const input=document.createElement('input');input.type='number';input.name=prefix+'.'+key;input.value=v;input.step='any';input.min=min;input.required=true;
    if(max!==null)input.max=max;
    if(key==='realGdpIndex'&&prefix==='base')input.readOnly=true;
    input.setAttribute('aria-label',label+' '+prefix);cell(row,'').append(input);
  }
  $('assumptions').append(row);
}
const fmt=new Intl.NumberFormat('en',{maximumFractionDigits:4});
const parameterLabels=Object.fromEntries(fields.map(([key,label])=>['growth.'+key,label+' growth']));
Object.assign(parameterLabels,{utilization:'IT utilization',pue:'PUE','link.incomeElasticity':'Income elasticity','link.annualIntensityReduction':'Intensity reduction'});
function renderSensitivity(input,link){
  try{
    const r=sensitivity(input,link,illustrativeRanges(input,link),$('sensitivityMetric').value);
    $('sensitivitySummary').textContent=r.year+' · Baseline: '+fmt.format(r.baseline)+' '+r.unit+' · '+r.comparisons.length+' parameters';
    const inputFmt=(v,u)=>u.startsWith('fraction')?fmt.format(v*100)+'%'+(u.endsWith('/year')?'/year':''):fmt.format(v);
    for(const c of r.comparisons){const row=document.createElement('tr');for(const v of [parameterLabels[c.key]||c.key,inputFmt(c.low,c.inputUnit),inputFmt(c.base,c.inputUnit),inputFmt(c.high,c.inputUnit),fmt.format(c.deltaLow),fmt.format(c.deltaHigh),fmt.format(c.spread)])cell(row,v);$('sensitivityRows').append(row);}
  }catch(e){$('sensitivitySummary').textContent='Sensitivity unavailable: '+e.message;}
}
let dirty=true;
function clearResults(){
  $('results').replaceChildren();$('error').textContent='';$('summary').textContent='';$('sensitivityRows').replaceChildren();$('sensitivitySummary').textContent='';
}
function markDirty(){
  dirty=true;clearResults();$('summary').textContent='Assumptions changed. Run scenario to calculate results.';
}
function run(){
  dirty=true;clearResults();
  try{
    const num=name=>{const el=form.elements.namedItem(name);if(!el||el.value.trim()===''||!el.validity.valid)throw Error('Invalid '+name);return Number(el.value);};
    const base={},growth={};for(const [key] of fields){base[key]=num('base.'+key);growth[key]=key==='otherDemandTWh'&&$('demandModel').value==='linked'?0:num('growth.'+key)/100;}
    const input={startYear:num('startYear'),years:num('years'),base,growth,utilization:num('utilization')/100,pue:num('pue')};
    const link=$('demandModel').value==='linked'?{incomeElasticity:num('incomeElasticity'),annualIntensityReduction:num('intensityReduction')/100}:null;
    const result=link?simulateLinked(input,link):simulate(input);
    for(const r of result.rows){const row=document.createElement('tr');cell(row,String(r.year));for(const v of [r.populationPersons,r.realGdpIndex,r.realGdpPerPersonIndex,r.itCapacityMW,r.computeDemandTWh,r.otherDemandTWh,r.totalDemandTWh,r.generationTWh,r.annualDifferenceTWh])cell(row,fmt.format(v));$('results').append(row);}
    const last=result.rows.at(-1);$('summary').textContent=result.model+' · Final scenario year '+last.year+': compute demand '+fmt.format(last.computeDemandTWh)+' TWh; annual difference '+fmt.format(last.annualDifferenceTWh)+' TWh.';
    dirty=false;renderSensitivity(input,link);
  }catch(e){$('error').textContent=e.message;}
}
function syncMode(){
  const linked=$('demandModel').value==='linked';
  $('linkedControls').hidden=!linked;
  for(const name of ['incomeElasticity','intensityReduction'])form.elements.namedItem(name).disabled=!linked;
  form.elements.namedItem('growth.otherDemandTWh').disabled=linked;
}
$('sensitivityMetric').addEventListener('change',()=>{if(!dirty)run();});
form.addEventListener('input',markDirty);
form.addEventListener('invalid',event=>{markDirty();$('error').textContent='Invalid '+event.target.name;},true);
$('demandModel').addEventListener('change',()=>{syncMode();run();});
form.addEventListener('submit',event=>{event.preventDefault();run();});syncMode();run();
