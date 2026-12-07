import {simulate} from './scenario-engine.mjs';
import {simulateLinked} from './linked-scenario.mjs';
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
function run(){
  $('results').replaceChildren();$('error').textContent='';$('summary').textContent='';
  try{
    const num=name=>{const el=form.elements.namedItem(name);if(!el||el.value.trim()===''||!el.validity.valid)throw Error('Invalid '+name);return Number(el.value);};
    const base={},growth={};for(const [key] of fields){base[key]=num('base.'+key);growth[key]=key==='otherDemandTWh'&&$('demandModel').value==='linked'?0:num('growth.'+key)/100;}
    const input={startYear:num('startYear'),years:num('years'),base,growth,utilization:num('utilization')/100,pue:num('pue')};
    const result=$('demandModel').value==='linked'?simulateLinked(input,{incomeElasticity:num('incomeElasticity'),annualIntensityReduction:num('intensityReduction')/100}):simulate(input);
    for(const r of result.rows){const row=document.createElement('tr');for(const v of [r.year,r.populationPersons,r.realGdpIndex,r.realGdpPerPersonIndex,r.itCapacityMW,r.computeDemandTWh,r.otherDemandTWh,r.totalDemandTWh,r.generationTWh,r.annualDifferenceTWh])cell(row,fmt.format(v));$('results').append(row);}
    const last=result.rows.at(-1);$('summary').textContent=result.model+' · Final scenario year '+last.year+': compute demand '+fmt.format(last.computeDemandTWh)+' TWh; annual difference '+fmt.format(last.annualDifferenceTWh)+' TWh.';
  }catch(e){$('error').textContent=e.message;}
}
function syncMode(){
  const linked=$('demandModel').value==='linked';
  $('linkedControls').hidden=!linked;
  for(const name of ['incomeElasticity','intensityReduction'])form.elements.namedItem(name).disabled=!linked;
  form.elements.namedItem('growth.otherDemandTWh').disabled=linked;
}
$('demandModel').addEventListener('change',()=>{syncMode();run();});
form.addEventListener('submit',event=>{event.preventDefault();run();});syncMode();run();
