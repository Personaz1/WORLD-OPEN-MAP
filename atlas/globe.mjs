import {flowAppearance} from './world-story.mjs';
import {visibleWater} from './water-reference.mjs';
import {createTerrainRaster} from './strategy-terrain.mjs';
import {visibleCells,cellEdges} from './strategy-world.mjs';
import {mineralColor} from './mineral-map.mjs';
import {isResourceView,resourceColor} from './resources.mjs';
import {scenarioMapColor} from './scenario-map.mjs';
import {isTradeView,tradeColor} from './wdi-trade.mjs';
import {isElectricityView,electricityViewColor} from './ember-yearly.mjs';
import {realGdpColor} from './real-gdp-reference.mjs';
import {gdpColor} from './gdp-reference.mjs';
import {populationColor} from './population-map.mjs';
import {modelSkillColor} from './model-skill-map.mjs';
import * as THREE from '../vendor/three.module.js';
import {lonLatVector, vectorLonLat, textureXY, polygons, pickCountry} from './globe-geo.mjs';

// A genuine 3D sphere; geographic raster is generated from local GeoJSON,
// not from an external basemap. Pointer controls redraw on demand.
export class GlobeView {
  constructor(canvas,onCountry) {
    this.canvas=canvas;this.onCountry=onCountry;this.lon=12;this.lat=22;this.distance=3.1;
    this.features=[];this.drag=null;this.frame=0;this.overlays=[];this.stopped=false;this.events=new AbortController();
    this.renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false});
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
    this.scene=new THREE.Scene();this.scene.background=new THREE.Color(0x07121d);
    this.camera=new THREE.PerspectiveCamera(42,1,.05,30);
    this.scene.add(new THREE.AmbientLight(0xffffff,1.8));
    const light=new THREE.DirectionalLight(0xcbe4ff,2.0);light.position.set(3,4,5);this.scene.add(light);
    this.textureCanvas=document.createElement('canvas');
    this.textureCanvas.width=Math.min(4096,this.renderer.capabilities.maxTextureSize);
    this.textureCanvas.height=this.textureCanvas.width/2;
    this.texture=new THREE.CanvasTexture(this.textureCanvas);this.texture.colorSpace=THREE.SRGBColorSpace;
    this.earth=new THREE.Mesh(new THREE.SphereGeometry(1,96,64),new THREE.MeshPhongMaterial({map:this.texture,shininess:12,emissive:0x09121d,emissiveIntensity:.35}));
    this.scene.add(this.earth);
    const rim=new THREE.Mesh(new THREE.SphereGeometry(1.014,64,48),new THREE.ShaderMaterial({
      vertexShader:'varying vec3 n; varying vec3 v; void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}',
      fragmentShader:'varying vec3 n; varying vec3 v; void main(){float a=pow(1.-max(dot(normalize(n),normalize(v)),0.),3.);gl_FragColor=vec4(.25,.68,.85,a*.52);}',
      transparent:true,depthWrite:false,blending:THREE.AdditiveBlending
    }));this.scene.add(rim);
    this.points=new THREE.Group();this.scene.add(this.points);this.links=new THREE.Group();this.scene.add(this.links);
    this.connected=new THREE.Group();this.scene.add(this.connected);this.connectedScene=null;this.pulses=[];this.placeGroups=[];this.surfaceCache=new Map();
    this.ray=new THREE.Raycaster();
    this.bind();this.setWorld([],new Map(),null,false,[]);this.render();
    // Optional presentation imagery: the already bundled reference image, no network source.
    if(document.documentElement.dataset.presentation){
      const image=new Image();image.onload=()=>{if(!this.stopped){this.referenceImage=image;if(this.lastWorld)this.setWorld(...this.lastWorld);}};
      image.src=new URL('../vendor/earth.jpg',import.meta.url).href;
    }
  }
  bind(){
    const c=this.canvas,listen=(type,fn,options={})=>c.addEventListener(type,fn,{...options,signal:this.events.signal});
    listen('pointerdown',e=>{this.drag={x:e.clientX,y:e.clientY,moved:0};c.setPointerCapture(e.pointerId);});
    listen('pointermove',e=>{if(!this.drag)return;const d=this.drag,dx=e.clientX-d.x,dy=e.clientY-d.y;
      d.x=e.clientX;d.y=e.clientY;d.moved+=Math.abs(dx)+Math.abs(dy);
      this.lon=((this.lon-dx*.35+180)%360+360)%360-180;this.lat=Math.max(-85,Math.min(85,this.lat+dy*.35));this.schedule();});
    listen('pointerup',e=>{const d=this.drag;this.drag=null;if(d&&d.moved<5)this.pick(e);});
    listen('pointercancel',()=>{this.drag=null;});
    listen('wheel',e=>{e.preventDefault();this.distance=Math.max(1.35,Math.min(7,this.distance*Math.exp(e.deltaY*.001)));this.schedule();},{passive:false});
    document.addEventListener('visibilitychange',()=>this.schedule(),{signal:this.events.signal});
    this.resize=new ResizeObserver(()=>this.schedule());this.resize.observe(c);
  }
  stop(){
    if(this.stopped)return;this.stopped=true;this.drag=null;
    if(this.frame)cancelAnimationFrame(this.frame);this.frame=0;
    this.events.abort();this.resize.disconnect();
    this.scene.traverse(obj=>{obj.geometry?.dispose();if(Array.isArray(obj.material))obj.material.forEach(m=>m.dispose());else obj.material?.dispose();});
    this.texture.dispose();this.renderer.dispose();
  }
  zoomBy(factor){if(this.stopped)return;this.distance=Math.max(1.35,Math.min(7,this.distance*factor));this.schedule();}
  reset(){if(this.stopped)return;this.lon=12;this.lat=22;this.distance=3.1;this.schedule();}
  setWorld(features,energy,selected,energyMode,overlays,flow=null,connected=null){
    if(this.stopped)return;
    this.features=features;
    if(document.documentElement.dataset.presentation)this.lastWorld=[features,energy,selected,energyMode,overlays,flow,connected];
    const c=this.textureCanvas,g=c.getContext('2d'),w=c.width,h=c.height;
    g.fillStyle='#15394b';g.fillRect(0,0,w,h);
    const physical=connected?.terrain&&connected.surface!=='reference'&&connected.terrain[connected.surface];
    const imagery=!energyMode&&this.referenceImage;
    if(physical){
      const key=connected.surface;if(!this.surfaceCache.has(key))this.surfaceCache.set(key,createTerrainRaster(document,connected.terrain,key));
      const r=this.surfaceCache.get(key),src=r.canvas;
      g.save();g.imageSmoothingEnabled=false;
      g.drawImage(src,(-180-r.west)/r.step,(r.north-90)/r.step,360/r.step,180/r.step,0,0,w,h);
      g.restore();
    }
    if(imagery&&!physical){g.drawImage(imagery,0,0,w,h);g.fillStyle='rgba(10,31,43,.13)';g.fillRect(0,0,w,h);}
    g.strokeStyle='#234d5d';g.lineWidth=.8;
    for(let lon=-150;lon<180;lon+=30){const [x]=textureXY(lon,0,w,h);g.beginPath();g.moveTo(x,0);g.lineTo(x,h);g.stroke();}
    for(let lat=-60;lat<=60;lat+=30){const [,y]=textureXY(0,lat,w,h);g.beginPath();g.moveTo(0,y);g.lineTo(w,y);g.stroke();}
    const mineralMode=energyMode?.kind==='minerals',mineralMax=mineralMode?energyMode.max:0;
    for(const f of features){
      const p=f.properties,r=energy.get(p.iso3),v=r?.value;
      g.fillStyle=energyMode==='model-skill'?modelSkillColor(v):typeof energyMode==='string'&&energyMode.startsWith('scenario:')?scenarioMapColor(v,energyMode.slice(9)):mineralMode?mineralColor(r,mineralMax):selected===p?'#d9b879':isResourceView(energyMode)?resourceColor(v,energyMode):isTradeView(energyMode)?tradeColor(v,energyMode):isElectricityView(energyMode)?electricityViewColor(v,energyMode):energyMode==='real-gdp'?realGdpColor(v):energyMode==='gdp'?gdpColor(v):energyMode==='population'?populationColor(v):energyMode?(Number.isFinite(v)?'hsl(165 52% '+(26+Math.min(45,Math.log10(1+v)*12))+'%)':'#53636a'):'#527e70';
      g.strokeStyle=selected===p?'#ffe9b0':'#a0bcb2';g.lineWidth=selected===p?3:1.05;
      g.beginPath();
      for(const poly of polygons(f))for(const ring of poly){ring.forEach(([lon,lat],i)=>{const [x,y]=textureXY(lon,lat,w,h);i?g.lineTo(x,y):g.moveTo(x,y);});g.closePath();}
      if(imagery||physical)g.globalAlpha=selected===p?.52:physical?.06:.18;
      g.fill('evenodd');g.globalAlpha=1;g.stroke();
    }
    this.texture.needsUpdate=true;
    for(const obj of [...this.points.children]){this.points.remove(obj);obj.geometry.dispose();obj.material.dispose();}
    for(const {key,features:rows} of overlays){
      const coords=[];
      for(const f of rows){const p=f.geometry?.coordinates;if(f.geometry?.type!=='Point'||!Array.isArray(p)||p.length<2||!p.slice(0,2).every(Number.isFinite)||Math.abs(p[0])>180||Math.abs(p[1])>90)continue;coords.push(...lonLatVector(p[0],p[1],1.008));}
      const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(coords,3));
      const material=new THREE.PointsMaterial({color:{airports:0x83d8ff,earthquakes:0xff9d71,history:0xf5d58c}[key],size:key==='history'?.009:.016,transparent:true,opacity:.85,sizeAttenuation:true,depthWrite:false});
      this.points.add(new THREE.Points(geometry,material));
    }
    this.setFlow(flow);this.schedule();
  }
  setFlow(flow){
    if(this.stopped)return;
    for(const obj of [...this.links.children]){this.links.remove(obj);obj.geometry.dispose();obj.material.dispose();}
    if(!flow)return;
    const start=new THREE.Vector3(...lonLatVector(...flow.start)),end=new THREE.Vector3(...lonLatVector(...flow.end));
    const points=[];
    for(let i=0;i<=48;i++){const t=i/48;points.push(start.clone().lerp(end,t).normalize().multiplyScalar(1.015+.11*Math.sin(Math.PI*t)));}
    const color=flow.mode==='cbpf'?0xffd18a:0x91e2ee;
    const tube=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),48,.005,6,false);
    this.links.add(new THREE.Mesh(tube,new THREE.MeshBasicMaterial({color})));
    const tip=new THREE.Mesh(new THREE.ConeGeometry(.016,.047,12),new THREE.MeshBasicMaterial({color}));
    const target=points.at(-1),tangent=target.clone().sub(points.at(-3)).normalize();
    tip.position.copy(target.clone().addScaledVector(tangent,-.012));
    tip.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),tangent);this.links.add(tip);
  }
  focus(xy){if(!xy)return;this.lon=xy[0];this.lat=Math.max(-85,Math.min(85,xy[1]));this.schedule();}
  setConnected(scene,onPlace,onEvent){
    if(this.stopped||this.connectedScene===scene)return;
    this.connectedScene=scene;this.onPlace=onPlace;this.onEvent=onEvent;
    for(const obj of [...this.connected.children]){this.connected.remove(obj);obj.geometry.dispose();obj.material.dispose();}
    this.pulses=[];this.placeGroups=[];
    if(!scene){this.schedule();return;}
    if(scene.grid){
      const coords=[];
      for(const id of visibleCells({width:980,height:600,scale:1,pan:[0,0]}).cells)
        for(const [a,b] of cellEdges(id)){
          // Short segments follow the sphere, rather than clipping into it.
          const x=new THREE.Vector3(...lonLatVector(...a)),y=new THREE.Vector3(...lonLatVector(...b));
          for(let j=0;j<4;j++)for(const t of [j/4,(j+1)/4])coords.push(...x.clone().lerp(y,t).normalize().multiplyScalar(1.004).toArray());
        }
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(coords,3));
      this.connected.add(new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:0x9fded6,transparent:true,opacity:.23,depthWrite:false})));
    }
    for(const kind of ['city','airport','port','deposit'])for(let tier=0;tier<=2;tier++){
      const rows=scene.objects.filter(p=>p.kind===kind&&p.tier===tier&&p.id!==scene.objectId);
      const coords=rows.flatMap(p=>lonLatVector(p.lon,p.lat,1.012));
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(coords,3));
      const points=new THREE.Points(g,new THREE.PointsMaterial({color:{city:0xffe6b1,airport:0x8bcfff,port:0x69e1c4,deposit:0xd6a5ff}[kind],size:tier===0?.011:.006,transparent:true,opacity:tier===0?.9:.7,depthWrite:false}));
      this.connected.add(points);this.placeGroups.push({points,tier,kind});
    }
    if(scene.liveEvents?.length){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(scene.liveEvents.flatMap(p=>lonLatVector(p.lon,p.lat,1.016)),3));this.connected.add(new THREE.Points(g,new THREE.PointsMaterial({color:0xff7357,size:.016,opacity:.95,transparent:true,depthWrite:false})));}
    if(scene.water?.catalog){const coords={river:[],lake:[]};for(const p of visibleWater(scene.water.catalog,{...scene.water,maxZoom:2.1,vertexBudget:65000}))for(const part of p.parts)for(let i=1;i<part.length;i++)coords[p.kind].push(...lonLatVector(...part[i-1],1.006),...lonLatVector(...part[i],1.006));for(const [kind,v] of Object.entries(coords)){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));this.connected.add(new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:kind==='lake'?0x71d4ee:0x5da7e6,transparent:true,opacity:.8,depthWrite:false})));}}
    // Radial bars encode territory totals independently of every other layer.
    // Small angular offsets are cartographic symbol placement, not local observations.
    const symbols=scene.symbols??[];
    for(const key of new Set(symbols.map(s=>s.key))){
      const rows=symbols.filter(s=>s.key===key);if(!rows.length)continue;
      const mineral=key==='minerals',geometry=mineral?new THREE.OctahedronGeometry(.012):new THREE.BoxGeometry(1,1,1);
      const meshes=new THREE.InstancedMesh(geometry,new THREE.MeshBasicMaterial({color:rows[0].color,transparent:true,opacity:.85}),rows.length);
      const temp=new THREE.Object3D();
      rows.forEach((s,i)=>{
        const [lon,lat]=s.anchor,shift=s.offset*.75/Math.max(.35,Math.cos(lat*Math.PI/180));
        const normal=new THREE.Vector3(...lonLatVector(lon+shift,lat));
        temp.position.copy(normal).multiplyScalar(1.02+s.height/2);
        temp.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),normal);
        temp.scale.set(mineral?1:.008,mineral?1:s.height,mineral?1:.008);
        temp.updateMatrix();meshes.setMatrixAt(i,temp.matrix);
      });
      meshes.instanceMatrix.needsUpdate=true;meshes.computeBoundingSphere();this.connected.add(meshes);
    }
    for(const e of scene.edges){
      const value=e.modeled?.modeled??(e.kind==='merchandise'?e.measures.value:e.measures.exporter);
      const a=new THREE.Vector3(...lonLatVector(...e.start)),b=new THREE.Vector3(...lonLatVector(...e.end));
      const points=[];
      for(let j=0;j<=48;j++){
        const t=j/48,v=a.clone().lerp(b,t);if(v.lengthSq()<1e-10)v.set(0,1,0);
        points.push(v.normalize().multiplyScalar(1.016+.22*Math.sin(Math.PI*t)*Math.min(1,a.distanceTo(b))));
      }
      const curve=new THREE.CatmullRomCurve3(points);
      const appearance=flowAppearance(e),color=appearance.color;
      const line=new THREE.Line(new THREE.BufferGeometry().setFromPoints(points),new THREE.LineBasicMaterial({color,transparent:true,opacity:value===0?.28:appearance.opacity,depthWrite:false}));
      this.connected.add(line);
      if(value>0){
        const dot=new THREE.Mesh(new THREE.SphereGeometry(.012,8,6),new THREE.MeshBasicMaterial({color}));
        dot.position.copy(curve.getPoint(0));this.connected.add(dot);
        this.pulses.push({dot,curve,offset:this.pulses.length*.137});
      }
    }
    if(scene.objectId){const p=scene.objects.find(p=>p.id===scene.objectId);if(p){const marker=new THREE.Mesh(new THREE.SphereGeometry(.022,12,8),new THREE.MeshBasicMaterial({color:0xffedb5}));marker.position.set(...lonLatVector(p.lon,p.lat,1.025));this.connected.add(marker);}}
    this.schedule();
  }
  schedule(){if(!this.stopped&&!this.frame)this.frame=requestAnimationFrame(now=>{this.frame=0;this.render(now);});}
  render(now=performance.now()){
    if(this.stopped)return;
    const c=this.canvas,w=c.clientWidth,h=c.clientHeight;if(!w||!h)return;
    if(this.connectedScene?.motion&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches)for(const p of this.pulses)p.dot.position.copy(p.curve.getPoint((now/4200+p.offset)%1));
    for(const g of this.placeGroups)g.points.visible=g.tier<= (this.distance<1.8?2:this.distance<2.8||g.kind!=='city'?1:0);
    if(this.lastWidth!==w||this.lastHeight!==h){this.renderer.setSize(w,h,false);this.lastWidth=w;this.lastHeight=h;}this.camera.aspect=w/h;
    this.camera.position.set(...lonLatVector(this.lon,this.lat,this.distance));this.camera.lookAt(0,0,0);this.camera.updateProjectionMatrix();this.renderer.render(this.scene,this.camera);
    if(this.connectedScene?.motion&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches&&this.pulses.length&&!document.hidden&&!this.canvas.hidden)this.schedule();
  }
  pick(event){
    if(this.stopped)return;
    const rect=this.canvas.getBoundingClientRect();
    this.ray.setFromCamera(new THREE.Vector2((event.clientX-rect.left)/rect.width*2-1,-(event.clientY-rect.top)/rect.height*2+1),this.camera);
    const hit=this.ray.intersectObject(this.earth,false)[0];if(!hit)return;
    const [lon,lat]=vectorLonLat(hit.point.x,hit.point.y,hit.point.z);
    if(this.connectedScene&&this.onPlace){
      const v=hit.point.clone().normalize(),threshold=.016*this.distance;
      let best=null,dist=threshold;
      for(const p of this.connectedScene.liveEvents??[]){const d=v.distanceTo(new THREE.Vector3(...lonLatVector(p.lon,p.lat)));if(d<dist){best=p;dist=d;}}
      if(best){this.onEvent?.(best.id);return;}
      for(const p of this.connectedScene.objects){if(p.id!==this.connectedScene.objectId&&p.tier>(this.distance<1.8?2:this.distance<2.8||p.kind!=='city'?1:0))continue;const d=v.distanceTo(new THREE.Vector3(...lonLatVector(p.lon,p.lat)));if(d<dist){best=p;dist=d;}}
      if(best){this.onPlace(best.id);return;}
    }
    const f=pickCountry(this.features,lon,lat);if(f)this.onCountry(f.properties);
  }
}
