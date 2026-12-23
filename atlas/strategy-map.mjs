// Strategic tokens are graphical encodings of admitted annual territory totals.
// They are not settlements, facilities, geographic centroids or additive game resources.
import {polygons,containsFeature} from './globe-geo.mjs';
export const STRATEGY_METRICS=Object.freeze({
 population:Object.freeze({catalog:'population',field:'value',label:'Population',unit:'persons',glyph:'POP',color:'#82b8f5',scale:1e6}),
 economy:Object.freeze({catalog:'realGdp',field:'value',label:'Real GDP',unit:'constant 2015 USD',glyph:'GDP',color:'#e4c589',scale:1e9}),
 energy:Object.freeze({catalog:'electricity',field:'value',label:'Electricity generation',unit:'TWh',glyph:'PWR',color:'#79d9be',scale:1}),
 trade:Object.freeze({catalog:'trade',field:'balance',label:'Trade balance',unit:'current USD',glyph:'NET',color:'#b8a9f0',scale:1e9})
});
const anchors=new WeakMap();
export function territoryAnchor(feature){
 if(anchors.has(feature))return anchors.get(feature);
 // Find a wide interior horizontal segment on sampled latitudes, retaining holes.
 // Source dateline-split geometry is used unchanged; this is a label anchor only.
 let best=null,score=-1;
 for(const poly of polygons(feature)){
  const ring=poly[0];if(!ring?.length)continue;
  const ys=ring.map(p=>p[1]);const lo=Math.min(...ys),hi=Math.max(...ys);
  for(let j=1;j<=9;j++){
   const y=lo+(hi-lo)*j/10, xs=[];
   for(const r of poly)for(let i=0,k=r.length-1;i<r.length;k=i++){
    const [a,b]=r[i],[c,d]=r[k];if((b>y)!==(d>y))xs.push(a+(c-a)*(y-b)/(d-b));
   }
   xs.sort((a,b)=>a-b);
   for(let i=1;i<xs.length;i++){
    const width=xs[i]-xs[i-1],x=(xs[i]+xs[i-1])/2;
    if(width>score&&containsFeature(feature,x,y)){best=[x,y];score=width;}
   }
  }
 }
 anchors.set(feature,best);return best;
}
export function strategicTokens({boundaries,state,metric}){
 if(!Object.hasOwn(STRATEGY_METRICS,metric))throw Error('Unknown strategic metric');
 const spec=STRATEGY_METRICS[metric],join=state[spec.catalog],tokens=[];
 for(const feature of boundaries){
  const p=feature.properties,code=p?.iso3,anchor=territoryAnchor(feature);
  if(!anchor)continue;
  const row=join?.matched.get(code),raw=row?.[spec.field];
  const value=typeof raw==='number'&&Number.isFinite(raw)&&(metric==='trade'||raw>=0)?raw:null;
  const status=value===null?(join?.held.get(code)??'unavailable'):'present';
  tokens.push({feature,code:code??null,anchor,value,status,metric,year:state.year,unit:spec.unit,
   kind:value===null?'unavailable':metric==='population'?'publisher_estimate':metric==='trade'?'derived_difference':'publisher_reported',
   radius:value===null?14:Math.min(24,16+Math.log10(1+Math.abs(value)/spec.scale)*3)});
 }
 return tokens;
}
// Collision culling is presentation only. Prioritize selected territory then known totals.
export function layoutTokens(tokens,project,width,height,selected){
 const visible=[],ordered=[...tokens].sort((a,b)=>Number(b.feature.properties===selected)-Number(a.feature.properties===selected)
  ||Number(b.value!==null)-Number(a.value!==null)||Math.abs(b.value??0)-Math.abs(a.value??0)||String(a.code??'').localeCompare(String(b.code??'')));
 let culled=0;
 for(const t of ordered){
  const [x,y]=project(t.anchor),r=t.radius;
  if(!Number.isFinite(x)||!Number.isFinite(y)||x-r<0||x+r>width||y-r<0||y+r>height)continue;
  if(visible.some(v=>Math.abs(v.x-x)<v.radius+r+3&&Math.abs(v.y-y)<v.radius+r+3)){culled++;continue;}
  visible.push({...t,x,y});
 }
 return {visible,culled};
}
const compact=new Intl.NumberFormat('en',{notation:'compact',maximumFractionDigits:1});
export function drawStrategyTokens(ctx,tokens,project,width,height,selected,metric,provenance){
 const spec=STRATEGY_METRICS[metric],layout=layoutTokens(tokens,project,width,height,selected),hits=[];
 ctx.save();ctx.textAlign='center';ctx.textBaseline='middle';
 for(const t of layout.visible){
  const {x,y,radius:r}=t,path=new Path2D();
  for(let i=0;i<6;i++){const a=Math.PI/3*i-Math.PI/2,px=x+Math.cos(a)*r,py=y+Math.sin(a)*r;i?path.lineTo(px,py):path.moveTo(px,py);}
  path.closePath();
  const color=t.value===null?'#81929b':metric==='trade'&&t.value<0?'#ef978e':spec.color;
  ctx.fillStyle='#101e2b';ctx.fill(path);ctx.strokeStyle=t.feature.properties===selected?'#fff3c8':color;ctx.lineWidth=t.feature.properties===selected?2.5:1.5;ctx.stroke(path);
  ctx.fillStyle=color;ctx.font='bold 9px system-ui';ctx.fillText(spec.glyph,x,y-5);
  ctx.fillStyle='#eff5f5';ctx.font='10px system-ui';ctx.fillText(t.value===null?'?':compact.format(t.value),x,y+6);
  hits.push({path,country:t.feature.properties,detail:{name:t.feature.properties?.name,code:t.code,metric,year:t.year,value:t.value,unit:t.unit,status:t.status,kind:t.kind,provenance:provenance??null,note:'Territory total at graphical label anchor, not a local facility or settlement. Conditional publisher-code match.'}});
 }
 ctx.restore();return {...layout,hits};
}
