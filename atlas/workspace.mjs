import {RESOURCE_VIEWS} from "./resources.mjs";
// Presentation-only command shell. Existing validated renderers and catalogs remain authoritative.
export const MODES=Object.freeze({
  geography:Object.freeze({layers:['boundaries','airports','earthquakes','history'],preferred:'boundaries',dossier:'overview'}),
  population:Object.freeze({layers:['population'],preferred:'population',dossier:'population'}),
  economy:Object.freeze({layers:['real-gdp','gdp'],preferred:'real-gdp',dossier:'economy'}),
  energy:Object.freeze({layers:['electricity','electricity-demand','electricity-capacity','electricity-emissions','electricity-intensity','energy'],preferred:'electricity',dossier:'energy'}),
  trade:Object.freeze({layers:['trade-exports','trade-imports','trade-balance'],preferred:'trade-balance',dossier:'trade'}),
  resources:Object.freeze({layers:[...Object.keys(RESOURCE_VIEWS),'minerals'],preferred:'rent-total',dossier:'resources'})
});
const TOOLS=Object.freeze({
  'demography.html':{title:'Population Intelligence',year:false},
  'energy.html':{title:'Energy scenarios',year:false},
  'compute.html':{title:'Compute Intelligence',year:false},
  'scenario.html':{title:'Scenario Lab',year:false},
  'world-graph.html':{title:'Evidence samples',year:false},
  'electricity-pairs.html':{title:'Bilateral electricity',year:true},
  'merchandise-pairs.html':{title:'Bilateral merchandise',year:true},
  'civil-graph.html':{title:'Civilizational graph',year:true},
  'identity-registry.html':{title:'Identity review',year:false}
});
export function modeForLayer(layer){return Object.keys(MODES).find(k=>MODES[k].layers.includes(layer))??'geography';}
export function modeLayer(mode,enabled){
  if(!Object.hasOwn(MODES,mode))return null;
  const m=MODES[mode];return enabled.includes(m.preferred)?m.preferred:m.layers.find(x=>enabled.includes(x))??null;
}
export function stepYear(year,min,max,delta){
  if(![year,min,max,delta].every(Number.isInteger)||min>max)return null;
  return Math.max(min,Math.min(max,year+delta));
}
export function toolTarget(path,year){
  if(!Object.hasOwn(TOOLS,path))return null;
  const t=TOOLS[path];
  if(t.year&&(!Number.isInteger(year)||year<1||year>9999))return null;
  return {path,title:t.title,year:t.year?year:null,href:path+(t.year?'?year='+year:'')};
}
export function createWorkspace({document:doc,onSelect}){
  const $=id=>doc.getElementById(id),layer=$('layer'),year=$('worldYear'),picker=$('territoryPicker');
  const modeButtons=[...doc.querySelectorAll('[data-world-mode]')],tabs=[...doc.querySelectorAll('[data-dossier-tab]')];
  let features=null,activeDossier='overview',activeLayer=null,openTool=null;
  let agentScope = '', lastBrief = '';
  async function showAgentBrief(){
    const node=$('agentBrief');
    if(!node || activeDossier!=='advisors' || !agentScope || agentScope===lastBrief)return;
    const scope=agentScope;
    lastBrief=scope;
    node.textContent='';
    try{
      const response=await fetch('/api/agents',{method:'POST',
        headers:{'Content-Type':'application/json','X-Civilization-Advisor':'1'},body:scope});
      if(!response.ok)return;
      const data=await response.json();
      if(agentScope!==scope)return;
      const entry=data.history[0];
      const latest=entry?.title??entry?.memo?.material??entry?.reply?.finding??entry?.report?.finding;
      node.textContent=data.report.finding+(latest?' · '+latest:'');
      const report=data.research?.[0];
      if(report){
        const mine=report.code===data.code;
        const rows=mine?report.observations:report.peer_observations;
        const card=doc.createElement('div');
        card.className='advisor-card';
        const title=doc.createElement('b');
        title.textContent='ИИ · '+report.topic+' · текущий архив';
        card.append(title);
        if(rows?.length){
          const a=doc.createElement('a');
          a.href=rows[0].url;
          a.target='_blank';
          a.rel='noopener noreferrer';
          a.textContent=rows[0].year+' · '+rows[0].value.toLocaleString('ru')+' '+rows[0].unit+' ↗';
          card.append(a);
        }
        const memo=doc.createElement('small');
        memo.textContent='Черновик · '+(mine?report.government:report.reply);
        card.append(memo);
        node.prepend(card);
      }
    }catch{if(scope===lastBrief)lastBrief='';}
  }
  function showDossier(group){
    activeDossier=group;
    showAgentBrief();
    for(const tab of tabs)tab.setAttribute('aria-pressed',String(tab.dataset.dossierTab===group));
    for(const panel of doc.querySelectorAll('[data-dossier-panel]'))panel.hidden=panel.dataset.dossierPanel!==group;
  }
  for(const tab of tabs)tab.addEventListener('click',()=>showDossier(tab.dataset.dossierTab));
  function enabledLayers(){return layer.disabled?[]:[...layer.options].filter(o=>!o.disabled).map(o=>o.value);}
  for(const button of modeButtons)button.addEventListener('click',()=>{
    const mode=button.dataset.worldMode,target=modeLayer(mode,enabledLayers());
    if(!target)return;
    showDossier(MODES[mode].dossier);
    if(layer.value!==target){layer.value=target;layer.dispatchEvent(new Event('change'));}
  });
  for(const [id,delta] of [['previousYear',-1],['nextYear',1]])$(id).addEventListener('click',()=>{
    const value=stepYear(Number(year.value),Number(year.min),Number(year.max),delta);
    if(value!==null&&value!==Number(year.value)){year.value=String(value);year.dispatchEvent(new Event('input'));}
  });
  picker.addEventListener('change',()=>{
    if(!features||picker.value==='')return;
    const i=Number(picker.value);if(Number.isInteger(i)&&i>=0&&i<features.length)onSelect(features[i].properties);
  });
  function closeTool(){
    openTool=null;$('analysisDock').hidden=true;$('worldStage').classList.remove('dock-open');
    $('analysisFrame').removeAttribute('src');$('dockContext').textContent='';
    $('dockSync').hidden=true;
    for(const a of doc.querySelectorAll('[data-workspace-tool]'))a.removeAttribute('aria-current');
  }
  function launchTool(path,context={}){
    const target=toolTarget(path,context.year??Number(year.value));if(!target)return;
    if(path==='identity-registry.html'&&typeof context.node==='string'&&/^(wdi|ember|eurostat|baci):.{1,120}$/.test(context.node))target.href+='?node='+encodeURIComponent(context.node);
    openTool=target;$('analysisDock').hidden=false;$('worldStage').classList.add('dock-open');
    $('dockTitle').textContent=target.title;$('analysisFrame').title=target.title;
    $('analysisFrame').src=target.href;$('dockStandalone').href=target.href;
    for(const a of doc.querySelectorAll('[data-workspace-tool]')){if(a.dataset.workspaceTool===path)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');}
    syncDock();
  }
  function syncDock(){
    if(!openTool)return;
    const current=Number(year.value),different=openTool.year!==null&&openTool.year!==current;
    $('dockSync').hidden=!different;
    $('dockContext').textContent=openTool.year===null?'Independent analytical controls; map state preserved.':'Opened for '+openTool.year+(different?' · Map year '+current+'; reload panel to synchronize.':' · Calendar context passed; publisher identity selected separately.');
  }
  for(const a of doc.querySelectorAll('[data-workspace-tool]'))a.addEventListener('click',event=>{
    if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
    event.preventDefault();const menu=a.closest('details');if(menu)menu.open=false;launchTool(a.dataset.workspaceTool);
  });
  // Only the active same-origin frame can request an allowlisted tool navigation.
  doc.defaultView.addEventListener('message',event=>{
    if(!openTool||event.origin!==doc.defaultView.location.origin||event.source!==$('analysisFrame').contentWindow)return;
    const m=event.data;
    if(m?.type!=='civilization-workspace-navigation'||typeof m.path!=='string')return;
    if(['/atlas/','/atlas/index.html','/atlas'].includes(m.path)){closeTool();return;}
    const path=m.path.startsWith('/atlas/')?m.path.slice(7):'';
    if(!Object.hasOwn(TOOLS,path))return;
    const y=typeof m.year==='string'&&/^\\d{4}$/.test(m.year)?Number(m.year):Number(year.value);
    launchTool(path,{year:y,node:m.node});
  });
  $('dockClose').addEventListener('click',closeTool);
  $('dockSync').addEventListener('click',()=>{if(openTool)launchTool(openTool.path);});
  function sync({boundaries,selected}){
    if(features!==boundaries){
      features=boundaries;picker.replaceChildren();
      const empty=doc.createElement('option');empty.value='';empty.textContent='Select territory…';picker.append(empty);
      const choices=(features||[]).map((f,i)=>({i,label:f.properties?.name||'Unnamed feature',code:f.properties?.iso3||''})).sort((a,b)=>a.label.localeCompare(b.label)||a.i-b.i);
      for(const item of choices){const o=doc.createElement('option');o.value=String(item.i);o.textContent=item.label+(item.code?' · '+item.code:'');picker.append(o);}
    }
    picker.disabled=!features?.length;
    const selectedIndex=features?.findIndex(f=>f.properties===selected)??-1;picker.value=selectedIndex<0?'':String(selectedIndex);
    const fallback=selected?.publisher_adm0_a3;
    const agentCode=selected?.iso3 || (fallback==='KOS'?'XKX':fallback);
    const agentYear=Math.min(2025,Math.max(1960,Number(year.value)||2025));
    const valid=/^[A-Z]{3}$/.test(agentCode);
    const scope=valid?JSON.stringify({action:'read',code:agentCode,year:agentYear,focus:'auto'}):'';
    if(agentScope!==scope){
      agentScope=scope;
      lastBrief='';
      if($('agentBrief'))$('agentBrief').textContent='';
    }
    for(const id of ['openAgent','agentTool']){
      const a=$(id);
      if(a)a.href='agents.html'+(valid?'?code='+agentCode+'&year='+agentYear:'');
    }
    showAgentBrief();
    const evidenceLink=$('openEvidence');
    if(evidenceLink){
      const code=agentCode, end=Number(year.value);
      const params=new URLSearchParams();
      if(/^[A-Z]{3}$/.test(code))params.set('entity',code);
      if(Number.isInteger(end)&&end>=1960&&end<=2025)params.set('end',String(end));
      evidenceLink.href='evidence.html?'+params;
    }
    const enabled=enabledLayers(),mode=modeForLayer(layer.value);
    for(const b of modeButtons){b.disabled=!modeLayer(b.dataset.worldMode,enabled);b.setAttribute('aria-pressed',String(b.dataset.worldMode===mode));}
    if(activeLayer!==layer.value){activeLayer=layer.value;showDossier(MODES[mode].dossier);}
    $('previousYear').disabled=$('worldYearPanel').hidden||Number(year.value)<=Number(year.min);
    $('nextYear').disabled=$('worldYearPanel').hidden||Number(year.value)>=Number(year.max);
    syncDock();
  }
  showDossier(activeDossier);
  return Object.freeze({sync,closeTool});
}
