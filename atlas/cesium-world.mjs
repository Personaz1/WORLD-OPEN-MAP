// Cesium renderer adapter. Existing Connected World Engine remains authoritative.
import {RegionalStory} from './regional-story.mjs';
import {CityView} from './city-view.mjs';
import {flowAppearance} from './world-story.mjs';
import {visibleWater} from './water-reference.mjs';
import {pickCountry,polygons} from './globe-geo.mjs';
import {visibleCells,cellEdges} from './strategy-world.mjs';
import {createTerrainRaster} from './strategy-terrain.mjs';
let engine;
async function loadCesium(){
 if(engine)return engine;
 window.CESIUM_BASE_URL=new URL('../vendor/cesium/',import.meta.url).href;
 const css=document.createElement('link');css.rel='stylesheet';css.href=window.CESIUM_BASE_URL+'Widgets/widgets.css';document.head.append(css);
 await new Promise((resolve,reject)=>{const s=document.createElement('script');s.src=window.CESIUM_BASE_URL+'Cesium.js';s.onload=resolve;s.onerror=reject;document.head.append(s);});
 if(!window.Cesium)throw Error('Local Cesium unavailable');return engine=window.Cesium;
}
const colors={city:0xffe6b1,airport:0x8bcfff,port:0x69e1c4,deposit:0xd6a5ff};
const R=6371008.8;
export class CesiumWorld {
 static async create(root,onCountry){const C=await loadCesium();return new CesiumWorld(C,root,onCountry);}
 constructor(C,root,onCountry){
  this.C=C;this.root=root;this.onCountry=onCountry;this.features=[];this.stopped=false;this.surfaceCache=new Map();this.generation=0;this.terrainGeneration=0;
  this.widget=new C.CesiumWidget(root,{baseLayer:false,terrainProvider:new C.EllipsoidTerrainProvider(),skyBox:false,sceneModePicker:false,requestRenderMode:true,maximumRenderTimeChange:Infinity,showRenderLoopErrors:false});
  this.scene=this.widget.scene;this.scene.globe.baseColor=C.Color.fromCssColorString('#163548');this.scene.globe.enableLighting=false;
  this.cinematic=new URLSearchParams(location.search).get('look')!=='neutral';
  if(this.cinematic){
   const sky=window.CESIUM_BASE_URL+'Assets/Textures/SkyBox/tycho2t3_80_';
   this.scene.skyBox=new C.SkyBox({sources:{positiveX:sky+'px.jpg',negativeX:sky+'mx.jpg',positiveY:sky+'py.jpg',negativeY:sky+'my.jpg',positiveZ:sky+'pz.jpg',negativeZ:sky+'mz.jpg'}});
   this.scene.globe.enableLighting=true;
   this.scene.globe.dynamicAtmosphereLighting=true;
   this.scene.globe.dynamicAtmosphereLightingFromSun=false;
   this.scene.globe.lightingFadeOutDistance=6500000;
   this.scene.globe.lightingFadeInDistance=9000000;
   this.scene.globe.vertexShadowDarkness=.2;
   this.scene.globe.atmosphereLightIntensity=10;
   this.scene.light=new C.DirectionalLight({direction:C.Cartesian3.negate(C.Cartesian3.normalize(C.Cartesian3.fromDegrees(-38,42,0),new C.Cartesian3()),new C.Cartesian3()),intensity:1.2});
   this.scene.highDynamicRange=true;
   this.scene.globe.depthTestAgainstTerrain=true;
  }
  this.scene.backgroundColor=C.Color.fromCssColorString('#050c17');this.scene.globe.showGroundAtmosphere=true;this.scene.globe.maximumScreenSpaceError=1.8;
  this.scene.screenSpaceCameraController.minimumZoomDistance=80;
  this.scene.screenSpaceCameraController.maximumZoomDistance=30000000;
  this.scene.fog.enabled=true;
  this.primitives=this.scene.primitives.add(new C.PrimitiveCollection());
  this.boundaries=this.scene.primitives.add(new C.PrimitiveCollection());
  this.waterPrimitives=this.scene.groundPrimitives.add(new C.PrimitiveCollection());
  this.events=new AbortController();
  this.handler=new C.ScreenSpaceEventHandler(this.scene.canvas);
  this.handler.setInputAction(e=>this.pick(e.position),C.ScreenSpaceEventType.LEFT_CLICK);
  this.removeRender=this.scene.preRender.addEventListener(()=>this.updateMotion());
  this.removeCamera=this.scene.camera.changed.addEventListener(()=>{this.applyLOD();this.scheduleWater();this.schedule();this.maybeStreet();});
  this.scene.camera.percentageChanged=.035;
  this.resize=new ResizeObserver(()=>{this.widget.resize();this.schedule();});this.resize.observe(root);
  document.addEventListener('visibilitychange',()=>this.schedule(),{signal:this.events.signal});
  this.scene.canvas.addEventListener('webglcontextlost',()=>root.dispatchEvent(new Event('webglcontextlost')),{signal:this.events.signal});
  this.terrainStatus=document.getElementById('connectedTerrainStatus');
  this.imageryStatus=document.getElementById('connectedImageryStatus');
  this.imageryToggle=document.getElementById('connectedImagery');
  this.localStatus=document.getElementById('connectedLODStatus');
  this.worldCoverToggle=document.getElementById('connectedWorldCover');
  this.worldCoverToggle.disabled=false;
  for(const [toggle,other] of [[this.imageryToggle,this.worldCoverToggle],[this.worldCoverToggle,this.imageryToggle]])toggle.addEventListener('change',()=>{if(toggle.checked)other.checked=false;this.updateSurface(this.requestedSurface??'reference',this.requestedTerrain);},{signal:this.events.signal});
  document.getElementById('connectedAlps').addEventListener('click',()=>this.flyToAlps(),{signal:this.events.signal});
  this.imageryToggle.disabled=false;document.getElementById('connectedAlps').disabled=false;
  this.optics=document.getElementById('connectedOptics');
  document.getElementById('connectedTerrain').addEventListener('change',e=>this.changeTerrain(e.target.checked),{signal:this.events.signal});
  this.optics.addEventListener('change',()=>this.setOptics(this.optics.value),{signal:this.events.signal});
  document.getElementById('connectedFly').addEventListener('click',()=>this.flyToSelection(),{signal:this.events.signal});
  document.getElementById('connectedEarthReset').addEventListener('click',()=>this.reset(),{signal:this.events.signal});
  document.getElementById('connectedTerrain').disabled=false;this.optics.disabled=false;
  document.getElementById('connectedFly').disabled=false;document.getElementById('connectedEarthReset').disabled=false;
  this.terrainStatus.textContent='Local ellipsoid · external terrain off';
  this.detailToggle=document.getElementById('worldDetailedEarth');
  this.city=new CityView(document.getElementById('worldCityCanvas'),document.getElementById('worldCityStatus'),xy=>{this.cityActive=false;this.streetArmed=false;document.documentElement.removeAttribute('data-city-view');document.getElementById('worldCityBack').hidden=true;this.widget.useDefaultRenderLoop=true;if(xy)this.focus(xy);this.schedule();});
  this.detailToggle.disabled=false;this.detailToggle.addEventListener('click',()=>this.enableDetail(!this.detail),{signal:this.events.signal});
  document.getElementById('worldStreetView').disabled=false;
  document.getElementById('worldStreetView').addEventListener('click',()=>{if(this.cityActive)return;this.enableDetail(true);const p=this.connectedScene?.objects.find(p=>p.id===this.connectedScene.objectId&&p.kind==='city');this.openCity(p?[p.lon,p.lat]:this.center());},{signal:this.events.signal});
  document.getElementById('worldCityBack').addEventListener('click',()=>this.city.close(),{signal:this.events.signal});
  this.reset();this.updateSurface('reference',null);
  if(new URLSearchParams(location.search).get('detail')==='1'){this.enableDetail(true);this.reset();}
  this.regional=new RegionalStory(this);if(new URLSearchParams(location.search).get('region')==='costa-blanca')this.regional.open();
 }
 color(hex,alpha=1){return new this.C.Color((hex>>16&255)/255,(hex>>8&255)/255,(hex&255)/255,alpha);}
 schedule(){if(!this.stopped)this.scene.requestRender();}
 center(){const C=this.C,canvas=this.scene.canvas,ray=this.scene.camera.getPickRay(new C.Cartesian2(canvas.clientWidth/2,canvas.clientHeight/2)),p=ray&&this.scene.globe.pick(ray,this.scene);const c=p?C.Cartographic.fromCartesian(p):this.scene.camera.positionCartographic;return [C.Math.toDegrees(c.longitude),Math.max(-80,Math.min(80,C.Math.toDegrees(c.latitude)))];}
 enableDetail(on){this.detail=on;this.streetArmed=on;this.detailToggle.setAttribute('aria-pressed',String(on));this.detailToggle.textContent=on?'Detail on':'Detailed Earth';document.getElementById('connectedTerrain').checked=on;this.changeTerrain(on);this.updateSurface(this.requestedSurface??'reference',this.requestedTerrain);if(!on&&this.cityActive)this.city.close();}
 maybeStreet(){if(!this.detail||this.cityActive||this.stopped||this.root.hidden)return;const h=this.scene.camera.positionCartographic.height;if(h>35000)this.streetArmed=true;if(h<9000&&this.streetArmed)this.openCity(this.center());}
 openCity(xy){if(!xy||this.cityActive||this.stopped)return;this.cityActive=true;this.streetArmed=false;document.documentElement.setAttribute('data-city-view','');this.widget.useDefaultRenderLoop=false;document.getElementById('worldCityBack').hidden=false;this.city.open(xy);}
 zoomBy(factor){if(this.stopped)return;if(this.cityActive){this.city.zoom(factor);return;}const camera=this.scene.camera,h=camera.positionCartographic.height;if(factor<1)camera.zoomIn(Math.max(0,h*(1-factor)));else camera.zoomOut(h*(factor-1));this.schedule();}
 reset(){if(this.stopped)return;this.regional?.close();if(this.cityActive)this.city.close();const C=this.C;this.scene.camera.flyTo({destination:C.Cartesian3.fromDegrees(12,25,this.detail?12500000:17000000),orientation:{heading:0,pitch:-Math.PI/2,roll:0},duration:0});this.schedule();}
 focus(xy){if(!xy||this.stopped)return;if(this.cityActive){this.city.map?.jumpTo({center:xy});return;}const C=this.C;this.scene.camera.flyTo({destination:C.Cartesian3.fromDegrees(xy[0],xy[1],280000),orientation:{heading:0,pitch:-Math.PI/2,roll:0},duration:window.matchMedia('(prefers-reduced-motion: reduce)').matches?0:1.6});}
 flyToAlps(){const C=this.C;this.scene.camera.flyToBoundingSphere(new C.BoundingSphere(C.Cartesian3.fromDegrees(7.7,45.95,2500),10000),{offset:new C.HeadingPitchRange(0,C.Math.toRadians(-28),35000),duration:window.matchMedia('(prefers-reduced-motion: reduce)').matches?0:2.4});}
 flyToSelection(){const p=this.connectedScene?.objects.find(p=>p.id===this.connectedScene.objectId);const t=this.connectedScene?.world.territories.get(this.connectedScene.selectedId);const xy=p?[p.lon,p.lat]:t?.anchor;if(xy)this.focus(xy);}
 async changeTerrain(on){
  const C=this.C,token=++this.terrainGeneration;
  if(!on){this.scene.terrainProvider=new C.EllipsoidTerrainProvider();this.terrainStatus.textContent='Local ellipsoid · external terrain off';this.schedule();return;}
  this.terrainStatus.textContent='Connecting to open terrain…';
  let timer;
  try{
   const provider=await Promise.race([C.CesiumTerrainProvider.fromUrl('https://terrain.reearth.land/cesium-mesh/ellipsoid',{requestVertexNormals:true,requestWaterMask:false}),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('terrain timeout')),12000);})]);
   if(this.stopped||token!==this.terrainGeneration)return;
   provider.errorEvent.addEventListener(()=>{if(token===this.terrainGeneration){this.terrainStatus.textContent='Terrain tile error · partial / unavailable tiles';}});
   this.scene.terrainProvider=provider;this.terrainStatus.textContent='Open terrain · provider connected; tile detail depends on coverage';
   this.schedule();
  }catch{if(!this.stopped&&token===this.terrainGeneration){this.scene.terrainProvider=new C.EllipsoidTerrainProvider();document.getElementById('connectedTerrain').checked=false;this.terrainStatus.textContent='Open terrain unavailable · local ellipsoid retained';this.schedule();}}
  finally{clearTimeout(timer);}
 }
 setOptics(mode){
  if(this.opticStage){this.scene.postProcessStages.remove(this.opticStage);this.opticStage=null;}
  const C=this.C;
  const expressions={mono:'vec3(l)',night:'vec3(l*.12,l*.92,l*.31)',thermal:'mix(vec3(.05,.07,.35),vec3(1.,.55,.09),l)',crt:'c.rgb*(.82+.18*sin(gl_FragCoord.y*2.0))'};
  if(expressions[mode])this.opticStage=this.scene.postProcessStages.add(new C.PostProcessStage({fragmentShader:'uniform sampler2D colorTexture; in vec2 v_textureCoordinates; void main(){vec4 c=texture(colorTexture,v_textureCoordinates);float l=dot(c.rgb,vec3(.2126,.7152,.0722));out_FragColor=vec4('+expressions[mode]+',1.);}' }));
  this.schedule();
 }
 async updateSurface(key,terrain){
  this.requestedSurface=key;this.requestedTerrain=terrain;
  const nasa=key==='reference'&&this.imageryToggle?.checked,cover=key==='reference'&&this.worldCoverToggle?.checked,available=key==='reference'||!!terrain?.[key],satellite=key==='reference'&&this.detail&&!nasa&&!cover,cacheKey=key+':'+nasa+':'+cover+':'+available+':'+satellite;
  if(this.surface===cacheKey)return;this.surface=cacheKey;const token=++this.generation,C=this.C;
  let url=new URL('../vendor/earth.jpg',import.meta.url).href;
  if(key!=='reference'&&terrain?.[key]){
   if(!this.surfaceCache.has(key)){
    const r=createTerrainRaster(document,terrain,key),c=document.createElement('canvas');c.width=2048;c.height=1024;
    c.getContext('2d').drawImage(r.canvas,(-180-r.west)/r.step,(r.north-90)/r.step,360/r.step,180/r.step,0,0,c.width,c.height);
    this.surfaceCache.set(key,c.toDataURL('image/png'));
   }
   url=this.surfaceCache.get(key);
  }
  try{
   const provider=await C.SingleTileImageryProvider.fromUrl(url);
   if(this.stopped||token!==this.generation)return;
   this.scene.imageryLayers.removeAll(true);this.scene.imageryLayers.addImageryProvider(provider);
   this.imageryStatus.textContent=key==='reference'?'Local reference imagery':'Local source raster · historical/reference';
   if(satellite){
    const sat=new C.UrlTemplateImageryProvider({url:'https://tiles.versatiles.org/tiles/satellite-raster/{z}/{x}/{y}',tilingScheme:new C.WebMercatorTilingScheme(),maximumLevel:12,credit:new C.Credit('<a href="https://versatiles.org/sources/">VersaTiles satellite / imagery sources</a>',true)});
    sat.errorEvent.addEventListener(e=>{e.retry=false;if(!this.stopped&&token===this.generation)this.imageryStatus.textContent='Satellite tile unavailable · local fallback';});
    const layer=this.scene.imageryLayers.addImageryProvider(sat);layer.brightness=this.cinematic?1.03:.98;layer.saturation=this.cinematic?1.19:1.05;layer.contrast=this.cinematic?1.24:1.14;layer.gamma=this.cinematic?.92:1;
    this.imageryStatus.textContent='VersaTiles satellite mosaic · source dates vary · detail through zoom 12';
   }
   if(nasa){
    const wms=new C.WebMapServiceImageryProvider({url:'https://gibs.earthdata.nasa.gov/wms/epsg4326/best/wms.cgi',layers:'BlueMarble_ShadedRelief_Bathymetry',parameters:{version:'1.1.1',format:'image/jpeg',transparent:false},tilingScheme:new C.GeographicTilingScheme(),tileWidth:512,tileHeight:512,maximumLevel:7,credit:'NASA GIBS / Blue Marble (reference composite)'});
    wms.errorEvent.addEventListener(e=>{e.retry=false;if(!this.stopped&&token===this.generation)this.imageryStatus.textContent='NASA tile unavailable · local imagery beneath';});
    this.scene.imageryLayers.addImageryProvider(wms);this.imageryStatus.textContent='NASA Blue Marble reference tiles requested · local fallback';
   }
   if(cover){
    const provider=new C.WebMapServiceImageryProvider({url:'https://mapproxy.terrascope.be/mapproxy/service',layers:'esa-worldcover-map-10m-2021-v2_map',parameters:{version:'1.1.1',format:'image/png',transparent:true},tilingScheme:new C.GeographicTilingScheme(),tileWidth:256,tileHeight:256,maximumLevel:14,credit:'© ESA WorldCover project 2021 / Contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium'});
    provider.errorEvent.addEventListener(e=>{e.retry=false;if(!this.stopped&&token===this.generation)this.imageryStatus.textContent='WorldCover tile unavailable · local imagery beneath';});
    this.scene.imageryLayers.addImageryProvider(provider);this.imageryStatus.textContent='ESA WorldCover 2021 v200 · categorical reference map · not current year';
   }
   document.getElementById('worldCoverLegend').hidden=!cover;
   this.schedule();
  }catch{if(token===this.generation)this.surface=null;}
 }
 setWorld(features,energy,selected,mode,overlays,flow,connected){
  this.features=features;
  this.updateSurface(connected?.surface??'reference',connected?.terrain);
  if(this.lastFeatures===features&&this.selected===selected)return;
  this.lastFeatures=features;this.selected=selected;this.boundaries.removeAll();
  const C=this.C,lines=this.boundaries.add(new C.PolylineCollection());
  for(const f of features)for(const poly of polygons(f))for(const ring of poly){
   const xy=ring.flatMap(([lon,lat])=>[lon,lat,16000]);
   if(xy.length<6)continue;
   const active=f.properties===selected,positions=C.Cartesian3.fromDegreesArrayHeights(xy);
   if(active&&this.cinematic)lines.add({positions,width:6,material:C.Material.fromType('PolylineGlow',{color:this.color(0xffad48,.82),glowPower:.24,taperPower:1})});
   lines.add({positions,width:active?2:1,material:C.Material.fromType('Color',{color:this.color(active?0xffd697:0x9cc3c2,active?.98:.32)})});
  }
  this.schedule();
 }
 setConnected(scene,onPlace,onEvent,onWater){
  if(this.stopped||this.connectedScene===scene)return;
  this.connectedScene=scene;this.onPlace=onPlace;this.onEvent=onEvent;this.onWater=onWater;this.primitives.removeAll();this.groups=[];this.pulses=[];this.gridLines=null;this.symbolLines=null;this.flowLines=null;this.labels=null;
  if(!scene){this.waterPrimitives.removeAll();this.waterKey='';this.schedule();return;}
  const C=this.C;
  if(scene.grid){
   const lines=this.gridLines=this.primitives.add(new C.PolylineCollection());
   const material=C.Material.fromType('Color',{color:this.color(0x9fded6,.17)});
   for(const id of visibleCells({width:980,height:600,scale:1,pan:[0,0]}).cells)for(const [a,b] of cellEdges(id)){
    const g=new C.EllipsoidGeodesic(C.Cartographic.fromDegrees(...a),C.Cartographic.fromDegrees(...b));const p=[];
    for(let i=0;i<=4;i++){const c=g.interpolateUsingFraction(i/4);p.push(C.Cartesian3.fromRadians(c.longitude,c.latitude,12000));}
    lines.add({positions:p,width:1,material});
   }
  }
  const points=this.primitives.add(new C.PointPrimitiveCollection());
  const cityLabels=this.cityLabels=this.primitives.add(new C.LabelCollection({scene:this.scene}));
  const halos=this.primitives.add(new C.BillboardCollection({scene:this.scene}));
  if(!this.markerTexture){
   const canvas=document.createElement('canvas');canvas.width=32;canvas.height=32;const ctx=canvas.getContext('2d'),g=ctx.createRadialGradient(16,16,0,16,16,16);
   g.addColorStop(0,'rgba(255,215,145,1)');g.addColorStop(.15,'rgba(255,196,93,.85)');g.addColorStop(.4,'rgba(255,155,47,.23)');g.addColorStop(1,'rgba(255,155,47,0)');ctx.fillStyle=g;ctx.fillRect(0,0,32,32);this.markerTexture=canvas;
  }
  for(const p of scene.objects){
   const selected=p.id===scene.objectId;
   const point=points.add({position:C.Cartesian3.fromDegrees(p.lon,p.lat,500),pixelSize:selected?11:p.tier===0?3.5:2.5,color:this.color(selected?0xffedb5:p.kind==='city'?0xffc478:colors[p.kind]??0xffffff,.95),outlineColor:C.Color.BLACK,outlineWidth:selected?2:0,id:{place:p.id}});
   let halo=null,label=null;
   if(this.cinematic&&p.kind==='city'&&p.tier<=1){
    halo=halos.add({position:point.position,image:this.markerTexture,width:p.tier===0?11:7,height:p.tier===0?11:7,disableDepthTestDistance:0,id:{place:p.id}});
    label=cityLabels.add({position:C.Cartesian3.fromDegrees(p.lon,p.lat,0),heightReference:C.HeightReference.CLAMP_TO_GROUND,text:p.name,font:'12px system-ui',fillColor:this.color(0xffebc3),style:C.LabelStyle.FILL_AND_OUTLINE,outlineColor:this.color(0x0a1620),outlineWidth:3,pixelOffset:new C.Cartesian2(0,-11),horizontalOrigin:C.HorizontalOrigin.CENTER,verticalOrigin:C.VerticalOrigin.BOTTOM,id:{place:p.id},show:false});
   }
   this.groups.push({point,p,halo,label});
  }
  for(const p of scene.liveEvents??[])points.add({position:C.Cartesian3.fromDegrees(p.lon,p.lat,8000),pixelSize:Math.min(17,4+1.6*p.magnitude),color:this.color(0xff7357,.95),outlineColor:C.Color.WHITE,outlineWidth:1,id:{event:p.id}});
  const lines=this.symbolLines=this.primitives.add(new C.PolylineCollection());
  for(const s of scene.symbols??[]){
   const [lon,lat]=s.anchor,shift=s.offset*.75/Math.max(.35,Math.cos(lat*Math.PI/180));
   const h=Math.max(20000,s.height*R);
   lines.add({positions:[C.Cartesian3.fromDegrees(lon+shift,lat,12000),C.Cartesian3.fromDegrees(lon+shift,lat,12000+h)],width:s.key==='minerals'?5:4,material:C.Material.fromType('Color',{color:this.color(s.color,.9)}),id:{territory:s.territory}});
  }
  const flows=this.flowLines=this.primitives.add(new C.PolylineCollection());
  const labels=this.labels=this.primitives.add(new C.LabelCollection());
  const ids=new Set([scene.selectedId]);
  if(scene.cascade){ids.add(scene.cascade.target);for(const [id] of [...scene.cascade.suppliers.entries()].sort((a,b)=>b[1]-a[1]).slice(0,6))ids.add(id);}
  for(const id of ids){
   const t=scene.world.territories.get(id);if(!t?.anchor)continue;
   const isOrigin=id===scene.cascade?.target;
   labels.add({position:C.Cartesian3.fromDegrees(...t.anchor,25000),text:t.name,font:isOrigin?'bold 14px sans-serif':'12px sans-serif',fillColor:this.color(isOrigin?0xffd5a9:0xe0f3f2),showBackground:true,backgroundColor:this.color(0x10232e,.86),backgroundPadding:new C.Cartesian2(6,4),pixelOffset:new C.Cartesian2(0,-16),horizontalOrigin:C.HorizontalOrigin.CENTER,verticalOrigin:C.VerticalOrigin.BOTTOM,id:{territory:id}});
  }
  for(const e of scene.edges){
   const a=C.Cartographic.fromDegrees(...e.start),b=C.Cartographic.fromDegrees(...e.end);
   let g;try{g=new C.EllipsoidGeodesic(a,b);}catch{continue;}
   const pos=[];const height=Math.min(1700000,g.surfaceDistance*.19);
   for(let i=0;i<=40;i++){const f=i/40,c=g.interpolateUsingFraction(f);pos.push(C.Cartesian3.fromRadians(c.longitude,c.latitude,22000+height*Math.sin(Math.PI*f)));}
   const appearance=flowAppearance(e),color=appearance.color;
   const v=e.modeled?.modeled??(e.kind==='merchandise'?e.measures.value:e.measures.exporter);
   flows.add({positions:pos,width:appearance.width+1,material:C.Material.fromType(this.cinematic?'PolylineGlow':'Color',this.cinematic?{color:this.color(color,v===0?.28:appearance.opacity),glowPower:.18,taperPower:1}:{color:this.color(color,v===0?.28:appearance.opacity)})});
   if(v>0){const point=points.add({position:pos[0],pixelSize:5,color:this.color(color)});this.pulses.push({point,pos,offset:this.pulses.length*.137});}
  }
  this.applyLOD();this.scheduleWater();this.schedule();
 }
 scheduleWater(){
  clearTimeout(this.waterTimer);this.waterTimer=setTimeout(()=>{if(!this.stopped)this.updateWater();},180);
 }
 updateWater(){
  const C=this.C,w=this.connectedScene?.water;
  if(!w?.catalog||(!w.rivers&&!w.lakes)){this.waterPrimitives.removeAll();this.waterKey='';return;}
  const h=this.scene.camera.positionCartographic.height,r=this.scene.camera.computeViewRectangle();
  const bounds=r&&h<8000000?{west:C.Math.toDegrees(r.west),east:C.Math.toDegrees(r.east),south:C.Math.toDegrees(r.south),north:C.Math.toDegrees(r.north)}:null;
  const rows=visibleWater(w.catalog,{rivers:w.rivers,lakes:w.lakes,selected:w.selected,maxZoom:h<350000?8:h<2500000?6:h<8000000?4.7:2.1,bounds,vertexBudget:65000});
  const key=rows.map(p=>p.id).join(',')+'|'+w.selected;if(key===this.waterKey)return;
  this.waterKey=key;this.waterPrimitives.removeAll();
  const instances=[];
  for(const p of rows)for(const part of p.parts){
   const coords=part.filter((v,i)=>!i||v[0]!==part[i-1][0]||v[1]!==part[i-1][1]);if(coords.length<2)continue;
   const selected=p.id===w.selected;
   instances.push(new C.GeometryInstance({id:{water:p.id},geometry:new C.GroundPolylineGeometry({positions:C.Cartesian3.fromDegreesArray(coords.flat()),width:selected?4:p.kind==='lake'?2:1.6,granularity:0}),attributes:{color:C.ColorGeometryInstanceAttribute.fromColor(this.color(selected?0xffdda0:p.kind==='lake'?0x71d4ee:0x5da7e6,.9))}}));
  }
  if(instances.length)this.waterPrimitives.add(new C.GroundPolylinePrimitive({geometryInstances:instances,appearance:new C.PolylineColorAppearance(),asynchronous:true,releaseGeometryInstances:true}));
  document.getElementById('waterRenderStatus').textContent=rows.length+' displayed reference features · terrain-clamped outlines · zoom-dependent selection';
  this.schedule();
 }
 applyLOD(){
  if(!this.groups)return;
  const h=this.scene.camera.positionCartographic.height,tier=h<2500000?2:h<10000000?1:0;
  const regional=h<350000;this.boundaries.show=!regional;if(this.gridLines)this.gridLines.show=!regional;if(this.symbolLines)this.symbolLines.show=!regional;if(this.flowLines)this.flowLines.show=!regional;if(this.labels)this.labels.show=!regional;for(const p of this.pulses??[])p.point.show=!regional;
  this.localStatus.textContent=regional?'Regional LOD · national symbols and long arcs hidden; zoom out to restore.':'Planetary LOD · all enabled national channels. Gold city markers are reference locations, not night-light measurements.';
  for(const {point,p,halo,label} of this.groups){
   point.show=p.id===this.connectedScene?.objectId||p.tier<=Math.max(tier,p.kind==='city'?0:1);
   if(halo)halo.show=point.show&&h>350000;
   if(label)label.show=point.show&&h<2200000&&(p.tier===0||h<450000||p.id===this.connectedScene?.objectId);
  }
  if(this.cinematic){this.scene.globe.enableLighting=h>350000;this.scene.globe.depthTestAgainstTerrain=h>350000;this.scene.highDynamicRange=h>350000;}
  const scale=document.getElementById('worldScale');if(scale)scale.textContent=h>1000000?'PLANETARY · '+Math.round(h/1000).toLocaleString('en')+' km':h>1000?'REGIONAL · '+Math.round(h/1000)+' km':'LOCAL · '+Math.round(h)+' m';
 }
 updateMotion(){
  this.regional?.tick();
  if(this.scene.camera.positionCartographic.height<350000||!this.connectedScene?.motion||document.hidden||this.root.hidden||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const C=this.C,now=performance.now();
  for(const p of this.pulses??[]){const x=(now/4200+p.offset)%1*(p.pos.length-1),i=Math.floor(x);p.point.position=C.Cartesian3.lerp(p.pos[i],p.pos[i+1],x-i,new C.Cartesian3());}
  if(this.pulses?.length)this.schedule();
 }
 pick(position){
  const C=this.C,hit=this.scene.pick(position);
  if(hit?.id?.regionalLink&&this.regional?.inspectLink(hit.id.regionalLink))return;
  if(hit?.id?.regional&&this.regional?.inspect(hit.id.regional))return;
  if(hit?.id?.water){this.onWater?.(hit.id.water);return;}
  if(hit?.id?.event){this.onEvent?.(hit.id.event);return;}
  if(hit?.id?.place){this.onPlace?.(hit.id.place);return;}
  if(hit?.id?.territory){const t=this.connectedScene?.world.territories.get(hit.id.territory);if(t)this.onCountry(t.feature.properties);return;}
  const ray=this.scene.camera.getPickRay(position),point=ray&&this.scene.globe.pick(ray,this.scene);if(!point)return;
  const c=C.Cartographic.fromCartesian(point);const f=pickCountry(this.features,C.Math.toDegrees(c.longitude),C.Math.toDegrees(c.latitude));if(f)this.onCountry(f.properties);
 }
 stop(){if(this.stopped)return;this.stopped=true;this.regional?.close();document.documentElement.removeAttribute('data-city-view');this.city?.destroy();clearTimeout(this.waterTimer);this.events.abort();this.resize.disconnect();this.removeRender();this.removeCamera();this.handler.destroy();this.widget.destroy();}
}
