// Scenario-only map rows. Never writes to observed catalogs or fills unmodeled territories.
const finite=v=>typeof v==='number'&&Number.isFinite(v);
export const SCENARIO_METRICS=Object.freeze({
 balance:Object.freeze({field:'annualDifferenceTWh',label:'Generation minus demand',unit:'TWh',center:0,scale:10}),
 gdp:Object.freeze({field:'realGdpIndex',label:'Real GDP index',unit:'base year = 100',center:100,scale:10}),
 population:Object.freeze({field:'populationPersons',label:'Population',unit:'persons',center:0,scale:1e6}),
 generation:Object.freeze({field:'generationTWh',label:'Electricity generation',unit:'TWh',center:0,scale:10}),
 demand:Object.freeze({field:'totalDemandTWh',label:'Electricity demand',unit:'TWh',center:0,scale:10}),
 compute:Object.freeze({field:'incrementalComputeTWh',label:'Additional compute demand',unit:'TWh',center:0,scale:1})
});
export function scenarioMapRows(result,boundaries,selected,year,metric){
 const rows=new Map();
 if(!Object.hasOwn(SCENARIO_METRICS,metric)||result?.kind!=='hypothetical_scenario'||!Number.isInteger(year)||!selected||!Array.isArray(boundaries)||!boundaries.some(f=>f.properties===selected)||selected.iso3!==result.baseline?.code||selected.name!==result.baseline?.label||boundaries.filter(f=>f.properties?.iso3===selected.iso3).length!==1)return rows;
 const row=result.rows.find(r=>r.year===year),value=row?.[SCENARIO_METRICS[metric].field];
 if(finite(value))rows.set(selected.iso3,{kind:'hypothetical_scenario',year,value,unit:SCENARIO_METRICS[metric].unit});
 return rows;
}
export function scenarioMapColor(value,metric){
 if(!finite(value)||!Object.hasOwn(SCENARIO_METRICS,metric))return '#384650';
 const {center,scale}=SCENARIO_METRICS[metric],v=value-center;
 if(v===0)return '#c5c6c6';
 const light=78-Math.min(42,Math.log10(1+Math.abs(v)/scale)*24);
 return 'hsl('+(v<0?15:190)+' 72% '+light+'%)';
}
export function createScenarioMapControl(doc,onChange){
 const $=id=>doc.getElementById(id);
 let result=null,active=false;
 for(const [key,m] of Object.entries(SCENARIO_METRICS)){
  const option=doc.createElement('option');option.value=key;option.textContent=m.label;$('scenarioMapMetric').append(option);
 }
 function sync(next){
  if(result!==next){
   result=next;active=false;
   if(result){$('scenarioMapYear').min=String(result.rows[0].year);$('scenarioMapYear').max=String(result.rows.at(-1).year);$('scenarioMapYear').value=String(result.rows.at(-1).year);}
  }
  $('scenarioMapToggle').disabled=!result;
  $('scenarioMapToggle').textContent=active?'Return to observations':'Show scenario on map';
  $('scenarioMapToggle').setAttribute('aria-pressed',String(active));
  $('scenarioMapControls').hidden=!active;
  $('mapModeTitle').textContent=active?'EARTH / HYPOTHETICAL SCENARIO':'EARTH / OBSERVATION MODE';
  $('map').classList.toggle('scenario-active',active);
  $('scenarioMapYearValue').textContent=$('scenarioMapYear').value;
  $('scenarioMapStatus').textContent=active?'Only '+result.baseline.label+' is modeled; all other territories are unmodeled. Historical panels stay at the observed base year.':result?'Scenario ready; show on map to explore simulated years.':'Run a territory scenario to enable the modeled map.';
  return active?{result,year:Number($('scenarioMapYear').value),metric:$('scenarioMapMetric').value}:null;
 }
 $('scenarioMapToggle').addEventListener('click',()=>{if(result){active=!active;onChange();}});
 for(const id of ['scenarioMapYear','scenarioMapMetric'])$(id).addEventListener(id==='scenarioMapYear'?'input':'change',()=>onChange());
 return Object.freeze({sync});
}
