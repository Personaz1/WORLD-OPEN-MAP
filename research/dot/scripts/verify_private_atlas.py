"""Read-only integrity check for a local private atlas v1 export."""
import argparse,gzip,hashlib,io,json,re
from pathlib import Path
from ingest_pilot import encode

FORMAT="civilization-os-research-static-v1"
KINDS={"boundaries":"geojson","energy":"json","airports":"geojson","earthquakes":"geojson","history":"geojson"}
LIMIT=32*1024*1024

def sha(b):return hashlib.sha256(b).hexdigest()

def under(root,relative):
    if not isinstance(relative,str) or not re.fullmatch(r"[a-zA-Z0-9._/-]+",relative) or relative.startswith("/") or ".." in relative.split("/"):
        raise ValueError("unsafe relative path")
    p=(root/relative).resolve()
    if not p.is_relative_to(root):raise ValueError("asset escapes bundle")
    return p

def read(p,limit=LIMIT):
    with p.open("rb") as f:b=f.read(limit+1)
    if not b or len(b)>limit:raise ValueError("invalid bounded file: "+p.name)
    return b

def verify(root):
    root=root.resolve(); mani=read(under(root,"manifest.json"),65536); m=json.loads(mani)
    if m.get("format")!=FORMAT or m.get("not_public_install") is not True:
        raise ValueError("expected private atlas v1 manifest")
    if set(m["layers"])!=set(KINDS):raise ValueError("unexpected layer set")
    key=sha(encode({k:v["sha256"] for k,v in m["layers"].items()}))[:22]
    if m["snapshot"]!=key:raise ValueError("v1 snapshot identity mismatch")
    stats={}
    for k,var in m["layers"].items():
        expected=f"snapshots/{key}/{k}.{KINDS[k]}"
        if (var.get("path"),var.get("gzip_path"))!=(expected,expected+".gz"):
            raise ValueError("unexpected canonical asset paths")
        a=read(under(root,expected)); z=read(under(root,expected+".gz"))
        if (len(a),len(z),sha(a),sha(z))!=(var["bytes"],var["gzip_bytes"],var["sha256"],var["gzip_sha256"]):
            raise ValueError("asset digest/size mismatch: "+k)
        with gzip.GzipFile(fileobj=io.BytesIO(z)) as f:plain=f.read(len(a)+1)
        if plain!=a:raise ValueError("gzip not exactly equal to plain asset: "+k)
        d=json.loads(a); values=d.get("records" if k=="energy" else "features")
        if not isinstance(values,list) or len(values)!=var["records"]:raise ValueError("record count mismatch")
        if not var.get("license_url") or not var.get("source_url"):raise ValueError("licence/provenance missing")
        stats[k]={"records":len(values),"plain_bytes":len(a),"gzip_bytes":len(z)}
    cross=m["crosswalk"]; cp=f"snapshots/{key}/crosswalk.json"
    if cross["path"]!=cp:raise ValueError("unexpected crosswalk path")
    data=read(under(root,cp))
    if sha(data)!=cross["sha256"]:raise ValueError("crosswalk digest mismatch")
    json.loads(data)
    return {"format":FORMAT,"snapshot":key,"manifest_sha256":sha(mani),"manifest_bytes":len(mani),
            "crosswalk_sha256":sha(data),"crosswalk_bytes":len(data),"layers":stats,
            "total_plain_layer_bytes":sum(v["plain_bytes"] for v in stats.values()),
            "total_gzip_layer_bytes":sum(v["gzip_bytes"] for v in stats.values())}

if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__);p.add_argument("--bundle",type=Path,required=True);a=p.parse_args()
    print(json.dumps(verify(a.bundle),ensure_ascii=False,indent=2,sort_keys=True))
