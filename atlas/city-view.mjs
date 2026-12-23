// Local-scale vector scene. No external requests until the user enables detailed Earth.
let engine;
async function load(){
 if(engine)return engine;
 const base=new URL('../vendor/maplibre/',import.meta.url);
 const css=document.createElement('link');css.rel='stylesheet';css.href=new URL('maplibre-gl.css',base);document.head.append(css);
 await new Promise((ok,fail)=>{const s=document.createElement('script');s.src=new URL('maplibre-gl.js',base);s.onload=ok;s.onerror=fail;document.head.append(s);});
 return engine=window.maplibregl;
}
const source='https://tiles.versatiles.org/tiles/osm-vector/{z}/{x}/{y}';
export function cityStyle(){
 const l=(id,layer,type,paint,extra={})=>({id,source:'streets','source-layer':layer,type,paint,...extra});
 return {version:8,sources:{streets:{type:'vector',tiles:[source],maxzoom:14,attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a> · <a href="https://versatiles.org/sources/">VersaTiles</a>'}},layers:[
 {id:'background',type:'background',paint:{'background-color':'#192e3c'}},
 l('land','land','fill',{'fill-color':'#c7d2c2'}),
 l('ocean','ocean','fill',{'fill-color':'#427d9e'}),
 l('water','water_polygons','fill',{'fill-color':'#5595b2'}),
 l('water-lines','water_lines','line',{'line-color':'#5595b2','line-width':1}),
 l('roads-base','streets','line',{'line-color':'#9ea9a4','line-width':['interpolate',['linear'],['zoom'],10,0.5,15,3,18,14]}),
 l('roads','streets','line',{'line-color':'#f2efe5','line-width':['interpolate',['linear'],['zoom'],10,0.25,15,2,18,11]}),
 l('building-footprints','buildings','fill',{'fill-color':'#9ca8a5','fill-outline-color':'#81908e'},{minzoom:13}),
 l('buildings-3d','buildings','fill-extrusion',{
 'fill-extrusion-color':['interpolate',['linear'],['to-number',['get','height'],0],0,'#b0b6aa',20,'#e8ddc4',70,'#b9d1d6',180,'#c7e0e5'],
 'fill-extrusion-height':['max',0,['to-number',['get','height'],0]],
 'fill-extrusion-base':['min',['max',0,['to-number',['get','height'],0]],['max',0,['to-number',['get','min_height'],0]]],
 'fill-extrusion-opacity':1},{minzoom:14,filter:['all',['has','height'],['>', ['to-number',['get','height'],0],0],['!=',['get','hide_3d'],true]]})
 ],light:{anchor:'viewport',color:'#fff4de',intensity:.65,position:[1.5,210,35]}};
}
export class CityView{
 constructor(root,status,onClose){this.root=root;this.status=status;this.onClose=onClose;this.token=0;}
 async open(center){
  const token=++this.token;this.root.hidden=false;this.root.dataset.buildings='0';this.status.textContent='Loading street geometry…';
  try{
   const M=await load();if(token!==this.token)return;
   if(this.map){this.map.remove();this.map=null;}
   this.map=new M.Map({container:this.root,style:cityStyle(),center,zoom:15.8,pitch:55,bearing:-18,maxZoom:19,minZoom:11,canvasContextAttributes:{antialias:true},attributionControl:true});
   const map=this.map;map.addControl(new M.NavigationControl({visualizePitch:true}),'top-right');
   map.on('error',()=>{if(token===this.token)this.status.textContent='Street tiles partially unavailable · zoom or return to globe';});
   map.on('idle',()=>{if(token!==this.token)return;const b=map.queryRenderedFeatures({layers:['buildings-3d']}).length;this.status.textContent='Street 3D · '+b+' visible building features · mapped / estimated heights';this.root.dataset.buildings=String(b);});
   map.on('load',()=>{if(token===this.token)this.status.textContent='Street map ready · loading building detail';});
  }catch{if(token===this.token){this.status.textContent='Street renderer unavailable';this.close();}}
 }
 close(){++this.token;const c=this.map?.getCenter();if(this.map){this.map.remove();this.map=null;}this.root.hidden=true;this.onClose(c?[c.lng,c.lat]:null);}
 zoom(factor){if(this.map)this.map.setZoom(this.map.getZoom()+(factor<1?1:-1));}
 destroy(){++this.token;this.map?.remove();this.map=null;this.root.hidden=true;}
}
