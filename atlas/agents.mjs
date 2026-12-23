const $ = id => document.getElementById(id);
const el = (tag, text) => Object.assign(document.createElement(tag), {textContent:text});
const regions = new Intl.DisplayNames('ru', {type:'region',fallback:'none'});
const number = new Intl.NumberFormat('ru', {maximumFractionDigits:3});
const params = new URLSearchParams(location.search);
const indicators = {
  'SP.POP.TOTL':['Население','чел.'], 'SP.URB.TOTL.IN.ZS':['Городское население','%'],
  'NY.GDP.MKTP.CD':['Номинальный ВВП','долл. США'], 'NY.GDP.MKTP.KD':['Реальный ВВП','долл. США 2015 г.'],
  'NE.EXP.GNFS.CD':['Экспорт','долл. США'], 'NE.IMP.GNFS.CD':['Импорт','долл. США'],
  'NY.GDP.PCAP.PP.KD':['ВВП на душу по ППС','межд. долл. 2021 г.'], 'IT.NET.USER.ZS':['Пользователи интернета','%'],
  'EG.ELC.ACCS.ZS':['Доступ к электричеству','%'], 'SP.DYN.LE00.IN':['Продолжительность жизни','лет']
};
let catalog, current;
function name(code) {
  const region = catalog.regions[code];
  return (region && regions.of(region)) || catalog.agents[code];
}
function localized(text,code) {
  return text.replace(catalog.agents[code]+'. ', name(code)+'. ');
}
function label(key) {
  return Array.from($('focus').options).find(o=>o.value===key)?.textContent;
}
function status(text='') {
  $('status').textContent = text;
  $('status').hidden = !text;
}
function link(text, href) {
  const a = el('a',text);
  a.href = href;
  a.rel = 'noopener noreferrer';
  a.target = '_blank';
  return a;
}
const automationURL='/api/agents/automation';
const serviceNames={ollama:'Ollama',openrouter:'OpenRouter',worldbank:'Всемирный банк',crossref:'Crossref'};
const timestamp=new Intl.DateTimeFormat('ru',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
let service, updating=false, requestId=0;

function source(title,url) {
  return /^https:\/\//i.test(url) ? link(title+' ↗',url) : el('span',title);
}
function reportCard(report,incoming) {
  const {code,topic,indicator,model,peer,kind,created}=report;
  const card=el('details','');
  const summary=el('summary','');
  const subject=label(topic)||topic||report.observations?.[0]?.title||indicators[indicator]?.[0]||indicator;
  const title=incoming ? name(code)+' · '+subject : subject;
  const kindLabel=kind==='review'?'Обзор':'Исследование';
  summary.append(el('b',title),el('small',timestamp.format(new Date(created))+' · '+kindLabel+' · ИИ · '+model));
  card.append(summary);
  const noEvidence=!report.observations?.length&&!report.papers?.length;
  const needsReview=Object.values(report).some(v=>typeof v==='string'&&/[\u4e00-\u9fff]/.test(v));
  if(noEvidence)card.append(el('p','Источники по территории не найдены. Это пробел данных.'));
  if(needsReview)card.append(el('p','Черновик требует языковой проверки. Подтверждённые ряды показаны ниже.'));
  if (!incoming && !noEvidence && !needsReview) {
    for (const [field,title] of Object.entries({analysis:'Вывод',government:'Предложение для правительства',sector:'Предложение для отрасли',risk:'Риск'})) {
      if (report[field]) card.append(el('b',title),el('p',report[field]));
    }
  }
  if (peer && !needsReview && (report.question||report.reply)) {
    const dialog=el('section','');
    const other=incoming?code:peer;
    dialog.append(el('b',name(code)+' → '+name(peer)));
    if (report.question) dialog.append(el('p',report.question));
    if (report.reply) dialog.append(el('b','Ответ · '+name(peer)),el('p',report.reply));
    dialog.append(link('Советник · '+name(other)+' ↗','agents.html?code='+encodeURIComponent(other)));
    card.append(dialog);
  }
  const sources=el('ul','');
  for (const item of [...(report.observations||[]),...(report.peer_observations||[])]) {
    const li=el('li','');
    const title=item.title||indicators[item.indicator||indicator]?.[0]||indicator;
    li.append(source(item.code+' · '+title+' · '+item.year+' · '+number.format(item.value)+' '+(item.unit||''),item.url));
    sources.append(li);
  }
  for (const paper of report.papers||[]) {
    const li=el('li','');
    li.append(source('Crossref · '+paper.title,paper.url));
    sources.append(li);
  }
  if (sources.childElementCount) {
    card.append(el('b','Источники и публикации для проверки'),sources);
    const credits=new Set((report.observations||[]).map(o=>o.attribution).filter(Boolean));
    for (const credit of credits) card.append(el('small',credit));
  }
  if(report.warnings?.length)card.append(el('small',report.warnings.join(' · ')));
  if(report.papers?.length)card.append(el('small','Поиск по библиографии. Полные тексты не анализировались.'));
  return card;
}

// Keep existing report nodes so polling never closes an expanded conversation.
function showReports(id,rows,empty) {
  const container=$(id);
  const old=new Map(Array.from(container.children,node=>[node.dataset.id,node]));
  if (!rows.length) {
    if (container.textContent!==empty) container.replaceChildren(el('small',empty));
    return;
  }
  const ids=new Set(rows.map(r=>String(r.id)));
  for (const [key,node] of old) if (!ids.has(key)) node.remove();
  rows.forEach((row,index)=>{
    const key=String(row.id);
    if (old.has(key)) return;
    const node=reportCard(row,id==='incoming');
    node.dataset.id=key;
    node.open=index===0;
    container.insertBefore(node,container.children[index]||null);
  });
}
function serviceControls() {
  $('toggle').disabled=$('enqueue').disabled=updating||!service;
  if (service) {
    $('toggle').textContent=service.enabled?'Пауза':'Продолжить';
    $('toggle').title=service.enabled?'Приостановить обход всех территорий':'Продолжить обход всех территорий';
  }
}
const outlines=new Map();
function caption(code) {
  const count=service?.mapped?.[code]||0;
  $('mapCaption').textContent=name(code)+' · '+code+' · наблюдений в архиве ИИ — '+count;
}
function updateMap(data,code) {
  for(const [id,path] of outlines) {
    path.classList.toggle('mapped',!!data.mapped?.[id]);
    path.classList.toggle('selected',id===code);
    path.classList.toggle('working',id===data.active && id!==code);
  }
  $('mapCaption').textContent=name(code)+' · '+code+' · наблюдений в архиве ИИ — '+(data.mapped?.[code]||0);
}
async function loadMap() {
  const rsp=await fetch('/data/ne110.countries.json');
  if(!rsp.ok)throw new Error('map');
  const geo=await rsp.json();
  for(const {properties:p,geometry:g} of geo.features) {
    let code=p.ISO_A3==='-99'?p.ADM0_A3:p.ISO_A3;
    if(code==='KOS')code='XKX';
    if(!catalog.agents[code])continue;
    const path=document.createElementNS('http://www.w3.org/2000/svg','path');
    const polys=g.type==='Polygon'?[g.coordinates]:g.coordinates;
    path.setAttribute('d',polys.flatMap(poly=>poly.map(ring=>'M'+ring.map(([x,y])=>x+','+(-y)).join('L')+'Z')).join(''));
    path.setAttribute('fill-rule','evenodd');
    path.setAttribute('aria-label',name(code));
    path.setAttribute('role','button');
    path.setAttribute('tabindex','0');
    path.onfocus=path.onpointerenter=()=>caption(code);
    path.onblur=path.onpointerleave=()=>caption($('country').value);
    path.onclick=()=>{
      if($('country').disabled)return;
      $('country').value=code;
      $('country').dispatchEvent(new Event('change'));
    };
    path.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();path.onclick();}};
    outlines.set(code,path);
    $('councilMap').append(path);
  }
  if(service)updateMap(service,$('country').value);
}
function renderService(data,code) {
  updateMap(data,code);
  const {enabled,active,provider,completed,total,next_at,interval_minutes,limits,usage,reports}=data;
  $('state').dataset.mode=active?'busy':enabled?'ready':'paused';
  $('state').textContent=active?'В работе · '+(name(active)||active):enabled?'Включён':'На паузе';
  const next=enabled&&next_at?'Следующий запуск '+timestamp.format(next_at*1000):'';
  $('schedule').textContent=[serviceNames[provider]||provider,'Интервал '+interval_minutes+' мин',next,
    active&&!enabled?'Пауза после текущей задачи':''].filter(Boolean).join('  ·  ');
  $('coverage').hidden=false;
  $('count').textContent='Исследовано территорий · '+completed+' из '+total;
  $('progress').max=total;
  $('progress').value=completed;
  $('serviceError').hidden=!data.last_error;
  $('serviceError').textContent=data.last_error?'Последняя попытка завершилась ошибкой. Проверьте доступность сервисов и лимиты запросов.':'';
  $('quota').hidden=!limits;
  const rows=[];
  for(const [key,title] of Object.entries(serviceNames)) {
    if (!limits?.[key]) continue;
    const row=el('tr','');
    row.append(el('td',title));
    for(const period of ['rpm','rpd']) row.append(el('td',(usage?.[key]?.[period]??'—')+' / '+limits[key][period]));
    rows.push(row);
  }
  $('usage').replaceChildren(...rows);
  showReports('reports',reports.filter(r=>r.code===code),'Пока нет отчётов. Добавьте территорию в очередь.');
  showReports('incoming',reports.filter(r=>r.peer===code),'Другие советники пока не обращались за консультацией.');
}
async function refreshService() {
  const ticket=++requestId;
  const code=$('country').value;
  try {
    const res=await fetch(automationURL+'?code='+encodeURIComponent(code),{cache:'no-store'});
    if (!res.ok) throw new Error();
    const data=await res.json();
    if (ticket!==requestId) return;
    renderService(data,code);
    service=data;
  } catch {
    if (ticket!==requestId) return;
    service=null;
    $('state').dataset.mode='paused';
    $('state').textContent='Нет связи';
    $('coverage').hidden=$('quota').hidden=$('serviceError').hidden=true;
    $('schedule').textContent='Не удалось обновить данные службы. Повторим через 15 секунд.';
  }
  serviceControls();
}
async function controlService(action) {
  if (updating||!service) return;
  const code=$('country').value;
  updating=true;
  requestId++;
  serviceControls();
  $('feedback').textContent='Отправляем запрос…';
  try {
    const res=await fetch(automationURL,{method:'POST',
      headers:{'Content-Type':'application/json','X-Civilization-Advisor':'1'},body:JSON.stringify({action,code})});
    if (!res.ok||!(await res.json()).ok) throw new Error();
    $('feedback').textContent=action==='enqueue'?name(code)+' · запрос отправлен в очередь':action==='pause'?'Запрошена пауза для всех территорий.':'Обход всех территорий возобновлён.';
  } catch {
    $('feedback').textContent='Не удалось выполнить команду. Проверьте состояние службы.';
  } finally {
    await refreshService();
    updating=false;
    serviceControls();
  }
}
function journal(entries) {
  const history=$('history');
  history.replaceChildren();
  if (!entries.length) history.append(el('small','Пока нет записей. Сохраните сводку или запросите консультацию.'));
  for (const entry of entries) {
    const card = el('article','');
    card.append(el('small',new Date(entry.created).toLocaleString('ru')+' · данные по '+entry.year+' г.'));
    if (entry.kind==='exchange') {
      const r=entry.reply;
      card.append(el('b',name(entry.sender)+' → '+name(entry.peer)),el('p',entry.question),
        el('p',localized(r.finding,entry.peer)),el('p',r.proposals[1].action),
        link('Досье · '+name(entry.peer)+' ↗','agents.html?code='+entry.peer+'&focus='+r.focus+'&year='+(entry.reference_year||entry.year)));
    } else if (entry.kind==='material') {
      card.append(el('b','Источник на проверке'),link(entry.title+' ↗',entry.url));
    } else if (entry.kind==='draft') {
      card.append(el('b','Черновик ИИ · требует проверки'),el('p',entry.question));
      for (const [k,v] of Object.entries({analysis:'Анализ', government:'Руководству', sector:'Отрасли', material:'Для карты'}))
        card.append(el('b',v),el('p',entry.memo[k]));
    } else {
      const r=entry.report;
      card.append(el('b',label(r.focus)),el('p',localized(r.finding,current.code)));
      for (const row of entry.materials||[]) card.append(link(row.indicator+' · '+row.year+' ↗ ',row.url));
      for (const p of r.proposals) card.append(el('p',p.audience+' · '+p.action));
    }
    history.append(card);
  }
}
function display(data) {
  current=data;
  const {code,year,report,facts}=data;
  $('workspace').hidden=false;
  $('identity').textContent=data.agent_id+' / '+year;
  $('countryName').textContent=name(code);
  $('prompt').textContent=data.prompt;
  $('topic').textContent=label(report.focus);
  $('finding').textContent=localized(report.finding,code);
  $('basis').textContent='Локальная сводка по данным Всемирного банка · '+Object.keys(facts).length+' из 10 рядов';
  $('proposals').replaceChildren();
  for (const p of report.proposals) {
    const item=el('section','');
    item.append(el('b',p.audience),el('div',p.action),el('small','Проверка — '+p.metric),el('small','Риск — '+p.risk));
    $('proposals').append(item);
  }
  $('research').replaceChildren(...report.research.map(s=>el('li',s)));
  const base='evidence.html?entity='+code+'&end='+year;
  const primary=Object.keys(facts).find(k=>report.citations.includes(facts[k].id));
  for (const id of ['compare','analytics']) {
    $(id).href=primary ? base+'&indicator='+primary : base;
    $(id).hidden=!Object.keys(facts).length;
  }
  $('observations').replaceChildren();
  for (const [k,[title,unit]] of Object.entries(indicators)) {
    const row=facts[k], item=el('div','');
    if (row) {
      const a=el('a', title+' ↗');
      a.href=base+'&indicator='+k;
      const value=el('span',number.format(row.value)+' '+unit);
      value.append(el('small',row.year+' · '+k));
      item.append(a,value);
    } else item.append(el('div',title),el('small','Нет наблюдения'));
    $('observations').append(item);
  }
  journal(data.history);
  for (const o of $('peer').options) o.disabled=o.value===data.code;
  if ($('peer').value===code) $('peer').value=code==='PRT'?'ESP':'PRT';
  history.replaceState(null,'','?'+new URLSearchParams({code,year,focus:$('focus').value}));
}
async function run(action) {
  const data={action,code:$('country').value,year:+$('year').value,focus:$('focus').value};
  if (action==='think') data.question=$('question').value;
  if (action==='consult') data.peer=$('peer').value;
  if (action==='material') Object.assign(data,{title:$('title').value,url:$('url').value});
  if (action==='read') {
    $('workspace').hidden=true;
    if (current?.code!==data.code) {
      $('title').value=$('url').value='';
      $('question').value=$('question').defaultValue;
    }
  }
  const controls=document.querySelectorAll('#archive button,#workspace button,select,input,textarea');
  for(const field of controls)field.disabled=true;
  status(action==='think'?'Локальная модель готовит записку…':'');
  try {
    const response=await fetch('/api/agents',{method:'POST',
      headers:{'Content-Type':'application/json','X-Civilization-Advisor':'1'},body:JSON.stringify(data)});
    if (!response.ok) throw new Error(String(response.status));
    display(await response.json());
    status();
    if (action==='material') $('title').value=$('url').value='';
    if (action!=='read') $('journal').scrollIntoView({block:'start',behavior:'smooth'});
  } catch (e) {
    status(action==='think'?'Модель не смогла подготовить записку. Проверьте запуск Ollama и доступную память. Сводки и консультации доступны.':
      action==='material'?'Проверьте название и ссылку HTTPS.':'Советник недоступен. Проверьте локальный сервер.');
    $('status').scrollIntoView({block:'nearest'});
  } finally {
    for(const field of controls)field.disabled=false;
    $('think').disabled=!catalog.model;
    $('note').disabled=$('export').disabled=$('workspace').hidden;
  }
}
async function init() {
  const response=await fetch('/api/agents');
  if(!response.ok) throw new Error();
  catalog=await response.json();
  const codes=Object.keys(catalog.agents).sort((a,b)=>name(a).localeCompare(name(b),'ru'));
  $('roster').textContent=codes.length+' советников';
  for(const code of codes)for(const id of ['country','peer']) $(id).add(new Option(name(code)+' · '+code,code));
  for(let y=catalog.last;y>=catalog.first;y--) $('year').add(new Option(y,y));
  $('country').value=codes.includes(params.get('code'))?params.get('code'):'ESP';
  $('peer').value='PRT';
  if(label(params.get('focus'))) $('focus').value=params.get('focus');
  if(Array.from($('year').options).some(o=>o.value===params.get('year'))) $('year').value=params.get('year');
  $('model').textContent=catalog.model ? 'Локальная модель · '+catalog.model+' · запуск по запросу' :
    'Для генерации записок запустите Civilization OS.command с установленной моделью Ollama. Сводки и консультации работают автономно.';
  for(const id of ['focus','year']) $(id).onchange=()=>run('read');
  $('country').onchange=()=>{
    $('reports').replaceChildren();
    $('incoming').replaceChildren();
    $('feedback').textContent='';
    refreshService();
    run('read');
  };
  $('toggle').onclick=()=>controlService(service?.enabled?'pause':'resume');
  $('enqueue').onclick=()=>controlService('enqueue');
  refreshService();
  loadMap().catch(()=>{$('councilMap').parentElement.hidden=true;});
  setInterval(()=>{if (!updating&&!document.hidden) refreshService();},15000);
  for(const id of ['think','consult','material','cycle']) $(id).onclick=()=>run(id);
  $('note').onclick=()=>{
    const {report,code,facts,year}=current;
    const lines=['# '+name(code)+' · '+label(report.focus),'','Аналитическая записка для обсуждения. Данные по '+year+' год.',
      '',localized(report.finding,code),'','## Варианты действий',''];
    for(const p of report.proposals)lines.push('### '+p.audience,'',p.action,'','Показатель для проверки — '+p.metric+'.','Риск — '+p.risk+'.','');
    lines.push('## Что нужно выяснить','',...report.research.map(s=>'- '+s),'','## Основания','');
    for (const [k,v] of Object.entries(facts))if(report.citations.includes(v.id))
      lines.push('- ['+k+']('+v.url+') · '+v.year+' · '+v.value+' '+v.unit+' · '+v.id);
    lines.push('','Локальная сводка по архиву World Development Indicators. Сравнение лет не доказывает причинную связь.');
    const a=el('a','');
    a.href=URL.createObjectURL(new Blob([lines.join('\n')],{type:'text/markdown;charset=utf-8'}));
    a.download=current.agent_id+'-'+report.focus+'-'+year+'.md';
    a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),3000);
  };
  $('export').onclick=()=>{
    const a=el('a','');
    a.href=URL.createObjectURL(new Blob([JSON.stringify({...current,research:service?.reports||[]},null,2)],{type:'application/json'}));
    a.download=current.agent_id+'-'+current.year+'.json';
    a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),3000);
  };
  await run('read');
}
init().catch(()=>status('Откройте Civilization OS.command из папки проекта, чтобы запустить советников.'));
