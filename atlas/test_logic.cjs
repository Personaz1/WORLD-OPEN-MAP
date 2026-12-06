const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),{webcrypto,createHash}=require('node:crypto');
const src=fs.readFileSync(__dirname+'/atlas.js','utf8');
const context=vm.createContext({document:{getElementById:()=>({getContext:()=>({})})},crypto:webcrypto,TextDecoder,console});
vm.runInContext(src.slice(0,src.indexOf('function draw()')).replace(/^import[^\n]*\n/,'')+'\nglobalThis.test={load,uniqueIndex};',context);
const {load,uniqueIndex}=context.test;
const id='a'.repeat(22), base=`snapshots/${id}/`,files=[];
function add(path,obj){const b=Buffer.from(JSON.stringify(obj));files.push({webkitRelativePath:'bundle/'+path,size:b.length,arrayBuffer:async()=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)});return {path,sha256:createHash('sha256').update(b).digest('hex'),bytes:b.length,records:(obj.features||obj.records||[]).length};}
const layers={};for(const k of ['boundaries','airports','earthquakes','history'])layers[k]=add(base+k+'.geojson',{type:'FeatureCollection',features:[]});layers.energy=add(base+'energy.json',{records:[{iso3:'ZZZ',value:0}]});
const m={format:'civilization-os-research-static-v1',snapshot:id,not_public_install:true,layers,crosswalk:add(base+'crosswalk.json',{})};
add('manifest.json',m);
(async()=>{const [,data]=await load(files);assert.equal(data.energy[0].value,0);console.log('PASS valid local manifest and zero');const bad=files.map(f=>({...f}));bad.find(f=>f.webkitRelativePath.endsWith('energy.json')).arrayBuffer=async()=>new Uint8Array([0]).buffer;await assert.rejects(load(bad),/Checksum mismatch/);console.log('PASS corrupted file rejected');await assert.rejects(load(files.filter(f=>!f.webkitRelativePath.endsWith('history.geojson'))),/Invalid artifact/);console.log('PASS missing layer rejected');assert.equal(uniqueIndex([{id:'A'},{id:'A'},{id:'B'}],'id').has('A'),false);assert.equal(uniqueIndex([{id:'A'},{id:'B'}],'id').size,2);console.log('PASS ambiguous codes excluded');})().catch(e=>{console.error(e);process.exitCode=1;});
