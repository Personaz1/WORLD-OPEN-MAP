"""Extract pinned Cesium browser distribution without npm lifecycle scripts."""
import base64, hashlib, json, tarfile, sys
from pathlib import Path, PurePosixPath
root=Path(__file__).resolve().parents[1]
src=Path(sys.argv[1])
integrity='Lvx3l9KRI6QiPf8E/lkL869a/JzfjOVNeTEtmaqPsOo2Z2jXKets8LrsASCP5D9NgiFa0MCKKOQYGSgbRzWN3g=='
assert base64.b64encode(hashlib.sha512(src.read_bytes()).digest()).decode()==integrity
out=root/'vendor/cesium'
out.mkdir(parents=True,exist_ok=True)
manifest={}
with tarfile.open(src) as z:
    for m in z.getmembers():
        if not m.isfile():continue
        prefix='package/Build/Cesium/'
        if m.name=='package/LICENSE.md': rel='LICENSE.md'
        elif m.name.startswith(prefix):
            rel=m.name[len(prefix):]
            if rel in ('index.js','index.cjs'):continue
        else:continue
        p=PurePosixPath(rel)
        assert not p.is_absolute() and '..' not in p.parts
        b=z.extractfile(m).read()
        dest=out.joinpath(*p.parts);dest.parent.mkdir(parents=True,exist_ok=True);dest.write_bytes(b)
        if rel!='LICENSE.md':manifest['vendor/cesium/'+rel]={'bytes':len(b),'sha256':hashlib.sha256(b).hexdigest()}
(root/'vendor/cesium-assets.json').write_text(json.dumps({'version':'1.148.1','npm_sha512':integrity,'assets':manifest},sort_keys=True,indent=2)+'\n')
print(len(manifest),sum(v['bytes'] for v in manifest.values()))
