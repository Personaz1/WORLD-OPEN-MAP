// Read-only source rasters. Never derive fine-resolution hex data from coarse pixels.
import * as h3 from '../vendor/h3-js.mjs';
import {cameraBounds} from './strategy-world.mjs';
const PIN={bytes:2946097,sha256:'a93e7aa072399a0420334a3888a8f193620cc9a162676da009f0d270154a520c'};
const fail=(condition,message)=>{if(!condition)throw Error(message);};
const finite=v=>typeof v==='number'&&Number.isFinite(v);
const digest=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
export const TERRAIN_LAYERS=Object.freeze({
 elevation:Object.freeze({label:'Relief / bathymetry',step:0.25,width:1441,height:721,origin_lon:-180,origin_lat:-90,encoding:'i16le_south_to_north'}),
 vegetation:Object.freeze({label:'Natural vegetation · archival 1983',step:1,width:360,height:180,origin_lon:-179.5,origin_lat:-89.5,encoding:'u8_south_to_north'}),
 cultivation:Object.freeze({label:'Cultivation classes · archival 1983',step:1,width:360,height:180,origin_lon:-179.5,origin_lat:-89.5,encoding:'u8_south_to_north'})
});
const vegetationNames=Object.freeze([
 null,'Tropical evergreen rainforest','Tropical/subtropical seasonal evergreen broadleaf forest','Subtropical evergreen rainforest','Temperate/subpolar evergreen rainforest','Temperate seasonal evergreen broadleaf forest','Winter-rain sclerophyll forest','Tropical/subtropical evergreen needleleaf forest','Temperate/subpolar evergreen needleleaf forest','Tropical/subtropical drought-deciduous forest','Cold-deciduous forest with evergreens','Cold-deciduous forest without evergreens','Dry-climate forest/woodland','Evergreen sclerophyll woodland','Evergreen needleleaf woodland','Tropical/subtropical drought-deciduous woodland','Cold-deciduous woodland','Evergreen broadleaf shrubland','Evergreen needleleaf/microphyll shrubland','Drought-deciduous shrubland','Cold-deciduous alpine/subpolar shrubland','Dry-climate shrubland','Arctic/alpine tundra and moss bog','Grassland with 10–40% woody cover','Grassland with under 10% woody cover','Grassland with shrubs','Tall treeless grassland','Medium treeless grassland','Meadow/short treeless grassland','Forb formations','Desert','Ice','Cultivation'
]);
const cultivationPercent=Object.freeze([null,0,20,50,75,100]);
const maskColor='#263b48',missingColor='#77818b';
const elevationBands=[
 [-4000,'#142d50','Below −4,000 m'],[-1000,'#225272','−4,000 to −1,000 m'],[0,'#40849b','−1,000 to 0 m'],
 [250,'#649064','0 to 250 m'],[1000,'#a5a36d','250 to 1,000 m'],[2500,'#a47750','1,000 to 2,500 m'],[Infinity,'#ddd8c6','2,500 m and above']
];
const vegetationGroups=[
 [1,11,'#327249','Forest'],[12,16,'#73965c','Woodland'],[17,21,'#ad9b64','Shrubland'],[22,22,'#90aeba','Tundra'],
 [23,29,'#99b968','Grassland / forb'],[30,30,'#d7bd85','Desert'],[31,31,'#eef2ed','Ice'],[32,32,'#d19c50','Cultivation']
];
const cropColors=[null,'#697d65','#8ca66d','#b3bc66','#d3ac56','#e5c773'];
export function terrainLegend(key){
 fail(Object.hasOwn(TERRAIN_LAYERS,key),'Unknown terrain layer');
 const entries=key==='elevation'?elevationBands.map(([,color,label])=>({color,label})):
 key==='vegetation'?vegetationGroups.map(([, ,color,label])=>({color,label})):
 cultivationPercent.slice(1).map((p,i)=>({color:cropColors[i+1],label:p+'% cultivated (source class)'}));
 return key==='elevation'?entries:[...entries,{color:maskColor,label:'Source ocean / mask'},{color:missingColor,label:'Undefined'}];
}
export function terrainColor(key,value){
 fail(Object.hasOwn(TERRAIN_LAYERS,key),'Unknown terrain layer');
 if(value===null)return missingColor;
 if(key==='elevation')return elevationBands.find(([upper])=>value<upper||upper===Infinity)[1];
 if(value===254)return maskColor;
 if(value===255)return missingColor;
 if(key==='vegetation')return vegetationGroups.find(([lo,hi])=>value>=lo&&value<=hi)?.[2]??missingColor;
 return cropColors[value]??missingColor;
}
function decodeBytes(layer){
 fail(typeof layer.base64==='string'&&/^[A-Za-z0-9+/]+={0,2}$/.test(layer.base64),'Invalid raster encoding');
 let binary;try{binary=atob(layer.base64);}catch{throw Error('Invalid raster encoding');}
 const bytes=Uint8Array.from(binary,c=>c.charCodeAt(0));
 fail(bytes.length===layer.bytes,'Raster byte length mismatch');
 return bytes;
}
export async function decodeStrategyTerrain(doc){
 fail(doc?.schema==='civilization_os_strategy_terrain_v1','Invalid terrain schema');
 const layers={};
 for(const [key,spec] of Object.entries(TERRAIN_LAYERS)){
  const layer=doc[key];fail(layer&&Object.keys(spec).filter(k=>k!=='label').every(k=>layer[k]===spec[k]),'Invalid terrain grid');
  fail(typeof layer.attribution==='string'&&typeof layer.scope==='string'&&/^https:\/\//.test(layer.source_url)&&/^[a-f0-9]{64}$/.test(layer.source_sha256),'Missing terrain provenance');
  fail(key==='elevation'?layer.unit==='m'&&/^https:\/\/coastwatch\.pfeg\.noaa\.gov\//.test(layer.source_url):layer.ocean_mask===254&&layer.undefined===255&&layer.doi==='10.5065/6RCB-YJ96'&&layer.license_url==='https://creativecommons.org/licenses/by/4.0/'&&/^https:\/\/data\.giss\.nasa\.gov\/landuse\//.test(layer.source_url),'Invalid source metadata');
  const bytes=decodeBytes(layer);
  fail(bytes.length===spec.width*spec.height*(key==='elevation'?2:1)&&await digest(bytes)===layer.sha256,'Raster payload checksum mismatch');
  const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  const read=i=>key==='elevation'?view.getInt16(2*i,true):view.getUint8(i);
  if(key!=='elevation')for(let i=0;i<bytes.length;i++)fail((read(i)>=1&&read(i)<=(key==='vegetation'?32:5))||read(i)===254||read(i)===255,'Invalid category');
  else {
   let lo=Infinity,hi=-Infinity;
   for(let i=0;i<spec.width*spec.height;i++){const value=read(i);lo=Math.min(lo,value);hi=Math.max(hi,value);}
   fail(lo===layer.minimum&&hi===layer.maximum&&lo>=-12000&&hi<=10000,'Invalid elevation range');
  }
  const {base64,...metadata}=layer;
  layers[key]=Object.freeze({metadata:Object.freeze(metadata),read});
 }
 return Object.freeze(layers);
}
export async function loadStrategyTerrain(fetcher=fetch){
 const r=await fetcher(new URL('./samples/strategy-terrain.json',import.meta.url),{redirect:'error'});
 fail(r.ok&&r.body,'Terrain archive unavailable');
 const bytes=new Uint8Array(PIN.bytes);const reader=r.body.getReader();let offset=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;fail(offset+value.length<=bytes.length,'Terrain archive exceeds pin');bytes.set(value,offset);offset+=value.length;}}finally{await reader.cancel();reader.releaseLock();}
 fail(offset===PIN.bytes&&await digest(bytes)===PIN.sha256,'Terrain archive checksum mismatch');
 return decodeStrategyTerrain(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes)));
}
export function sampleTerrain(catalog,key,lon,lat){
 fail(Object.hasOwn(TERRAIN_LAYERS,key)&&finite(lon)&&lon>=-180&&lon<=180&&finite(lat)&&lat>=-90&&lat<=90,'Invalid terrain query');
 const layer=catalog?.[key];if(!layer)return null;
 const m=layer.metadata;
 const clamp=(n,max)=>Math.max(0,Math.min(max,n));
 // DEM uses nearest node; categorical rasters use the pixel containing the position.
 const x=clamp(key==='elevation'?Math.round((lon-m.origin_lon)/m.step):Math.floor((lon+180)/m.step),m.width-1);
 const y=clamp(key==='elevation'?Math.round((lat-m.origin_lat)/m.step):Math.floor((lat+90)/m.step),m.height-1);
 const raw=layer.read(y*m.width+x);
 const coordinate=[m.origin_lon+x*m.step,m.origin_lat+y*m.step];
 const status=key==='elevation'?'source_sample':raw===254?'source_ocean_or_mask':raw===255?'undefined':'source_class';
 const value=status==='source_ocean_or_mask'||status==='undefined'?null:raw;
 const label=key==='elevation'?raw+' m':status==='source_ocean_or_mask'?'Source ocean / mask':status==='undefined'?'Undefined':key==='vegetation'?vegetationNames[raw]:cultivationPercent[raw]+'% cultivated (source class '+raw+')';
 return Object.freeze({key,value,raw,label,status,coordinate:Object.freeze(coordinate),step:m.step,scope:m.scope,source_url:m.source_url,source_sha256:m.source_sha256,attribution:m.attribution,
  method:key==='elevation'?'nearest retained source node':'containing original 1° source pixel',unit:key==='elevation'?'m':key==='cultivation'?'categorical_percent_class':'class_code'});
}
export function describeTerrainCell(catalog,id){
 fail(h3.isValidCell(id)&&h3.getResolution(id)>=1&&h3.getResolution(id)<=6,'Invalid H3 cell');
 const [lat,lon]=h3.cellToLatLng(id),res=h3.getResolution(id);
 return Object.fromEntries(Object.keys(TERRAIN_LAYERS).map(key=>{
  const sample=sampleTerrain(catalog,key,lon,lat);
  return [key,sample?{...sample,center_inside_selected_hex:h3.latLngToCell(sample.coordinate[1],sample.coordinate[0],res)===id}:null];
 }));
}
// Render the original grid, not an interpolated land-cover classification.
// Pixel edges for DEM are half a source step around each retained node.
export function createTerrainRaster(doc,catalog,key){
 fail(Object.hasOwn(TERRAIN_LAYERS,key)&&catalog?.[key],'Terrain unavailable');
 const layer=catalog[key],m=layer.metadata,canvas=doc.createElement('canvas');
 canvas.width=m.width;canvas.height=m.height;
 const ctx=canvas.getContext('2d'),image=ctx.createImageData(m.width,m.height),colors=new Map();
 for(let i=0;i<m.width*m.height;i++){
  const y=Math.floor(i/m.width),x=i%m.width,v=layer.read((m.height-1-y)*m.width+x);
  const color=terrainColor(key,v);let rgb=colors.get(color);
  if(!rgb){rgb=[parseInt(color.slice(1,3),16),parseInt(color.slice(3,5),16),parseInt(color.slice(5,7),16)];colors.set(color,rgb);}
  image.data[4*i]=rgb[0];image.data[4*i+1]=rgb[1];image.data[4*i+2]=rgb[2];image.data[4*i+3]=255;
 }
 ctx.putImageData(image,0,0);
 return {canvas,west:m.origin_lon-m.step/2,north:m.origin_lat+(m.height-0.5)*m.step,step:m.step};
}
export function drawTerrainRaster(ctx,raster,camera,project){
 const b=cameraBounds(camera);if(!b)return false;
 const {west,east,south,north}=b,[x,y]=project([west,north]),[right,bottom]=project([east,south]);
 ctx.save();ctx.imageSmoothingEnabled=false;
 ctx.drawImage(raster.canvas,(west-raster.west)/raster.step,(raster.north-north)/raster.step,(east-west)/raster.step,(north-south)/raster.step,x,y,right-x,bottom-y);
 ctx.restore();return true;
}
