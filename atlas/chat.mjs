const $=id=>document.getElementById(id);
let names={},last='',busy=false;
const region=new Intl.DisplayNames('ru',{type:'region',fallback:'none'});
function label(code){return code==='owner'?'Вы':names[code]||code;}
async function refresh(){
  try{
    const r=await fetch('/api/council-chat',{cache:'no-store'});
    if(!r.ok)throw Error();
    const data=await r.json(), signature=JSON.stringify(data.messages);
    if(signature!==last){
      const box=$('messages'), near=box.scrollHeight-box.scrollTop-box.clientHeight<80;
      box.replaceChildren();
      for(const m of data.messages){
        const node=document.createElement('div'), title=document.createElement('b'), body=document.createElement('span');
        node.className='msg'+(m.speaker==='owner'?' owner':'');
        title.textContent=label(m.speaker);
        body.textContent=m.body;
        node.append(title,body);box.append(node);
      }
      if(!data.messages.length)box.textContent='Начните разговор с советниками.';
      if(near||!last)box.scrollTop=box.scrollHeight;
      last=signature;
    }
    const waiting=(data.tasks.pending||0)+(data.tasks.working||0);
    $('status').textContent=waiting?'Ожидают ответа · '+waiting+' · ответы поступают по очереди':
      data.tasks.failed?'Часть ответов не получена. Можно повторить запрос.':'Локальный чат подключён';
    $('submit').disabled=busy;
  }catch{$('status').textContent='Локальная служба недоступна.';}
}
$('send').onsubmit=async e=>{
  e.preventDefault();if(busy)return;
  const text=$('text').value.trim();if(!text)return;
  busy=true;$('submit').disabled=true;
  try{
    const r=await fetch('/api/council-chat',{method:'POST',
      headers:{'Content-Type':'application/json','X-Civilization-Advisor':'1'},
      body:JSON.stringify({text,target:$('target').value})});
    if(!r.ok)throw Error();
    $('text').value='';await refresh();
  }catch{$('status').textContent='Не удалось отправить сообщение.';}
  finally{busy=false;$('submit').disabled=false;}
};
async function init(){
  const r=await fetch('/api/agents');if(!r.ok)throw Error();
  const data=await r.json(), catalog=await fetch('/api/evidence/catalog');
  const regions=catalog.ok?(await catalog.json()).regions:{};
  for(const [code,name] of Object.entries(data.agents))names[code]=(regions[code]&&region.of(regions[code]))||name;
  $('target').options[0].textContent='Всем '+Object.keys(names).length+' советникам';
  for(const code of Object.keys(names).sort((a,b)=>names[a].localeCompare(names[b],'ru')))
    $('target').add(new Option(names[code]+' · '+code,code));
  const preset = new URLSearchParams(location.search).get('target');
  if (preset && $('target').querySelector(`option[value="${preset}"]`)) $('target').value = preset;
  await refresh();
  setInterval(()=>{if(!document.hidden)refresh();},5000);
}
init().catch(()=>{$('status').textContent='Не удалось подключиться к совету.';});
