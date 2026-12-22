// Review-only candidate registry. Never a source of automatic identity joins.
const PIN={bytes:305660,sha256:'5ba7cf059366bd29fc805f502b0fc4ba504244c80c274d28318281ac87bfef85'};
const SOURCES={crosswalk:'35ebb6eb58c9a8cb0d3b3fad6aa9dee2d7a05fba',roster:'979c4ee832e2c0503f8e6d2769e1f6700e44c511',baci:'2194be5d9668278f86059c32f39b5e638ffec6b9',eurostat:'22e5d88958f1ad1125a7c5704cc8cfbb807b15da',ember:'7f084ae038a4e02fe74bf8ee1e49d34dd2437ea0'};
const NS={wdi:266,baci:226,eurostat:27,ember:224};
const KINDS={wdi:['publisher_economy','publisher_aggregate'],baci:['statistical_area'],eurostat:['reporting_area'],ember:['publisher_economy','publisher_aggregate']};
const STATUSES={candidate:646,unresolved:24,scope_mismatch:9,aggregate:64,ambiguous:0};
const GEOMETRY='natural_earth:v5.1.2:1:50m:sha256:3e458fc036ad0a66411f2c1e6cac49c5d7bfb81cb1123bc513b22511a2b7fdeb';
const check=(condition,message)=>{if(!condition)throw Error(message);};
const label=s=>typeof s==='string'&&s.trim().length>0;
const hint=s=>s===null||typeof s==='string';
export function decodeIdentityRegistry(doc){
  check(doc?.schema==='civilization_os_identity_registry_v1'&&doc.version==='2026-12-07.1'&&doc.reference_geometry===GEOMETRY&&doc.dot_commit==='8f27cd54c1abfc88f759e76dd22d65c414aea7ec'&&doc.policy==='review_only_no_identity_merge'&&doc.validity_semantics==='unknown_not_unbounded','Invalid identity registry metadata');
  check(Object.keys(doc.source_git_blobs||{}).length===5&&Object.entries(SOURCES).every(([k,v])=>doc.source_git_blobs[k]===v),'Invalid identity source pins');
  check(Array.isArray(doc.nodes)&&doc.nodes.length===743&&Array.isArray(doc.links)&&doc.links.length===743&&Object.keys(doc.anchors||{}).length===242,'Invalid registry coverage');
  const anchors=new Map(),nodes=new Map(),links=new Map(),byAnchor=new Map(),counts={wdi:0,baci:0,eurostat:0,ember:0},statuses={candidate:0,unresolved:0,scope_mismatch:0,aggregate:0,ambiguous:0};
  for(const [id,a] of Object.entries(doc.anchors)){
    check(/^ne:\d+$/.test(id)&&label(a.label)&&['state_in_publisher_model','territory_or_dependency','disputed_or_indeterminate_entity'].includes(a.kind)&&hint(a.iso2)&&hint(a.iso3),'Invalid reference anchor');
    anchors.set(id,Object.freeze({id,...a}));byAnchor.set(id,[]);
  }
  for(const n of doc.nodes){
    check(Object.hasOwn(NS,n.namespace)&&KINDS[n.namespace].includes(n.kind)&&label(n.code)&&label(n.label)&&n.id===n.namespace+':'+n.code&&!nodes.has(n.id)&&hint(n.iso2)&&hint(n.iso3),'Invalid source node');
    nodes.set(n.id,Object.freeze({...n}));counts[n.namespace]++;
  }
  for(const l of doc.links){
    const n=nodes.get(l.node);
    check(n&&!links.has(l.node)&&Object.hasOwn(STATUSES,l.status)&&l.join_allowed===false&&l.valid_from===null&&l.valid_to===null&&label(l.reason)&&['strict_reference_fields','dot_energy_crosswalk'].includes(l.method),'Invalid candidate policy');
    check(Array.isArray(l.candidates)&&new Set(l.candidates).size===l.candidates.length&&l.candidates.every(id=>anchors.has(id)),'Invalid candidate references');
    check(l.status!=='candidate'||l.candidates.length===1,'Nonunique candidate');
    check((n.kind==='publisher_aggregate')===(l.status==='aggregate')&&(l.status!=='aggregate'||!l.candidates.length),'Invalid aggregate mapping');
    const entry=Object.freeze({...l,candidates:Object.freeze([...l.candidates])});
    links.set(l.node,entry);statuses[l.status]++;
    for(const id of l.candidates)byAnchor.get(id).push(l.node);
  }
  check(Object.entries(NS).every(([k,v])=>counts[k]===v)&&Object.entries(STATUSES).every(([k,v])=>statuses[k]===v),'Invalid registry counts');
  const inspect=id=>{
    const n=nodes.get(id),l=links.get(id);if(!n||!l)return null;
    return {node:n,review:l,anchors:l.candidates.map(key=>anchors.get(key)),peerCandidates:l.candidates.flatMap(key=>byAnchor.get(key).filter(peer=>peer!==id).map(peer=>({anchor:key,node:nodes.get(peer),status:links.get(peer).status,join_allowed:false})))};
  };
  return Object.freeze({version:doc.version,geometry:GEOMETRY,sourcePins:Object.freeze({...SOURCES}),counts:Object.freeze(counts),statuses:Object.freeze(statuses),inspect,
    list({namespace='all',status='all'}={}){check(namespace==='all'||Object.hasOwn(NS,namespace),'Unknown identity namespace');check(status==='all'||Object.hasOwn(STATUSES,status),'Unknown review status');return [...nodes.values()].filter(n=>(namespace==='all'||n.namespace===namespace)&&(status==='all'||links.get(n.id).status===status)).sort((a,b)=>a.label.localeCompare(b.label)||a.id.localeCompare(b.id));},
    // No API returns a resolved identity or authorizes a join.
    canJoin(){return false;}
  });
}
export async function loadIdentityRegistry(fetcher=fetch){
  const r=await fetcher(new URL('./samples/identity-registry.json',import.meta.url),{redirect:'error'});
  check(r.ok&&r.body,'Identity registry unavailable');
  const reader=r.body.getReader(),bytes=new Uint8Array(PIN.bytes);let offset=0;
  try{while(true){const {done,value}=await reader.read();if(done)break;check(offset+value.length<=bytes.length,'Identity registry size mismatch');bytes.set(value,offset);offset+=value.length;}}finally{await reader.cancel();reader.releaseLock();}
  check(offset===PIN.bytes,'Identity registry size mismatch');
  const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
  check(hash===PIN.sha256,'Identity registry checksum mismatch');
  return decodeIdentityRegistry(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes)));
}
