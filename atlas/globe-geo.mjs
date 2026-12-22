// Shared geographic helpers for the offline WebGL globe.
export function lonLatVector(lon,lat,r=1) {
  const a=lon*Math.PI/180,b=lat*Math.PI/180;
  return [r*Math.cos(b)*Math.cos(a),r*Math.sin(b),-r*Math.cos(b)*Math.sin(a)];
}
export function vectorLonLat(x,y,z) {
  return [Math.atan2(-z,x)*180/Math.PI,Math.atan2(y,Math.hypot(x,z))*180/Math.PI];
}
export function textureXY(lon,lat,w,h) {return [(lon+180)/360*w,(90-lat)/180*h];}
export function polygons(feature) {
  const g=feature?.geometry;
  return g?.type==='Polygon'?[g.coordinates]:g?.type==='MultiPolygon'?g.coordinates:[];
}
// Natural Earth splits dateline polygons. Deliberately retain its source rings,
// including Antarctica's polar closure, rather than invent a new topology.
export function containsRing(ring,lon,lat) {
  let inside=false;
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const [a,b]=ring[i],[c,d]=ring[j];
    if((b>lat)!==(d>lat)&&lon<(c-a)*(lat-b)/(d-b)+a)inside=!inside;
  }
  return inside;
}
export function containsFeature(feature,lon,lat) {
  return polygons(feature).some(poly=>poly.length&&containsRing(poly[0],lon,lat)&&!poly.slice(1).some(r=>containsRing(r,lon,lat)));
}
export function pickCountry(features,lon,lat) {
  const matches=features.filter(f=>containsFeature(f,lon,lat));
  return matches.length===1?matches[0]:null;
}
export function normalizeLegacyBoundaries(collection) {
  if(collection?.type!=='FeatureCollection'||!Array.isArray(collection.features))throw Error('Invalid local boundary collection');
  const code=(v,n)=>typeof v==='string'&&v.length===n&&/^[A-Z]+$/.test(v)?v:null;
  return collection.features.map(f=>{
    if(!polygons(f).length||f.properties?.NE_ID==null)throw Error('Invalid local boundary feature');
    const p=f.properties;
    return {type:'Feature',id:'ne:'+p.NE_ID,geometry:f.geometry,properties:{name:p.ADMIN||p.NAME||'Unnamed',iso2:code(p.ISO_A2,2),iso3:code(p.ISO_A3,3),publisher_adm0_a3:p.ADM0_A3??null,boundary_model:'Natural Earth 1:110m repository snapshot'}};
  });
}
