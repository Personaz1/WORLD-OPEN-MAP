// Read private research bundles without uploading or making network requests.
const kinds = {boundaries:'geojson', energy:'json', airports:'geojson', earthquakes:'geojson', history:'geojson'};
const V1 = 'civilization-os-research-static-v1', V2 = 'civilization-os-research-static-v2';
const limit = 32 * 1024 * 1024, hex = /^[a-f0-9]{64}$/;
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
function canonical(value) {
  if (Array.isArray(value)) return '[' + value.map(canonical).join(',') + ']';
  if (object(value)) return '{' + Object.keys(value).sort().map(key => JSON.stringify(key)+':'+canonical(value[key])).join(',') + '}';
  return JSON.stringify(value);
}
async function digest(bytes) {
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)), b=>b.toString(16).padStart(2,'0')).join('');
}
async function read(file, max, hash, size) {
  if (!file || file.size > max || (size !== undefined && (!Number.isSafeInteger(size) || size !== file.size))) throw Error('Missing, oversized or wrong-sized artifact');
  const bytes = await file.arrayBuffer();
  if (bytes.byteLength !== file.size || bytes.byteLength > max) throw Error('Artifact size changed');
  if (hash !== undefined && (!hex.test(hash) || await digest(bytes) !== hash)) throw Error('Checksum mismatch');
  return bytes;
}
const parse = bytes => JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
export async function loadBundle(files) {
  const paths = new Map();
  let root = null;
  for (const file of files) {
    const [folder,...parts] = file.webkitRelativePath.split('/');
    const path = parts.join('/');
    if (!folder || !path || parts.some(p=>!p||p==='.'||p==='..') || (root!==null && root!==folder) || paths.has(path)) throw Error('Invalid or duplicate bundle path');
    root = folder; paths.set(path,file);
  }
  const m = parse(await read(paths.get('manifest.json'),1024*1024));
  if (!object(m) || ![V1,V2].includes(m.format) || m.not_public_install !== true || typeof m.snapshot !== 'string' || !(m.format===V2?/^[a-f0-9]{64}$/:/^[a-f0-9]{22}$/).test(m.snapshot) || !object(m.layers) || Object.keys(m.layers).sort().join() !== Object.keys(kinds).sort().join()) throw Error('Unsupported research manifest');
  const out = {}, desc = {format:V2,layers:{},crosswalk_sha256:null}, prefix = `snapshots/${m.snapshot}/`;
  for (const [key,ext] of Object.entries(kinds)) {
    const entry = m.layers[key], path = prefix+key+'.'+ext;
    if (!object(entry) || entry.path !== path || typeof entry.sha256 !== 'string' || !hex.test(entry.sha256) || !Number.isSafeInteger(entry.bytes) || !Number.isSafeInteger(entry.records) || entry.records<0) throw Error(`Invalid artifact: ${key}`);
    const parsed = parse(await read(paths.get(path),limit,entry.sha256,entry.bytes));
    const records = ext==='geojson' ? parsed?.features : parsed?.records;
    if ((ext==='geojson' && parsed?.type!=='FeatureCollection') || !Array.isArray(records) || records.length!==entry.records) throw Error(`Invalid records: ${key}`);
    out[key] = records;
    if (m.format===V2) {
      if (entry.gzip_path!==path+'.gz' || typeof entry.gzip_sha256!=='string' || !hex.test(entry.gzip_sha256) || !Number.isSafeInteger(entry.gzip_bytes)) throw Error('Invalid gzip reference');
      await read(paths.get(entry.gzip_path),limit,entry.gzip_sha256,entry.gzip_bytes);
      desc.layers[key] = {media_type:ext==='geojson'?'application/geo+json':'application/json',plain_sha256:entry.sha256,gzip_sha256:entry.gzip_sha256};
    }
  }
  const path = prefix+'crosswalk.json';
  if (m.crosswalk?.path!==path || typeof m.crosswalk.sha256!=='string' || !hex.test(m.crosswalk.sha256)) throw Error('Invalid crosswalk reference');
  out.crosswalk = parse(await read(paths.get(path),limit,m.crosswalk.sha256));
  if (!object(out.crosswalk)) throw Error('Invalid crosswalk');
  const encode = s => new TextEncoder().encode(s);
  if (m.format===V2) {
    desc.crosswalk_sha256=m.crosswalk.sha256;
    if (canonical(m.content_descriptor)!==canonical(desc) || await digest(encode(canonical(desc)))!==m.snapshot) throw Error('Snapshot descriptor mismatch');
  } else {
    const hashes=Object.fromEntries(Object.entries(m.layers).map(([k,v])=>[k,v.sha256]));
    if ((await digest(encode(canonical(hashes)+'\n'))).slice(0,22)!==m.snapshot) throw Error('Snapshot identity mismatch');
  }
  return [m,out];
}
