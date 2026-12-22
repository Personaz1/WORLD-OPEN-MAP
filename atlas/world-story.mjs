// Narrative projection of the existing world; no new observations or inferred physical routes.
import {shockImports,edgeValue} from './connected-world.mjs';
const number=v=>typeof v==='number'&&Number.isFinite(v);
const fmt=new Intl.NumberFormat('en',{notation:'compact',maximumFractionDigits:2});
const n=(v,u='')=>number(v)?fmt.format(v)+(u?' '+u:''):'Unavailable';
export function tradeCascade(world,target,fraction,feedback=0,rounds=2){
 if(!number(feedback)||feedback<0||feedback>0.5||!Number.isInteger(rounds)||rounds<0||rounds>3)throw Error('Invalid feedback assumption');
 const direct=shockImports(world,target,fraction),affected=new Map([...direct.affected].filter(([,v])=>v.delta<0).map(([id,v])=>[id,{...v,round:0}]));
 const totalBySupplier=new Map(),initial=new Map();
 for(const [id,delta] of direct.suppliers)if(delta<0){initial.set(id,-delta);totalBySupplier.set(id,-delta);}
 let prior=initial,stages=[{round:0,loss:-direct.delta,suppliers:initial.size}],byTarget=new Map();
 for(const e of world.edges)if(e.kind==='merchandise'&&e.measures.value>0){if(!byTarget.has(e.target))byTarget.set(e.target,[]);byTarget.get(e.target).push(e);}
 for(let round=1;round<=rounds&&feedback>0&&prior.size;round++){
  const next=new Map();let total=0;
  for(const [buyer,loss] of prior){
   if(buyer===target)continue; // origin retains its explicit intervention.
   const incoming=(byTarget.get(buyer)??[]).map(e=>[e,e.measures.value+(affected.get(e.id)?.delta??0)]).filter(([,v])=>v>0);
   const capacity=incoming.reduce((s,[,v])=>s+v,0),cut=Math.min(capacity,loss*feedback);
   if(!(cut>0))continue;
   for(const [e,remaining] of incoming){
    const reduction=Math.min(remaining,cut*remaining/capacity),old=affected.get(e.id);
    if(!(reduction>0))continue;
    const modeled=Math.max(0,remaining-reduction),delta=modeled-e.measures.value;
    affected.set(e.id,{baseline:e.measures.value,modeled,delta,unit:e.unit,round:old?.round??round});
    next.set(e.source,(next.get(e.source)??0)+reduction);totalBySupplier.set(e.source,(totalBySupplier.get(e.source)??0)+reduction);total+=reduction;
   }
  }
  stages.push({round,loss:total,suppliers:next.size});prior=next;
 }
 const total=[...affected.values()].reduce((s,e)=>s-e.delta,0);
 return {target,year:world.year,feedback,affected,stages,total,indirect:Math.max(0,total+direct.delta),suppliers:totalBySupplier,direct,
 scope:'Illustrative feedback: suppliers reduce mapped import demand by the chosen fraction of incremental lost export receipts, proportionally across remaining imports. Two rounds, not time steps. No GDP, prices, substitution, real production loss or forecast.'};
}
export function territoryBrief(world,t,mode){
 if(!t)return null;
 const m=t.metrics,energy=t.energyAccount,food=t.foodBalance?.['2905']?.values,mat=t.materialFlow?.materials?.TOTAL?.flows;
 const city=t.placeIds?.map(k=>world.topology.objects.get(k)).filter(p=>p?.kind==='city').length??0;
 const incoming=(world.incident.get(t.id)??[]).filter(e=>e.kind==='merchandise'&&e.target===t.id&&edgeValue(e)>0).sort((a,b)=>edgeValue(b)-edgeValue(a)||a.id.localeCompare(b.id));
 const links=incoming.slice(0,3).map(e=>({id:e.source,name:world.territories.get(e.source)?.name??e.source,value:edgeValue(e)}));
 const supply=incoming.length?incoming.reduce((s,e)=>s+edgeValue(e),0):null;
 const cards={
  explore:{title:'A society in context',subtitle:'People, production and supply networks coexist in one territory.',nodes:[['People',n(m.population,'people'),'economy'],['Economy',n(m.realGdp,'2015 USD'),'economy'],['Electricity',n(m.generation,'TWh'),'energy'],['Merchandise imports',n(supply,'USD FOB'),'trade']],relation:'Population and production need energy and materials. These are national reference accounts, not allocated to the '+city+' mapped settlements.'},
  economy:{title:'Production and exchange',subtitle:'Economic activity in its physical and social context.',nodes:[['People',n(m.population,'people'),'explore'],['Real output',n(m.realGdp,'2015 USD'),'economy'],['Energy generated',n(m.generation,'TWh'),'energy'],['Goods/services exports',n(m.exports,'current USD'),'trade']],relation:'Output, electricity and trade are distinct measured quantities. No GDP response is assumed.'},
  energy:{title:'Powering the economy',subtitle:'The annual electricity balance connects supply and demand.',nodes:[['Generation',n(energy?.generation,'TWh'),'energy'],['Net imports (signed)',n(energy?.netImports,'TWh'),'trade'],['Reported demand',n(energy?.demand,'TWh'),'energy'],['Low-carbon share',n(energy?.lowCarbonShare,'%'),'energy']],relation:'Generation + net imports − demand = '+n(energy?.balance,'TWh')+'. Annual accounting, not grid adequacy.'},
  trade:{title:'An economy connected to the world',subtitle:'Mapped BACI merchandise flows connect importers and exporters.',nodes:[['Incoming mapped trade',n(supply,'USD FOB'),'trade'],['Direct suppliers',incoming.length?String(incoming.length):'Unavailable','trade'],['Largest supplier',links[0]?.name??'Unavailable','trade'],['Leading bilateral flow',n(links[0]?.value,'USD FOB'),'trade']],relation:'Changing import demand changes modeled supplier export receipts. Try the import shock; feedback is optional.'},
  resources:{title:'From materials to production',subtitle:'Physical extraction, material imports and domestic use.',nodes:[['Extraction',n(mat?.DE?.value,'Mt'),'resources'],['Physical imports',n(mat?.IMP?.value,'Mt'),'trade'],['Domestic material use',n(mat?.DMC?.value,'Mt'),'resources'],['Clinker output',n(t.industry?.products?.['23511100']?.actual?.value,'Mt'),'resources']],relation:'Domestic material consumption is extraction + imports − exports; industrial output is a separate observation.'},
  food:{title:'From harvest to food and feed',subtitle:'Cereal balance, production and human needs.',nodes:[['Cereal domestic supply',n(number(food?.['5301']?.value)?food['5301'].value/1000:null,'Mt'),'food'],['Feed use',n(number(food?.['5521']?.value)?food['5521'].value/1000:null,'Mt'),'food'],['Food availability',n(number(food?.['5142']?.value)?food['5142'].value/1000:null,'Mt'),'food'],['Food energy availability',n(t.foodBalance?.['2901']?.values?.['664']?.value,'kcal/person/day'),'food']],relation:'FAOSTAT supply includes imports and stock changes. Feed and food are separate uses, not measured intake.'}
 };
 return {...(cards[mode]??cards.explore),links,year:world.year,territory:t.name};
}
export function flowAppearance(e){
 const changed=e.modeled?.delta<0;
 return changed?{color:(e.modeled.round??0)>0?0xc0a1ff:0xff9a73,opacity:.88,width:(e.modeled.round??0)>0?1.8:2.6}:{
  color:e.kind==='merchandise'?0x62ddd3:0xffc875,opacity:.48,width:1.5};
}
export function renderWorldBrief(root,brief,cascade,actions){
 const doc=root.ownerDocument,node=(tag,text='',cls='')=>{const el=doc.createElement(tag);el.textContent=text;if(cls)el.className=cls;return el;};
 root.replaceChildren();if(!brief)return;
 root.append(node('span',brief.year+' · SYSTEM BRIEF','brief-eyebrow'),node('h3',brief.title),node('p',brief.subtitle,'brief-subtitle'));
 const cards=node('div','','brief-nodes');
 for(const [label,value,mode] of brief.nodes){
  const b=node('button','','brief-node');b.type='button';b.dataset.system=mode;b.append(node('small',label),node('strong',value));
  const points=brief.trends?.[label];
  if(points?.filter(p=>number(p.value)).length>=2){
   const svg=doc.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 120 25');svg.setAttribute('class','brief-trend');svg.setAttribute('aria-hidden','true');
   const values=points.filter(p=>number(p.value)).map(p=>p.value),lo=Math.min(...values),hi=Math.max(...values);
   let path='',started=false;
   for(const [i,p] of points.entries()){
    if(!number(p.value)){started=false;continue;}
    const x=2+116*i/Math.max(1,points.length-1),y=hi===lo?12.5:22-19*(p.value-lo)/(hi-lo);
    path+=(started?'L':'M')+x.toFixed(2)+' '+y.toFixed(2);started=true;
   }
   const line=doc.createElementNS(svg.namespaceURI,'path');line.setAttribute('d',path);line.setAttribute('fill','none');line.setAttribute('stroke','currentColor');line.setAttribute('stroke-width','1.6');line.setAttribute('stroke-linecap','round');svg.append(line);b.append(svg);b.title=points[0].year+'–'+points.at(-1).year+' · annual observations · local vertical scale';
  }
  b.onclick=()=>actions.mode(mode);cards.append(b);
 }
 root.append(cards,node('p',brief.relation,'brief-relation'));
 if(brief.links.length){
  const links=node('div','','brief-partners');links.append(node('small','LEADING MAPPED SUPPLIERS · USD FOB'));
  for(const peer of brief.links){const b=node('button');b.type='button';b.append(node('span',peer.name),node('strong',n(peer.value,'USD')));b.onclick=()=>actions.peer(peer.id);links.append(b);}
  root.append(links);
 }
 if(cascade?.direct.fraction>0){
  const box=node('div','','brief-impact');box.append(node('span','HYPOTHETICAL · '+(actions.targetName??brief.territory)+' · '+Math.round(cascade.direct.fraction*100)+'% IMPORT REDUCTION','brief-eyebrow'),node('h3',n(-cascade.direct.delta,'USD')+' direct exposure'));
  const max=Math.max(1,...cascade.stages.map(x=>x.loss));
  for(const step of cascade.stages){const el=node('div','','brief-stage');el.append(node('small',step.round===0?'Initial shock':'Feedback '+step.round),node('strong',n(step.loss,'USD')));const track=node('div','','brief-track'),bar=node('i');bar.style.width=100*step.loss/max+'%';track.append(bar);el.append(track);box.append(el);}
  if(cascade.feedback>0)box.append(node('p','Additional gross trade reduction: '+n(cascade.indirect,'USD')+'. '+cascade.scope));
  else box.append(node('p','Direct mapped supplier receipts affected; not GDP loss.'));
  root.insertBefore(box,cards);
 }
}
