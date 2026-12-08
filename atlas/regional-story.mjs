// Regional narrative inside the existing Earth, not a second map or a measured flow model.
// Rounded public-place reference anchors; no engineering alignment, route geometry or individual movement.
const BUS='https://turismo.torrevieja.es/es/planifica/como-desplazarse',AENA='https://www.aena.es/es/alicante-elche-miguel-hernandez/como-llegar/autobus.html',SALT='https://turismo.torrevieja.es/es/que-hacer/las-salinas',PARK='https://turismo.torrevieja.es/es/poi/parque-natural-de-las-lagunas-de-la-mata-torrevieja',AIR='https://www.aena.es/es/aerolineas/aeropuertos-y-destinos/nuestros-aeropuertos/alicante-elche-miguel-hernandez.html';
export const REGION=Object.freeze({
 id:'costa-blanca',title:'Costa Blanca',center:[-.61,38.17],radius:28000,
 nodes:{
  alicante:{name:'Alicante',xy:[-.48,38.35],kind:'city',role:'Regional urban and transport hub',source:AENA},
  airport:{name:'Alicante–Elche airport',xy:[-.56,38.28],kind:'gateway',role:'International passenger gateway in Elche municipality',source:AIR},
  elche:{name:'Elche',xy:[-.70,38.27],kind:'city',role:'City connected to the airport by bus',source:AENA},
  guardamar:{name:'Guardamar',xy:[-.65,38.09],kind:'city',role:'Coastal municipality connected to the airport',source:AENA},
  torrevieja:{name:'Torrevieja',xy:[-.68,37.98],kind:'city',role:'Coastal city with regular intercity bus connections',source:BUS},
  mata:{name:'La Mata lagoon',xy:[-.70,38.04],kind:'nature',role:'Concentration stage of the salt system',source:SALT},
  rosa:{name:'Pink lagoon',xy:[-.72,38.00],kind:'nature',role:'Crystallisation and extraction; protected wetland',source:SALT}
 },
 links:[
  {id:'airport-alicante',a:'airport',b:'alicante',type:'bus',label:'C-6 · airport ↔ Alicante',source:AENA},
  {id:'airport-elche',a:'airport',b:'elche',type:'bus',label:'R11 · airport ↔ Elche',source:AENA},
  {id:'airport-guardamar',a:'airport',b:'guardamar',type:'bus',label:'Airport ↔ Guardamar connection',source:AENA},
  {id:'airport-torrevieja',a:'airport',b:'torrevieja',type:'bus',label:'Direct airport bus connection',source:BUS},
  {id:'alicante-torrevieja',a:'alicante',b:'torrevieja',type:'bus',label:'Regular intercity connection',source:BUS},
  {id:'salt',a:'mata',b:'rosa',type:'process',label:'Concentration → crystallisation',source:SALT}
 ],
 stories:{
  coast:{title:'The coast and its gateway',steps:[
   {title:'01 / Arrive in Costa Blanca',focus:'airport',links:['airport-alicante','airport-elche'],text:'The airport links the region to international travel. The C-6 and R11 connect its terminal with Alicante and Elche.',fact:'≈20 million passenger movements · 2025',source:AIR},
   {title:'02 / Travel down the coast',focus:'guardamar',links:['airport-guardamar','airport-torrevieja','alicante-torrevieja'],text:'Regular public transport connects the airport and regional cities with the southern coast. Torrevieja is linked directly to the airport and Alicante.',fact:'Documented bus services · no passenger counts by connection',source:BUS},
   {title:'03 / A coastal destination',focus:'torrevieja',links:['airport-torrevieja','alicante-torrevieja'],text:'Torrevieja is part of the wider urban and tourism system. Explore its buildings and coast at street scale; actual visitor distribution is not known here.',fact:'Reference city · not a measured tourist flow',source:BUS}
  ]},
  salt:{title:'Salt, sun and protected wetlands',steps:[
   {title:'01 / Two connected lagoons',focus:'mata',links:['salt'],text:'La Mata and Torrevieja lagoons form a protected wetland system. Their ecological value coexists with salt production.',fact:'3,700 ha natural park · tourism authority reference',source:PARK},
   {title:'02 / Concentration and crystallisation',focus:'rosa',links:['salt'],text:'Water evaporation concentrates brine in La Mata; crystallisation and salt extraction take place in the Torrevieja lagoon. The line explains the process, not a mapped pipeline.',fact:'≈500,000 tonnes salt per year · undated indicative estimate',source:SALT}
  ]}
 }
});
export const storyStep=(story,index)=>REGION.stories[story]?.steps[index]??null;
export function validateRegion(r=REGION){
 const ids=new Set();
 for(const n of Object.values(r.nodes))if(!n.xy.every(Number.isFinite)||n.xy[0]<-1||n.xy[0]>0||n.xy[1]<37.8||n.xy[1]>38.5||!n.source.startsWith('https://'))throw Error('Invalid regional reference');
 for(const e of r.links){if(ids.has(e.id)||!r.nodes[e.a]||!r.nodes[e.b]||e.a===e.b||!['bus','process'].includes(e.type))throw Error('Invalid regional link');ids.add(e.id);}
 for(const s of Object.values(r.stories))for(const step of s.steps)if(!r.nodes[step.focus]||step.links.some(id=>!ids.has(id)))throw Error('Invalid story');
 return true;
}
export class RegionalStory{
 constructor(view){
  this.view=view;this.C=view.C;this.active=false;this.story='coast';this.index=0;this.playing=false;this.last=0;this.motion=[];
  const $=id=>document.getElementById(id);this.$=$;
  this.root=$('regionalStory');this.toggle=$('worldRegion');this.toggle.disabled=false;
  const opts={signal:view.events.signal};
  this.toggle.addEventListener('click',()=>this.active?this.close():this.open(),opts);
  $('regionalClose').addEventListener('click',()=>this.close(),opts);
  $('regionalStorySelect').addEventListener('change',e=>{this.story=e.target.value;this.index=0;this.render(true);},opts);
  $('regionalPrev').addEventListener('click',()=>this.move(-1),opts);
  $('regionalNext').addEventListener('click',()=>this.move(1),opts);
  $('regionalPlay').addEventListener('click',()=>{this.playing=!this.playing;this.last=performance.now();this.render(false);},opts);
  $('regionalExplore').addEventListener('click',()=>{const n=REGION.nodes[storyStep(this.story,this.index).focus];this.playing=false;this.render(false);view.openCity(n.kind==='nature'?REGION.nodes.torrevieja.xy:n.xy);},opts);
 }
 open(){if(this.active)return;this.active=true;document.documentElement.setAttribute('data-region-active','');this.root.hidden=false;this.$('legend').textContent='Regional reference · teal: documented bus connections · pink: salt process · animated symbols are illustrative.';document.querySelector('.territory-panel').scrollTop=0;this.toggle.setAttribute('aria-pressed','true');this.view.enableDetail(true);if(this.view.cityActive)this.view.city.close();this.render(true);}
 close(){this.active=false;document.documentElement.removeAttribute('data-region-active');this.playing=false;this.root.hidden=true;this.toggle.setAttribute('aria-pressed','false');this.layer?.removeAll();this.motion=[];this.$('legend').textContent='Gold markers: reference cities · lines: annual statistical links, not live movement. Select countries or places.';this.view.schedule();}
 move(delta){const steps=REGION.stories[this.story].steps;this.index=(this.index+delta+steps.length)%steps.length;this.last=performance.now();this.render(true);}
 focus(id){
  const n=REGION.nodes[id],C=this.C;if(!n)return;
  if(this.view.cityActive)this.view.city.close();
  const center=this.story==='salt'?[-.70,38.015]:REGION.center,radius=this.story==='salt'?7200:REGION.radius;
  this.view.scene.camera.flyToBoundingSphere(new C.BoundingSphere(C.Cartesian3.fromDegrees(...center,0),radius),{offset:new C.HeadingPitchRange(C.Math.toRadians(-12),C.Math.toRadians(-67),radius*3.1),duration:matchMedia('(prefers-reduced-motion: reduce)').matches?0:1.25});
 }
 inspect(id){if(!this.active||!REGION.nodes[id])return false;const n=REGION.nodes[id];this.$('regionalNode').textContent=n.name+' · '+n.role;this.$('regionalNodeSource').href=n.source;this.$('regionalNodeSource').hidden=false;return true;}
 render(fly){
  if(!this.active)return;
  const s=storyStep(this.story,this.index),$=this.$;
  $('regionalTitle').textContent=s.title;$('regionalText').textContent=s.text;$('regionalFact').textContent=s.fact;$('regionalSource').href=s.source;
  $('regionalStep').textContent=(this.index+1)+' / '+REGION.stories[this.story].steps.length;
  $('regionalExplore').textContent=REGION.nodes[s.focus].kind==='nature'?'Explore nearby Torrevieja in 3D':'Explore this place in 3D';
  $('regionalPlay').textContent=this.playing?'Pause':'Play';$('regionalPlay').setAttribute('aria-pressed',String(this.playing));
  $('regionalNode').textContent='Select a map marker to inspect';$('regionalNodeSource').hidden=true;
  this.build(s);if(fly)this.focus(s.focus);this.view.schedule();
 }
 build(step){
  const v=this.view,C=this.C;
  if(!this.layer)this.layer=v.scene.primitives.add(new C.PrimitiveCollection());
  this.layer.removeAll();this.motion=[];
  const points=this.layer.add(new C.PointPrimitiveCollection()),labels=this.layer.add(new C.LabelCollection({scene:v.scene})),lines=this.layer.add(new C.PolylineCollection());
  const ids=new Set(this.story==='coast'?['alicante','airport','elche','guardamar','torrevieja']:['mata','rosa','torrevieja']);ids.add(step.focus);for(const e of REGION.links)if(step.links.includes(e.id)){ids.add(e.a);ids.add(e.b);}
  for(const [id,n] of Object.entries(REGION.nodes)){
   if(!ids.has(id))continue;
   const linked=id===step.focus||REGION.links.some(e=>step.links.includes(e.id)&&(e.a===id||e.b===id));
   const color=id===step.focus?0xffd49a:!linked?0xa8bec5:n.kind==='nature'?0xe4a2d0:n.kind==='gateway'?0xf1c778:0x7de0ce;
   const position=C.Cartesian3.fromDegrees(...n.xy,450);
   points.add({position,pixelSize:id===step.focus?15:linked?10:7,color:v.color(color),outlineColor:v.color(0x10232e),outlineWidth:3,id:{regional:id},disableDepthTestDistance:Infinity});
   labels.add({position,text:n.name,font:'bold 13px sans-serif',fillColor:v.color(color),showBackground:true,backgroundColor:v.color(0x09212a,.88),backgroundPadding:new C.Cartesian2(7,4),pixelOffset:new C.Cartesian2(0,-15),verticalOrigin:C.VerticalOrigin.BOTTOM,disableDepthTestDistance:Infinity,id:{regional:id}});
  }
  for(const e of REGION.links.filter(e=>step.links.includes(e.id))){
   const a=C.Cartographic.fromDegrees(...REGION.nodes[e.a].xy),b=C.Cartographic.fromDegrees(...REGION.nodes[e.b].xy),g=new C.EllipsoidGeodesic(a,b),pos=[];
   for(let i=0;i<=40;i++){const f=i/40,p=g.interpolateUsingFraction(f);pos.push(C.Cartesian3.fromRadians(p.longitude,p.latitude,450+Math.min(2300,g.surfaceDistance*.085)*Math.sin(Math.PI*f)));}
   const color=e.type==='process'?0xe4a2d0:0x70e2ce;
   lines.add({positions:pos,width:6,material:C.Material.fromType('Color',{color:v.color(0x10232e,.75)})});
   lines.add({positions:pos,width:4,material:C.Material.fromType('PolylineGlow',{color:v.color(color,.95),glowPower:.27,taperPower:1})});
   const point=points.add({position:pos[0],pixelSize:9,color:v.color(color),outlineColor:v.color(0xffffff,.8),outlineWidth:1,show:this.playing&&!matchMedia('(prefers-reduced-motion: reduce)').matches});
   this.motion.push({point,pos,bidirectional:e.type==='bus'});
  }
  this.layer.show=!v.cityActive;
 }
 tick(){
  if(!this.active)return;
  if(this.layer)this.layer.show=!this.view.cityActive&&this.view.scene.camera.positionCartographic.height<500000;
  if(!this.playing||this.view.cityActive||document.hidden||this.view.root.hidden)return;
  const now=performance.now();if(now-this.last>8000){this.move(1);return;}
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)for(const [i,p] of this.motion.entries()){
   let f=((now-this.last)/2400+i*.19)%1;if(p.bidirectional)f=1-Math.abs(2*f-1);
   const x=f*(p.pos.length-1),k=Math.min(p.pos.length-2,Math.floor(x));p.point.position=this.C.Cartesian3.lerp(p.pos[k],p.pos[k+1],x-k,new this.C.Cartesian3());
  }
  this.view.schedule();
 }
}
