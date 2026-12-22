// Curated, optional guided presentation. Uses admitted observations and existing UI handlers.
const $=id=>document.getElementById(id);
const compact=new Intl.NumberFormat('en',{notation:'compact',maximumFractionDigits:2});
const node=(tag,text='')=>{const el=document.createElement(tag);el.textContent=text;return el;};
const CHAPTERS=[
 {id:'earth',label:'01  Living planet',title:'A world built from reality',body:'Rotate the Earth and select a country. The map uses real reference geography and source-backed statistics. Continue to the next chapter to explore the H3 world and its cities.',layer:'boundaries',tab:'overview',strategy:false,globe:true},
 {id:'people',label:'02  People & cities',title:'Where civilization lives',body:'Population estimates change with the selected year. Compare countries, then search a city to inspect its real location and surrounding hex.',layer:'population',tab:'population',strategy:true,metric:'population'},
 {id:'economy',label:'03  The world economy',title:'Production has a geography',body:'Real GDP compares output in constant 2015 US dollars. Move the time slider to see changes without confusing them with current-dollar inflation.',layer:'real-gdp',tab:'economy',strategy:true,metric:'economy'},
 {id:'energy',label:'04  Energy & power',title:'The metabolism of civilization',body:'Electricity generation powers modern economies. Select a country to inspect its generation, demand and energy mix. Annual energy is not instantaneous power.',layer:'electricity',tab:'energy',strategy:true,metric:'energy'},
 {id:'resources',label:'05  Strategic resources',title:'From minerals to industry',body:'Inspect physical production and reserves in USGS tables. Closed data and ranges are not turned into invented quantities. Select a commodity and a year.',layer:'minerals',tab:'resources',strategy:false},
 {id:'future',label:'06  Possible futures',title:'What if the world changes?',body:'Change assumptions about economic growth, population and electricity. The scenario is a separate hypothetical calculation, not a prediction.',layer:'electricity',tab:'scenario',strategy:false},
 {id:'advisors',label:'07  Intelligence',title:'Ask the civilization',body:'Seven advisors organize evidence from the selected territory and year. Local briefings work offline. AI interpretation requires an explicitly configured provider.',layer:'real-gdp',tab:'advisors',strategy:false}
];
export function createPresentation(){
 if(new URLSearchParams(location.search).get('presentation')!=='1')return null;
 document.documentElement.dataset.presentation='true';
 const tour=$('presentationTour'),story=$('presentationStory'),kpis=$('presentationKPIs'),action=$('presentationAction');
 tour.hidden=story.hidden=kpis.hidden=false;
 let active=null,initialized=false,starting=false;
 function setLayer(layer){
  const option=[...$('layer').options].find(o=>o.value===layer);
  if(!option||option.disabled)return false;
  $('layer').value=layer;$('layer').dispatchEvent(new Event('change'));return true;
 }
 function mode(strategy){
  if(($('strategyWorldToggle').getAttribute('aria-pressed')==='true')!==strategy)$('strategyWorldToggle').click();
 }
 function tab(key){document.querySelector('[data-dossier-tab="'+key+'"]')?.click();}
 function change(id,value){
  $(id).value=value;$(id).dispatchEvent(new Event('change'));
 }
 async function open(chapter){
  if(starting)return;
  starting=true;
  try{
   if($('scenarioMapToggle').getAttribute('aria-pressed')==='true')$('scenarioMapToggle').click();
   mode(chapter.strategy);
   change('cameraMode',chapter.globe&&!$('cameraMode').querySelector('option[value=globe]').disabled?'globe':'flat');$('reset').click();
   $('strategyTokens').checked=Boolean(chapter.metric);
   if(chapter.metric)change('strategyMetric',chapter.metric);else $('strategyTokens').dispatchEvent(new Event('change'));
   if(chapter.id==='resources'){
    tab('resources');$('mineralExplorer').open=true;
    // Allow pinned loader to finish; no external API request.
    await Promise.race([new Promise(resolve=>{let i=0;const t=setInterval(()=>{if(!$('mineralShowMap').disabled||++i>=100){clearInterval(t);resolve();}},50);}),new Promise(resolve=>setTimeout(resolve,5100))]);
    if(!$('mineralShowMap').disabled)$('mineralShowMap').click();
    else setLayer('rent-total');
   }else setLayer(chapter.layer);
   tab(chapter.tab);
   active=chapter;
   for(const button of tour.querySelectorAll('button[data-chapter]'))button.setAttribute('aria-pressed',String(button.dataset.chapter===chapter.id));
   $('presentationChapter').textContent='CHAPTER '+(CHAPTERS.indexOf(chapter)+1)+' / '+CHAPTERS.length;
   $('presentationTitle').textContent=chapter.title;
   $('presentationCopy').textContent=chapter.body;
   $('presentationNext').textContent=chapter===CHAPTERS.at(-1)?'Start again':'Next chapter';
   action.hidden=!['people','economy','resources','future'].includes(chapter.id);
   action.textContent=({people:'Explore Madrid',economy:'Compare 2000',resources:'Mineral tables',future:'Adjust assumptions'})[chapter.id]??'';
   document.querySelector('.territory-panel').scrollTop=0;
   if(chapter.id==='future'&&!$('territoryScenarioRun').disabled){$('territoryScenarioRun').click();if(!$('scenarioMapToggle').disabled)$('scenarioMapToggle').click();}
  }finally{starting=false;}
 }
 for(const chapter of CHAPTERS){
  const button=node('button',chapter.label);button.type='button';button.dataset.chapter=chapter.id;button.setAttribute('aria-pressed','false');button.addEventListener('click',()=>open(chapter));$('presentationChapters').append(button);
 }
 action.addEventListener('click',()=>{
  if(active?.id==='people'){
   $('strategyTokens').checked=false;$('strategyTokens').dispatchEvent(new Event('change'));
   $('strategySearch').value='Madrid';$('strategySearch').dispatchEvent(new Event('input'));
   const button=[...$('strategySearchResults').querySelectorAll('button')].find(b=>b.textContent==='Madrid · city · Spain');
   if(button)button.click();
   else {action.textContent='City archive loading';}
  }else if(active?.id==='economy'){
   const year=$('worldYear');year.value=year.value==='2000'?'2025':'2000';year.dispatchEvent(new Event('input'));
   action.textContent=year.value==='2000'?'Return to 2025':'Compare 2000';
  }else if(active?.id==='resources'){
   $('mineralExplorer').open=true;$('mineralExplorer').scrollIntoView({block:'start',behavior:'smooth'});
  }else if(active?.id==='future'){
   $('territoryScenarioForm').scrollIntoView({block:'start',behavior:'smooth'});
  }
 });
 $('presentationNext').addEventListener('click',()=>open(CHAPTERS[(CHAPTERS.indexOf(active)+1)%CHAPTERS.length]));
 $('presentationExit').addEventListener('click',()=>{location.href=location.pathname;});
 let signature='';
 function sync({state,selected,boundaries}){
  if(!state)return;
  const code=selected?.iso3,year=state.year;
  const p=state.population?.matched.get(code),g=state.realGdp?.matched.get(code),e=state.electricity?.matched.get(code),t=state.trade?.matched.get(code);
  const items=[['Population',p?.value,'people'],['Real GDP',g?.value,'2015 USD'],['Electricity',e?.value,'TWh generated'],['Net trade',t?.balance,'current USD']];
  const next=JSON.stringify([code,year,items]);
  if(signature!==next){signature=next;kpis.replaceChildren();for(const [label,value,unit] of items){const card=node('div');card.className='kpi';card.append(node('small',label),node('strong',value==null?'—':compact.format(value)),node('small',unit));kpis.append(card);}}
  if(!initialized&&boundaries?.length&&state.population?.matched.size>0&&state.realGdp?.matched.size>0&&state.electricity?.matched.size>0){
   initialized=true;queueMicrotask(()=>{
    const index=boundaries.findIndex(f=>f.properties.iso3==='ESP');
    if(!selected&&index>=0){$('territoryPicker').value=String(index);$('territoryPicker').dispatchEvent(new Event('change'));}
    open(CHAPTERS[0]);
   });
  }
 }
 return Object.freeze({sync});
}
