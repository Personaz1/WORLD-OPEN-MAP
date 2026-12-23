const $ = id => document.getElementById(id);
const labels = {
  'NY.GDP.PCAP.PP.KD': ['ВВП на душу по ППС', 'Междунар. долл. 2021 г. на человека'],
  'NY.GDP.MKTP.KD': ['Реальный ВВП', 'Долл. США в ценах 2015 г.'],
  'NY.GDP.MKTP.CD': ['Номинальный ВВП', 'Текущие долл. США'],
  'SP.POP.TOTL': ['Численность населения', 'Человек'],
  'SP.DYN.LE00.IN': ['Ожидаемая продолжительность жизни', 'Лет при рождении'],
  'IT.NET.USER.ZS': ['Пользователи интернета', '% населения'],
  'EG.ELC.ACCS.ZS': ['Доступ к электричеству', '% населения'],
  'SP.URB.TOTL.IN.ZS': ['Городское население', '% населения'],
  'NE.EXP.GNFS.CD': ['Экспорт товаров и услуг', 'Текущие долл. США'],
  'NE.IMP.GNFS.CD': ['Импорт товаров и услуг', 'Текущие долл. США']
};
const fmt = new Intl.NumberFormat('ru', { maximumFractionDigits: 2 });
const compact = new Intl.NumberFormat('ru', { notation: 'compact', maximumFractionDigits: 1 });
const names = new Intl.DisplayNames('ru', { type: 'region', fallback: 'none' });
const colors = ['#006d71', '#c05021'];
let catalog, view, request, tableMode = false;
const regionName = code => names.of(catalog.regions[code]) || catalog.entities[code];
const format = value => value == null ? 'Нет данных' : Math.abs(value) >= 1e6 ? compact.format(value) : fmt.format(value);
const el = (tag, text) => Object.assign(document.createElement(tag), {textContent:text});
const valueAt = (code, year) => view.rows.get(code + year)?.payload.value;

function selectYear(year) {
  $('scrub').value = year;
  $('focusYear').textContent = year;
  $('stats').replaceChildren();
  view.entities.forEach((code, i) => {
    const stat = document.createElement('div');
    stat.className = 'stat ' + (i ? 'b' : 'a');
    const value = valueAt(code, year), base = valueAt(code, view.start);
    let change = 'Нет данных для сравнения';
    if (value != null && base != null) {
      const percent = view.unit.startsWith('%');
      if (percent || base !== 0) {
        const delta = percent ? value - base : (value - base) / Math.abs(base) * 100;
        change = (delta > 0 ? '+' : '') + fmt.format(delta) + (percent ? ' п. п.' : '%') + ' с ' + view.start + ' г.';
      } else change = 'Исходное значение равно нулю';
    }
    stat.append(el('span', regionName(code)), el('strong', format(value)), el('small', change));
    $('stats').append(stat);
  });
  const marker = $('marker');
  if (!marker) return;
  marker.replaceChildren();
  const x = view.x(year);
  draw('line', {x1:x, x2:x, y1:10, y2:view.bottom, stroke:'#91a4b5', 'stroke-dasharray':'4 4'}, marker);
  view.entities.forEach((code, i) => {
    const value = valueAt(code, year);
    if (value != null) draw('circle', {cx:x,cy:view.y(value),r:5,fill:colors[i],stroke:'white','stroke-width':2}, marker);
  });
}

function draw(tag, attrs, parent = $('chart')) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k,v] of Object.entries(attrs)) node.setAttribute(k, v);
  parent.append(node);
  return node;
}

