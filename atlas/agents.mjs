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
  const controls=document.querySelectorAll('button,select,input,textarea');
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
  for(const id of ['country','focus','year']) $(id).onchange=()=>run('read');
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
    a.href=URL.createObjectURL(new Blob([JSON.stringify(current,null,2)],{type:'application/json'}));
    a.download=current.agent_id+'-'+current.year+'.json';
    a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),3000);
  };
  await run('read');
}
init().catch(()=>status('Откройте Civilization OS.command из папки проекта, чтобы запустить советников.'));
