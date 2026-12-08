import {DEVELOPMENT} from './development.mjs';
// Composition of independent presentation channels from the same world snapshot.
// Symbol height is a fixed visual transform; not local production or physical height.
export const WORLD_SYMBOLS=Object.freeze({
 population:{label:'Population',unit:'people',color:0x9bd6ff,scale:1e6,offset:-1},
 realGdp:{label:'Real GDP',unit:'constant 2015 USD',color:0xe9c17b,scale:1e9,offset:0},
 generation:{label:'Electricity generation',unit:'TWh/year',color:0x81edaf,scale:1,offset:1},
 finalEnergy:{label:'Final energy use',unit:'TWh/year',color:0xc9d2d3,scale:1,offset:-4,sector:'total'},
 industryEnergy:{label:'Industry final energy',unit:'TWh/year',color:0xf1a56d,scale:1,offset:-5,sector:'industry'},
 transportEnergy:{label:'Transport final energy',unit:'TWh/year',color:0x9bd6ff,scale:1,offset:-6,sector:'transport'},
 oilFinal:{label:'Oil final energy',unit:'TWh/year',color:0xc4916c,scale:1,offset:-8,carrier:'O4000XBIO'},
 gasFinal:{label:'Natural gas final energy',unit:'TWh/year',color:0xa9d6f5,scale:1,offset:-9,carrier:'G3000'},
 primaryEnergy:{label:'Primary energy production',unit:'TWh/year',color:0xe7a6bb,scale:1,offset:-10,balance:'PPRD'},
 extraction:{label:'Domestic material extraction',unit:'Mt/year',color:0xc9a478,scale:1,offset:9,material:['TOTAL','DE']},
 materialUse:{label:'Domestic material consumption',unit:'Mt/year',color:0x96d5a5,scale:1,offset:10,material:['TOTAL','DMC']},
 fossilMass:{label:'Fossil material imports',unit:'Mt/year',color:0xf1a56d,scale:1,offset:11,material:['MF4','IMP']},
 clinkerOutput:{label:'Actual clinker production',unit:'Mt/year',color:0xc9ad80,scale:1,offset:13,industry:['23511100','actual']},
 cementSold:{label:'Portland cement sold',unit:'Mt/year',color:0x9eb7c9,scale:1,offset:14,industry:['23511210','sold']},
 waterWithdrawal:{label:'Annual freshwater withdrawals',unit:'km³/year',color:0x61d1ff,scale:1,offset:18,freshwater:'withdrawals'},
 waterStress:{label:'Published SDG water stress',unit:'%',color:0xe9a46e,scale:10,offset:19,freshwater:'stress'},
 cerealProduction:{label:'Cereal production',unit:'t/year',color:0xe8c86d,scale:1e6,offset:20,food:'production'},
 cerealYield:{label:'Cereal yield',unit:'kg/ha',color:0x9bd784,scale:1000,offset:21,food:'yield'},
 agriculturalLand:{label:'Agricultural land',unit:'km²',color:0x68bb82,scale:10000,offset:22,food:'land'},
 foodCalories:{label:'Food energy availability',unit:'kcal/person/day',color:0xffcc88,scale:1000,offset:23,fbs:['2901','664']},
 foodProtein:{label:'Protein availability',unit:'g/person/day',color:0xe6aabf,scale:10,offset:24,fbs:['2901','674']},
 cerealFeed:{label:'Cereal feed use',unit:'1000 t/year',color:0xc2b67f,scale:1000,offset:25,fbs:['2905','5521']},
 ...Object.fromEntries(Object.entries(DEVELOPMENT).map(([k,s],i)=>[k,{label:s.label,unit:s.unit,color:s.color,scale:k==='ppp'?1000:10,offset:i+3,development:true}]))
});
export function symbolHeight(value,scale){
 if(typeof value!=='number'||!Number.isFinite(value)||value<0)return null;
 return value===0?.004:.012+.028*Math.min(6,Math.log10(1+value/scale));
}
export function composeWorldLayers(world,{selectedId=null,metrics=[],mineral=false,places=[],allSymbols=false,objectId=null,mineralReference=null,geologyCode=null}={}){
 const symbols=[],counts={};
 for(const [key,spec] of Object.entries(WORLD_SYMBOLS)){
  if(!metrics.includes(key))continue;
  const value=t=>spec.fbs?t.foodBalance?.[spec.fbs[0]]?.values[spec.fbs[1]]?.value:spec.food?t.food?.values[spec.food]?.value:spec.freshwater?t.freshwater?.values[spec.freshwater]?.value:spec.industry?t.industry?.products[spec.industry[0]]?.[spec.industry[1]]?.value:spec.material?t.materialFlow?.materials[spec.material[0]]?.flows[spec.material[1]]?.value:spec.carrier?t.carrierEnergy?.sectors.FC_E[spec.carrier]?.value:spec.balance?t.carrierEnergy?.flows[spec.balance]?.value:spec.sector?t.sectorEnergy?.rows[spec.sector]?.total:spec.development?t.development?.[key]?.value:t.metrics[key];
  const rows=[...world.territories.values()].filter(t=>t.anchor&&symbolHeight(value(t),spec.scale)!==null)
   .sort((a,b)=>Number(b.id===selectedId)-Number(a.id===selectedId)||value(b)-value(a)||a.id.localeCompare(b.id));
  const rendered=allSymbols?rows:rows.slice(0,32);
  counts[key]={eligible:rows.length,rendered:rendered.length};
  for(const t of rendered)symbols.push({id:t.id+':'+key,territory:t.id,key,anchor:t.anchor,value:value(t),unit:spec.unit,color:spec.color,offset:spec.offset,height:symbolHeight(value(t),spec.scale),year:world.year});
 }
 if(mineral){
  const records=t=>mineralReference?mineralReference.records.get(t.id):t.mineralRecords;
  const rows=[...world.territories.values()].filter(t=>t.anchor&&records(t)?.length).sort((a,b)=>Number(b.id===selectedId)-Number(a.id===selectedId)||records(b).length-records(a).length||a.id.localeCompare(b.id));
  const rendered=allSymbols?rows:rows.slice(0,32);counts.minerals={eligible:rows.length,rendered:rendered.length};
  for(const t of rendered)symbols.push({id:t.id+':minerals',territory:t.id,key:'minerals',anchor:t.anchor,color:0xda9ce8,offset:2,height:.018,value:records(t).length,unit:'source records',year:mineralReference?.year??world.year});
 }
 const objects=[...world.topology.objects.values()].filter(p=>places.includes(p.kind)&&
  (p.kind!=='deposit'||!geologyCode||p.attributes.codes.includes(geologyCode))).map(p=>p.kind==='deposit'&&(p.territory===selectedId||geologyCode)?{...p,tier:1}:p);
 // Retain full catalog; renderer chooses view-dependent visibility. No extra identity joins.
 return {symbols,counts,objects,objectId:objects.some(p=>p.id===objectId)?objectId:null};
}
