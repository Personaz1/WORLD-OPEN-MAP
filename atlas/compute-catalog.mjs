import {validateComputeSeries} from './compute.mjs';

// Trusted, versioned allowlist. Digests bind the exact checked-in sample bytes.
export const CATALOG = Object.freeze({
  id:'compute-national-2026-12-07-v1',
  researchRevision:'8f27cd54c1abfc88f759e76dd22d65c414aea7ec',
  entries:Object.freeze([
    Object.freeze({code:'NLD',name:'Netherlands',file:'cbs-datacenter-annual.json',bytes:1830,sha256:'c7fe27ea621a0b4abbdb08d95b0d12d472f3e740b39221e84fb7b5cb29feb2c9'}),
    Object.freeze({code:'IRL',name:'Ireland',file:'cso-datacenter-selected.json',bytes:1113,sha256:'25b616f14991143f6cb08f8873420d9a121863d7520717cef98afc999ca7d5f7'})
  ])
});
async function readExact(response, expected) {
  if(!response.ok||!response.body)throw Error('Local sample unavailable');
  const reader=response.body.getReader(),bytes=new Uint8Array(expected);let offset=0;
  try {
    while(true){
      const {done,value}=await reader.read();if(done)break;
      if(offset+value.length>expected)throw Error('Sample size mismatch');
      bytes.set(value,offset);offset+=value.length;
    }
  }finally{await reader.cancel();reader.releaseLock();}
  if(offset!==expected)throw Error('Sample size mismatch');
  return bytes;
}
export async function loadComputeCatalog(fetcher=fetch) {
  const series=new Map();
  for(const entry of CATALOG.entries){
    const response=await fetcher(new URL('./samples/'+entry.file,import.meta.url),{redirect:'error'});
    const bytes=await readExact(response,entry.bytes);
    const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
    if(digest!==entry.sha256)throw Error('Sample checksum mismatch: '+entry.code);
    const s=validateComputeSeries(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes)));
    if(s.code!==entry.code)throw Error('Sample geography mismatch');
    series.set(s.code,s);
  }
  return {id:CATALOG.id,series};
}
// Association by unique map ISO3 only; no equivalence of territorial footprints.
export function territoryCompute(catalog, selected, boundaries){
  if(!selected)return {status:'no_selection'};
  if(!catalog)return {status:'unavailable'};
  const s=catalog.series.get(selected.iso3);
  if(!s)return {status:'no_sample'};
  const matches=(boundaries||[]).filter(f=>f.properties?.iso3===selected.iso3);
  if(matches.length!==1||matches[0].properties!==selected)return {status:'ambiguous_geography'};
  return {status:'code_match_only',series:s,latest:s.rows.at(-1),catalogId:catalog.id};
}
