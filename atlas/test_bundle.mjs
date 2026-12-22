import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {gzipSync} from 'node:zlib';
import {loadBundle} from './bundle.mjs';
const h=b=>createHash('sha256').update(b).digest('hex');
const canonical=o=>Array.isArray(o)?'['+o.map(canonical).join(',')+']':o&&typeof o==='object'?'{'+Object.keys(o).sort().map(k=>JSON.stringify(k)+':'+canonical(o[k])).join(',')+'}':JSON.stringify(o);
function fixture(v2=true,crosswalk={}) {
  const layers={}, bodies={}, desc={format:'civilization-os-research-static-v2',layers:{},crosswalk_sha256:h(canonical(crosswalk))};
  for (const name of ['boundaries','energy','airports','earthquakes','history']) {
    const ext=name==='energy'?'json':'geojson', body=Buffer.from(JSON.stringify(ext==='json'?{records:[{value:0}]}:{type:'FeatureCollection',features:[]})), gz=gzipSync(body);
    const filename=name+'.'+ext;
    layers[name]={sha256:h(body),gzip_sha256:h(gz),bytes:body.length,gzip_bytes:gz.length,records:ext==='json'?1:0};
    desc.layers[name]={media_type:ext==='json'?'application/json':'application/geo+json',plain_sha256:h(body),gzip_sha256:h(gz)};
    bodies[filename]=body; bodies[filename+'.gz']=gz;
  }
  const snapshot=v2?h(canonical(desc)):h(canonical(Object.fromEntries(Object.entries(layers).map(([k,v])=>[k,v.sha256])))+'\n').slice(0,22);
  const prefix=`snapshots/${snapshot}/`;
  for (const [name,entry] of Object.entries(layers)) {entry.path=prefix+name+(name==='energy'?'.json':'.geojson');entry.gzip_path=entry.path+'.gz';}
  bodies['crosswalk.json']=Buffer.from(canonical(crosswalk));
  const m={format:v2?desc.format:'civilization-os-research-static-v1',snapshot,not_public_install:true,layers,crosswalk:{path:prefix+'crosswalk.json',sha256:desc.crosswalk_sha256}};
  if(v2)m.content_descriptor=desc;
  const file=(path,bytes)=>({webkitRelativePath:'bundle/'+path,size:bytes.length,arrayBuffer:async()=>bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength)});
  const files=Object.entries(bodies).map(([name,body])=>file(prefix+name,body));
  return {m,files,withManifest:()=>[...files,file('manifest.json',Buffer.from(JSON.stringify(m)))]};
}
test('valid v1 retains zero',async()=>{const f=fixture(false);const [,d]=await loadBundle(f.withManifest());assert.equal(d.energy[0].value,0);});
test('valid v2',async()=>{const f=fixture();assert.equal((await loadBundle(f.withManifest()))[0].snapshot,f.m.snapshot);});
test('crosswalk changes v2 identity',async()=>{const a=fixture(),b=fixture(true,{revision:2});assert.notEqual(a.m.snapshot,b.m.snapshot);await loadBundle(b.withManifest());});
test('tampered descriptor rejected',async()=>{const f=fixture();f.m.content_descriptor.crosswalk_sha256='a'.repeat(64);await assert.rejects(loadBundle(f.withManifest()),/descriptor mismatch/);});
test('invalid v1 identity rejected',async()=>{const f=fixture(false);const old=f.m.snapshot,next='f'.repeat(22);f.m.snapshot=next;for(const e of Object.values(f.m.layers)){e.path=e.path.replace(old,next);e.gzip_path=e.gzip_path.replace(old,next);}f.m.crosswalk.path=f.m.crosswalk.path.replace(old,next);for(const file of f.files)file.webkitRelativePath=file.webkitRelativePath.replace(old,next);await assert.rejects(loadBundle(f.withManifest()),/Snapshot identity mismatch/);});
test('corrupt plain file rejected',async()=>{const f=fixture();const file=f.files.find(x=>x.webkitRelativePath.endsWith('/energy.json'));file.arrayBuffer=async()=>new Uint8Array(file.size).buffer;await assert.rejects(loadBundle(f.withManifest()),/Checksum mismatch/);});
test('missing gzip rejected for v2',async()=>{const f=fixture();await assert.rejects(loadBundle(f.withManifest().filter(x=>!x.webkitRelativePath.endsWith('/energy.json.gz'))),/Missing/);});
test('corrupt gzip rejected for v2',async()=>{const f=fixture();const file=f.files.find(x=>x.webkitRelativePath.endsWith('/energy.json.gz'));file.arrayBuffer=async()=>new Uint8Array(file.size).buffer;await assert.rejects(loadBundle(f.withManifest()),/Checksum mismatch/);});
test('duplicate path rejected',async()=>{const f=fixture();await assert.rejects(loadBundle([...f.withManifest(),f.files[0]]),/duplicate/);});
test('public marker rejected',async()=>{const f=fixture();f.m.not_public_install=false;await assert.rejects(loadBundle(f.withManifest()),/Unsupported/);});
test('missing layer rejected',async()=>{const f=fixture(false);await assert.rejects(loadBundle(f.withManifest().filter(x=>!x.webkitRelativePath.endsWith('/history.geojson'))),/Missing/);});
