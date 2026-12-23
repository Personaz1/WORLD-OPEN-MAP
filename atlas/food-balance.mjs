// FAOSTAT annual supply and utilization accounts, separate from WDI harvest observations.
const PIN={bytes:7877952,sha256:'af21c371af78d8be94900dada8082ea0cfca5f2149ee01940148317f9f0bbc5c'};
export const ITEMS=Object.freeze('2901 2905 2511 2514 2807 2513 2943 2948 2949 2960 2914 2918 2919'.split(' '));
export const ELEMENTS=Object.freeze('5511 5611 5911 5072 5301 5521 5527 5123 5131 5154 5170 5171 5142 645 664 674 684 501 502'.split(' '));
const check=(v,m)=>{if(!v)throw Error(m);};
const finite=v=>typeof v==='number'&&Number.isFinite(v);
const FLAGS={E:486623,L:356,I:99344,A:236};
const mass=ELEMENTS.slice(0,13);
export const FBS_MEANING=Object.freeze({
 story:'Food balance sheets connect reported domestic production, trade and stock changes to domestic supply and its uses: feed, seed, processing, losses, non-food uses and food available for human consumption.',
 limits:'FAOSTAT quantities may be estimated or imputed. Products and aggregate groups overlap; never sum parents with children. Food availability is not actual intake. Stock variation is not stock level. No bilateral supplier routing, prices, household distribution or crop-specific water response inferred.',
 source:'https://www.fao.org/faostat/en/#data/FBS',release:'2026-11-23'
});
export function decodeFoodBalance(d){
 check(d?.schema==='civilization_os_food_balance_v1'&&d.source==='https://bulks-faostat.fao.org/production/FoodBalanceSheets_E_All_Data_(Normalized).zip'&&d.source_sha256==='0543004bacfcb0edef6637febb836a082828bf5016f86e3da735ff2734d2751a'&&d.release===FBS_MEANING.release&&d.first===2010&&d.last===2024&&d.areas?.length===219&&d.rows?.length===41594,'Invalid FBS archive');
 check(JSON.stringify(d.items.map(x=>x[0]))===JSON.stringify(ITEMS)&&JSON.stringify(d.elements.map(x=>x[0]))===JSON.stringify(ELEMENTS),'FBS dimensions');
 const items=new Map(d.items),elements=new Map(),areas=new Map(),anchors=new Map(),index=new Map(),counts={E:0,L:0,I:0,A:0};
 for(const [e,label,unit] of d.elements){check(typeof label==='string'&&unit===(mass.includes(e)?'1000 t':e==='645'?'kg/cap':e==='664'?'kcal/cap/d':['674','684'].includes(e)?'g/cap/d':'%'),'Invalid FBS unit');elements.set(e,{label,unit});}
 for(const [id,m49,name,anchor] of d.areas){
  check(/^\d+$/.test(id)&&/^\d{3}$/.test(m49)&&typeof name==='string'&&!areas.has(id),'Invalid FBS area');
  if(anchor){check(Number(id)<5000&&anchor.length===3&&/^ne:\d+$/.test(anchor[0])&&/^[A-Z]{3}$/.test(anchor[1])&&/^[A-Z]{2}$/.test(anchor[2])&&!['FRA','NOR','XKX','CHN'].includes(anchor[1])&&!anchors.has(anchor[0]),'Invalid FBS association');anchors.set(anchor[0],{id,iso3:anchor[1],iso2:anchor[2]});}
  areas.set(id,{id,m49,name,anchor});
 }
 check(anchors.size===156,'FBS anchor count');
 for(const [id,year,item,cells] of d.rows){
  const key=id+':'+year+':'+item;check(areas.has(id)&&Number.isInteger(year)&&year>=2010&&year<=2024&&items.has(item)&&!index.has(key)&&cells.length===ELEMENTS.length,'Invalid FBS row');
  cells.forEach(x=>{if(x===null)return;check(Array.isArray(x)&&x.length===2&&(x[0]===null||finite(x[0]))&&Object.hasOwn(FLAGS,x[1])&&(x[1]!=='L'||x[0]===null),'Invalid FBS cell');counts[x[1]]++;});
  index.set(key,cells);
 }
 check(Object.keys(FLAGS).every(k=>counts[k]===FLAGS[k]&&d.counts[k]===FLAGS[k]),'FBS count mismatch');
 return {items,elements,areas,anchors,index,counts,flags:d.flags,release:d.release,first:d.first,last:d.last};
}
export async function loadFoodBalance(fetcher=fetch){
 const r=await fetcher(new URL('./samples/food-balance.json',import.meta.url),{redirect:'error'});check(r.ok&&r.body,'FBS archive unavailable');
 const bytes=new Uint8Array(PIN.bytes),reader=r.body.getReader();let offset=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;check(offset+value.length<=bytes.length,'FBS archive exceeds pin');bytes.set(value,offset);offset+=value.length;}}finally{await reader.cancel();reader.releaseLock();}
 check(offset===PIN.bytes,'FBS archive size mismatch');
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');check(hash===PIN.sha256,'FBS checksum mismatch');
 return decodeFoodBalance(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes)));
}
export function foodBalance(c,id,year,item){
 if(!c||!c.areas.has(id)||!ITEMS.includes(item)||!Number.isInteger(year)||year<c.first||year>c.last)return null;
 const cells=c.index.get(id+':'+year+':'+item);if(!cells)return null;
 const values=Object.fromEntries(ELEMENTS.map((e,i)=>{const x=cells[i];return [e,{...c.elements.get(e),value:x?.[0]??null,flag:x?.[1]??null,status:x?c.flags[x[1]]:'no source row'}];}));
 const v=e=>values[e].value;
 const supplyKeys=['5511','5611','5911','5072','5301'];
 const supplyResidual=supplyKeys.every(e=>finite(v(e)))?v('5511')+v('5611')-v('5911')-v('5072')-v('5301'):null;
 const useKeys=['5521','5527','5123','5131','5154','5170','5171','5142'];
 const knownUses=useKeys.filter(e=>finite(v(e))),unknownUses=useKeys.filter(e=>!finite(v(e)));
 const useRemainder=finite(v('5301'))&&knownUses.length?v('5301')-knownUses.reduce((s,e)=>s+v(e),0):null;
 return {id,year,item,label:c.items.get(item),values,supplyResidual,useRemainder,unknownUses,hasData:cells.some(x=>finite(x?.[0]))};
}
export function attachFoodBalance(world,c){
 for(const t of world.territories.values()){
  const a=c?.anchors.get(t.id);
  t.foodBalance=a&&world.topology.byCode.get(t.code)===t.id&&a.iso3===t.code&&a.iso2===t.feature.properties.iso2?Object.fromEntries(ITEMS.map(i=>[i,foodBalance(c,a.id,world.year,i)])):null;
 }
 return world;
}
export function additionalFoodSupply(account,incrementMt,foodShare){
 check(account&&finite(incrementMt)&&incrementMt>=0&&incrementMt<=10&&finite(foodShare)&&foodShare>=0&&foodShare<=100,'Invalid FBS assumption');
 if(!['2905','2511','2514','2807','2513'].includes(account.item)||Number(account.id)>=5000)return null;
 const v=e=>account.values[e].value;
 // Source rounding at 1,000 t; allow up to 3 kt over five accounting terms.
 if(account.supplyResidual===null||Math.abs(account.supplyResidual)>3||!['5511','5611','5911','5301','5142','5521'].every(e=>finite(v(e))&&v(e)>=0))return null;
 const delta=incrementMt*1000,food=delta*foodShare/100,feed=delta-food;
 return {kind:'hypothetical_food_allocation',year:account.year,item:account.item,incrementMt,foodShare,modeledProduction:(v('5511')+delta)/1000,modeledSupply:(v('5301')+delta)/1000,additionalFood:food/1000,additionalFeed:feed/1000,modeledFood:(v('5142')+food)/1000,modeledFeed:(v('5521')+feed)/1000,scope:'Assumed extra domestic production, fixed imports, exports and stock change. Allocate only the increment to food/feed using user assumption. Other uses and source residuals unchanged. No nutrition intake, livestock output or price forecast.'};
}
