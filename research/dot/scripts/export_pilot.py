"""Generate a local versioned integration bundle; never deploy or write outside --out."""
import argparse
import gzip
import json
from pathlib import Path
import re
from ingest_pilot import VERSION, digest, encode, save

LAYERS={"boundaries":"geojson","energy":"json","airports":"geojson","earthquakes":"geojson","history":"geojson"}

def export(cache, report, out):
    r=json.loads(report.read_bytes())
    if r.get("script_version")!=VERSION or set(r["sources"])!=set(LAYERS):
        raise ValueError("report not from the five-layer pilot")
    statuses={name:{k:s[k] for k in ("cache_status","fresh_at_check","manifest")} for name,s in r["sources"].items()}
    # Manifest and snapshot IDs intentionally separate immutable content from run freshness.
    bundle_id=digest(encode({k:v["manifest"]["normalized_sha256"] for k,v in statuses.items()}))[:22]
    out.mkdir(parents=True,exist_ok=True)
    artifact={}
    base=out/"snapshots"/bundle_id
    for name,filetype in LAYERS.items():
        m=statuses[name]["manifest"]; key=m["normalized_sha256"]
        if not re.fullmatch(r"[a-f0-9]{64}",key):
            raise ValueError("invalid digest")
        body=(cache/"objects"/(key+".json")).read_bytes()
        if digest(body)!=key:
            raise ValueError(f"{name}: damaged cached object")
        d=json.loads(body)
        values=d.get("features") if filetype=="geojson" else d.get("records")
        if not isinstance(values,list) or len(values)!=m["records"]:
            raise ValueError(f"{name}: invalid normalized record count")
        nm=name+"."+filetype
        comp=gzip.compress(body,compresslevel=6,mtime=0)
        save(base/nm,body)
        save(base/(nm+".gz"),comp)
        artifact[name]={"path":f"snapshots/{bundle_id}/{nm}","gzip_path":f"snapshots/{bundle_id}/{nm}.gz",
                        "sha256":key,"gzip_sha256":digest(comp),"records":m["records"],
                        "bytes":len(body),"gzip_bytes":len(comp),"source_url":m["source_url"],
                        "license":m["license"],"license_url":m["license_url"],"source_sha256":m["source_sha256"],
                        "cache_status":statuses[name]["cache_status"],"fresh_at_check":statuses[name]["fresh_at_check"],
                        "last_validated_epoch":m["validated_at_epoch"]}
    xref=encode(r["crosswalk"])
    save(base/"crosswalk.json",xref)
    result={"format":"civilization-os-research-static-v1","snapshot":bundle_id,
            "created_from_report_observed_utc":r["observed_at_utc"],"layers":artifact,
            "crosswalk":{"path":f"snapshots/{bundle_id}/crosswalk.json","sha256":digest(xref)},
            "not_public_install":True,"routing":"paths are relative to this manifest; for .gz provide Content-Encoding gzip on a host"}
    save(out/"manifest.json",encode(result))
    return result

if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__)
    for name in ("cache","report","out"):
        p.add_argument("--"+name,required=True,type=Path)
    a=p.parse_args()
    r=export(a.cache,a.report,a.out)
    print(r["snapshot"],len(r["layers"]),sum(v["gzip_bytes"] for v in r["layers"].values()))