function renderChart() {
  if (!view || tableMode || $('result').hidden) return;
  const chart = $('chart');
  chart.replaceChildren();
  const {start, end, entities, years, rows} = view;
  chart.setAttribute('aria-label', [labels[view.indicator][0], entities.map(regionName).join(', '), start, end].join(' · '));
  const width = chart.clientWidth, bottom = chart.clientHeight - 33;
  const left = 70, right = width - 22;
  const values = Array.from(rows.values(), r => r.payload.value);
  if (!values.length) {
    draw('text', {x:width/2,y:bottom/2,'text-anchor':'middle'}).textContent = 'За этот период данных нет';
    selectYear(+$('scrub').value);
    return;
  }
  const low = Math.min(...values), high = Math.max(...values);
  const step = (high - low || Math.abs(high) || 1) / 4;
  const power = 10 ** Math.floor(Math.log10(step));
  const tick = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find(n => n * power >= step) * power;
  const min = Math.floor(low/tick) * tick, max = Math.max(min+tick, Math.ceil(high/tick) * tick);
  const x = year => start === end ? (left+right)/2 : left + (year-start)/(end-start)*(right-left);
  const y = v => bottom - (v-min)/(max-min)*(bottom-16);
  Object.assign(view, {x,y,bottom,left,right});
  for (let i=0; i<=Math.round((max-min)/tick); i++) {
    const v = min + i*tick;
    draw('line', {x1:left,x2:right,y1:y(v),y2:y(v),stroke:'#dfe7ed'});
    draw('text', {x:left-10,y:y(v)+4,'text-anchor':'end'}).textContent = Math.abs(v)>=1e5 ? compact.format(v) : fmt.format(v);
  }
  const intervals = Math.max(1,Math.min(end-start, Math.floor((right-left)/75)));
  const ticks = new Set(Array.from({length:intervals+1}, (_,i)=>Math.round(start+i*(end-start)/intervals)));
  for (const year of ticks) draw('text',{x:x(year),y:bottom+24,'text-anchor':'middle'}).textContent=year;
  entities.forEach((code, i) => {
    let path = '', connected = false;
    for (const year of years) {
      const val = valueAt(code, year);
      if (val == null) { connected = false; continue; }
      path += (connected ? 'L' : 'M') + x(year) + ' ' + y(val);
      if (years.length <= 30 || (!connected && valueAt(code,year+1)==null))
        draw('circle', {cx:x(year),cy:y(val),r:2.6,fill:colors[i]});
      connected = true;
    }
    draw('path', {d:path,stroke:colors[i],fill:'none','stroke-width':2.8,'stroke-linejoin':'round'});
  });
  draw('g', {id:'marker'});
  selectYear(+$('scrub').value);
}

function renderTable() {
  const table = document.createElement('table');
  const head = table.createTHead().insertRow();
  for (const text of ['Год',...view.entities.map(regionName)]) head.append(el('th', text));
  const body = table.createTBody();
  for (const year of [...view.years].reverse()) {
    const row = body.insertRow();
    row.insertCell().textContent = year;
    for (const code of view.entities) {
      const v = valueAt(code, year);
      row.insertCell().textContent = v == null ? '—' : fmt.format(v);
    }
  }
  $('table').replaceChildren(table);
}

function display(data, raw, api) {
  const {indicator, entities, start, end, source} = data.metadata;
  if (data.omitted || !source) throw new Error('incomplete');
  const years = Array.from({length:end-start+1}, (_,i) => start+i);
  const rows = new Map(data.evidence.map(row => [row.payload.entity + row.payload.year, row]));
  view = {indicator, entities, start, end, years, rows, raw, unit:labels[indicator][1]};
  $('agent').href = 'agents.html?code=' + entities[0] + '&year=' + end;
  $('unit').textContent = view.unit;
  $('coverage').textContent = 'Наблюдений ' + rows.size + ' из ' + years.length*entities.length +
    (rows.size < years.length*entities.length ? '  ·  Пропуски не заполнены' : '');
  $('publisher').textContent = indicator + ' ↗';
  $('publisher').href = source.indicator_url;
  $('license').href = source.license_url;
  $('description').textContent = source.definition + ' ' + source.caveat;
  $('attribution').textContent = source.attribution;
  $('snapshot').textContent = 'Архив ' + source.filename + ' · ' + source.packaging_commit +
    '. Расчётная дата доступности ' + source.available_at.slice(0,10) + ' по дате сборки. Более ранние версии данных здесь не представлены.';
  $('digest').textContent = 'SHA-256 · ' + source.sha256;
  $('api').href = api;
  $('api').textContent = 'GET ' + api;
  $('status').hidden = true;
  $('result').hidden = $('details').hidden = false;
  $('csv').disabled = $('json').disabled = false;
  Object.assign($('scrub'), {min:start,max:end,value:end,disabled:start===end || !rows.size});
  selectYear(end);
  renderChart();
  renderTable();
}

async function update() {
  request?.abort();
  request = new AbortController();
  const {signal} = request;
  view = null;
  $('csv').disabled = $('json').disabled = true;
  $('result').hidden = $('details').hidden = true;
  $('status').hidden = false;
  $('status').textContent = 'Собираем наблюдения…';
  const first = $('first').value;
  if (first === $('second').value) $('second').value = '';
  for (const option of $('second').options) option.disabled = option.value === first;
  const params = new URLSearchParams({indicator:$('metric').value, entity:first});
  if ($('second').value) params.append('entity',$('second').value);
  params.set('start',$('start').value);
  params.set('end',$('end').value);
  const api = '/api/evidence?' + params;
  try {
    const response = await fetch(api,{signal});
    if (!response.ok) throw new Error('query');
    const raw = await response.text();
    if (signal.aborted) return;
    display(JSON.parse(raw), raw, api);
    history.replaceState(null,'','?'+params);
  } catch {
    if (!signal.aborted) $('status').textContent = 'Не удалось получить данные. Проверьте локальный сервер и повторите запрос.';
  }
}

function download(type) {
  const {indicator, entities, years, raw, rows} = view;
  const lines = ['entity,year,indicator,value,unit,evidence_id,archive_sha256'];
  if (type==='csv') for (const year of years) for (const code of entities) {
    const row = rows.get(code + year);
    lines.push([code,year,indicator,row?.payload.value,catalog.metrics[indicator].unit,row?.id,row?.raw_sha256].join(','));
  }
  const blob = new Blob([type==='csv' ? lines.join('\r\n') : raw], {type:type==='csv'?'text/csv':'application/json'});
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = [indicator,...entities,view.start,view.end].join('-')+'.'+type;
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),3000);
}

async function init() {
  const response = await fetch('/api/evidence/catalog');
  if (!response.ok) throw new Error('catalog');
  catalog = await response.json();
  const codes = Object.keys(catalog.entities).sort((a,b)=>regionName(a).localeCompare(regionName(b),'ru'));
  const params = new URLSearchParams(location.search);
  const [a,b] = params.getAll('entity');
  $('subtitle').textContent = 'Всемирный банк · ' + codes.length + ' стран и территорий · ' + catalog.first + '–' + catalog.last;
  for (const [code,[name]] of Object.entries(labels)) if (catalog.metrics[code]) $('metric').add(new Option(name,code));
  if (Object.hasOwn(labels,params.get('indicator'))) $('metric').value = params.get('indicator');
  $('second').add(new Option('Без сравнения',''));
  for (const code of codes) for (const id of ['first','second']) $(id).add(new Option(regionName(code)+' · '+code,code));
  $('first').value = codes.includes(a) ? a : 'ESP';
  $('second').value = !a ? 'PRT' : codes.includes(b) ? b : '';
  for (let y=catalog.last;y>=catalog.first;y--) for (const id of ['start','end']) $(id).add(new Option(y,y));
  const year = (id, fallback) => {
    const n = Number(params.get(id));
    return Number.isInteger(n) && n>=catalog.first && n<=catalog.last ? n : fallback;
  };
  const end = year('end',2024);
  $('end').value = end;
  $('start').value = Math.min(end,year('start',Math.max(catalog.first,end-24)));
  $('filters').hidden = false;
  $('filters').onchange = e => {
    if (+$('start').value > +$('end').value) $(e.target.id==='start'?'end':'start').value = e.target.value;
    update();
  };
  $('scrub').oninput = e => selectYear(+e.target.value);
  $('chart').onpointermove = $('chart').onpointerdown = e => {
    if (!view?.x) return;
    const px = e.clientX - $('chart').getBoundingClientRect().left;
    const t = Math.min(1,Math.max(0,(px-view.left)/(view.right-view.left)));
    selectYear(Math.round(view.start+t*(view.end-view.start)));
  };
  for (const id of ['tableMode','plotMode']) $(id).onclick = () => {
    tableMode = id==='tableMode';
    $('tableMode').setAttribute('aria-pressed',String(tableMode));
    $('plotMode').setAttribute('aria-pressed',String(!tableMode));
    $('plot').hidden = $('hint').hidden = tableMode;
    $('table').hidden = !tableMode;
    if (tableMode) selectYear(view.end);
    renderChart();
  };
  $('csv').onclick = () => download('csv');
  $('json').onclick = () => download('json');
  new ResizeObserver(renderChart).observe($('chart'));
  await update();
}
init().catch(()=>{
  $('status').textContent='Не удалось открыть архивы. Запустите Civilization OS.command в папке проекта.';
});
