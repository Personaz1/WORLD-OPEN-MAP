"""Research-only ingest pilot. No account keys, third-party packages, or app changes."""
import argparse
import concurrent.futures
import csv
import datetime as dt
import gzip
import hashlib
import io
import json
import math
import os
from pathlib import Path
import re
import tempfile
import time
import urllib.error
import urllib.parse
import urllib.request

VERSION = "pilot-1"
YEAR = 2024
PROVIDERS = {
    "boundaries": ("https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_110m_admin_0_countries.geojson", 604800, 2000000, "Public domain", "https://www.naturalearthdata.com/about/terms-of-use/"),
    "energy": ("https://files.ember-energy.org/public-downloads/generation/outputs/release_generation_yearly_global.csv", 86400, 30000000, "CC BY 4.0", "https://ember-energy.org/creative-commons/"),
    "airports": ("https://davidmegginson.github.io/ourairports-data/airports.csv", 86400, 25000000, "Public domain", "https://ourairports.com/data/"),
    "earthquakes": ("https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/all_day.geojson", 180, 4000000, "USGS public domain unless otherwise indicated", "https://www.usgs.gov/information-policies-and-instructions/copyrights-and-credits"),
    "history": ("https://atlantides.org/downloads/pleiades/dumps/pleiades-places-latest.csv.gz", 86400, 20000000, "CC BY 3.0", "https://pleiades.stoa.org/help/using-pleiades-data"),
}

def iso(v, length):
    return v if isinstance(v, str) and re.fullmatch(r"[A-Z]{"+str(length)+"}", v) else None

def num(v):
    try:
        n = float(v)
        return n if math.isfinite(n) else None
    except (ValueError, TypeError):
        return None

def point(lon, lat):
    return [lon,lat] if lon is not None and lat is not None and -180 <= lon <= 180 and -90 <= lat <= 90 else None

def cols(raw):
    return csv.DictReader(io.TextIOWrapper(io.BytesIO(raw), encoding="utf-8-sig", newline=""))

def fc(raw):
    x=json.loads(raw)
    if x.get("type")!="FeatureCollection" or not isinstance(x.get("features"),list):
        raise ValueError("not a FeatureCollection")
    return x["features"]

def boundaries(raw):
    out=[]
    for r in fc(raw):
        p=r["properties"]; g=r["geometry"]
        if g["type"] not in ("Polygon","MultiPolygon") or not g["coordinates"]:
            raise ValueError("unexpected Natural Earth geometry")
        ident=p["NE_ID"]
        if type(ident) not in (int,str):
            raise ValueError("invalid publisher key")
        out.append({"type":"Feature","id":f"ne:{ident}","geometry":g,"properties":{
            "name":p["ADMIN"],"iso2":iso(p.get("ISO_A2"),2),"iso3":iso(p.get("ISO_A3"),3),
            "publisher_adm0_a3":p.get("ADM0_A3"),"boundary_model":"Natural Earth 1:110m de facto",
            "source_feature_class":p.get("featurecla")}})
    return out, {"selected":len(out),"missing_iso_pair":sum(not r["properties"]["iso2"] or not r["properties"]["iso3"] for r in out)}

def energy(raw):
    out=[]; seen=0; invalid=0
    for r in cols(raw):
        seen+=1
        if r["Area type"]!="Country or economy" or r["Year"]!=str(YEAR) or r["Electricity source"]!="Total generation":
            continue
        cc=iso(r["ISO 3 code"],3); val=num(r["Generation (TWh)"])
        if not cc or val is None or val<0:
            invalid+=1
            continue
        out.append({"id":f"ember:{cc}/{YEAR}/total-generation","iso3":cc,"label":r["Area"],"year":YEAR,
                    "metric":"total_electricity_generation","value":val,"unit":"TWh"})
    return out,{"csv_rows":seen,"removed_for_missing_or_invalid":invalid,"observation_year":YEAR}

def airports(raw):
    out=[]; seen=0; invalid=0
    for r in cols(raw):
        seen+=1
        if r["scheduled_service"]!="yes" or r["type"] in ("closed","heliport","balloonport"):
            continue
        coords=point(num(r["longitude_deg"]),num(r["latitude_deg"]))
        if coords is None or not r["id"]:
            invalid+=1
            continue
        out.append({"type":"Feature","id":f"ourairports:{r['id']}","geometry":{"type":"Point","coordinates":coords},
                    "properties":{"airport_kind":r["type"],"iso2":iso(r["iso_country"],2),"name":r["name"]}})
    return out,{"csv_rows":seen,"invalid_selected_rows":invalid,"filter":"scheduled_service=yes; closed, heliport and balloonport excluded"}

def to_utc(epoch_ms):
    if not isinstance(epoch_ms,(int,float)):
        return None
    return dt.datetime.fromtimestamp(epoch_ms/1000,dt.timezone.utc).isoformat()

def earthquakes(raw):
    out=[]; seen=0
    for r in fc(raw):
        seen+=1
        p=r["properties"];g=r["geometry"]
        if p.get("type")!="earthquake" or not r["id"] or g["type"]!="Point":
            continue
        c=g["coordinates"]; xy=point(num(c[0]),num(c[1]))
        if xy is None:
            continue
        out.append({"type":"Feature","id":f"usgs:{r['id']}","geometry":{"type":"Point","coordinates":xy},
                    "properties":{"depth_km":num(c[2]) if len(c)>2 else None,"magnitude":num(p.get("mag")),
                                  "magnitude_type":p.get("magType"),"status":p.get("status"),
                                  "event_at_utc":to_utc(p.get("time")),"updated_at_utc":to_utc(p.get("updated"))}})
    return out,{"feed_features":seen,"coverage":"rolling previous day; not a historical archive"}

def history(raw):
    f=gzip.GzipFile(fileobj=io.BytesIO(raw))
    raw_expanded=f.read(80000001)
    if len(raw_expanded)>80000000:
        raise ValueError("decompressed byte ceiling exceeded")
    out=[]; seen=0; no_position=0
    for r in cols(raw_expanded):
        seen+=1
        if not r["id"] or not r["title"]:
            continue
        c=point(num(r["reprLong"]),num(r["reprLat"]))
        if c is None:
            no_position+=1
            continue
        if r["locationPrecision"].strip().lower() not in ("precise","rough"):
            # Research layer is representative points, never claim precise boundaries.
            c=[round(c[0],3),round(c[1],3)]
        def year_text(s): return s if re.fullmatch(r"-?\d{1,5}",s or "") else None
        a,b=year_text(r["minDate"]),year_text(r["maxDate"])
        out.append({"type":"Feature","id":f"pleiades:{r['id']}","geometry":{"type":"Point","coordinates":c},
                    "properties":{"title":r["title"],"feature_types":r["featureTypes"],
                                  "date_min_source_year":a,"date_max_source_year":b,
                                  "date_interpretation":"source bounds; not a founding or end date",
                                  "time_periods_source":r["timePeriods"],"location_precision":r["locationPrecision"],
                                  "canonical_url":f"https://pleiades.stoa.org/places/{r['id']}"}})
    return out,{"csv_rows":seen,"without_representative_point":no_position,"decompressed_bytes":len(raw_expanded)}

PARSERS={"boundaries":boundaries,"energy":energy,"airports":airports,"earthquakes":earthquakes,"history":history}

def digest(b):
    return hashlib.sha256(b).hexdigest()

def encode(x):
    return (json.dumps(x,ensure_ascii=False,allow_nan=False,sort_keys=True,separators=(",",":"))+"\n").encode()

def save(path, data):
    path.parent.mkdir(parents=True,exist_ok=True)
    with tempfile.NamedTemporaryFile(dir=path.parent,delete=False) as t:
        temp=Path(t.name)
        try:
            t.write(data)
            t.flush()
            os.fsync(t.fileno())
            t.close()
            os.replace(temp,path)
        finally:
            temp.unlink(missing_ok=True)

def readjson(p):
    return json.loads(p.read_bytes()) if p.is_file() else None

class LocalRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,req,fp,code,msg,headers,newurl):
        old=urllib.parse.urlsplit(req.full_url); new=urllib.parse.urlsplit(newurl)
        if new.scheme!="https" or new.netloc!=old.netloc:
            raise ValueError("redirect outside the original HTTPS origin")
        return super().redirect_request(req,fp,code,msg,headers,newurl)

def remote(url, headers, maxbytes):
    req=urllib.request.Request(url,headers={"User-Agent":"CivilizationOS/1.0 Research bounded public ingest",**headers})
    try:
        with urllib.request.build_opener(LocalRedirect()).open(req,timeout=32) as r:
            mime=r.headers.get("Content-Type","")
            if "text/html" in mime.lower():
                raise ValueError("upstream returned HTML")
            if r.status!=200:
                raise ValueError(f"unexpected HTTP {r.status} for full request")
            size=r.headers.get("Content-Length")
            if size and size.isdigit() and int(size)>maxbytes:
                raise ValueError("declared response over byte ceiling")
            raw=r.read(maxbytes+1)
            if not raw or len(raw)>maxbytes or (size and size.isdigit() and len(raw)!=int(size)):
                raise ValueError("empty, oversized or incomplete response")
            return r.status,raw,dict(r.headers.items())
    except urllib.error.HTTPError as ex:
        if ex.code==304:
            return 304,b"",dict(ex.headers.items())
        raise

def check_cache(cache, m):
    if not m or m.get("version")!=VERSION or not re.fullmatch(r"[0-9a-f]{64}", m.get("normalized_sha256","")):
        return None
    path=cache/"objects"/(m["normalized_sha256"]+".json")
    if not path.is_file() or digest(path.read_bytes())!=m["normalized_sha256"]:
        return None
    return m

def load_one(name, cache, mode="normal", client=remote, now=None):
    now=time.time() if now is None else now
    url,ttl,maxbytes,lic,terms=PROVIDERS[name]
    mpath=cache/"state"/(name+".json")
    old=check_cache(cache,readjson(mpath))
    if mode=="offline":
        if not old:
            raise RuntimeError(f"{name}: no valid last-good snapshot")
        return {"source":name,"cache_status":"offline_hit","fresh_at_check":False,"network_attempted":False,"manifest":old,"source_bytes_received":0}
    if old and mode=="normal" and now-old["validated_at_epoch"]<=ttl:
        return {"source":name,"cache_status":"ttl_hit","fresh_at_check":True,"network_attempted":False,"manifest":old,"source_bytes_received":0}
    try:
        headers={}
        if old:
            for h,k in (("If-None-Match","etag"),("If-Modified-Since","last_modified")):
                if old.get(k): headers[h]=old[k]
        http,raw,h=client(url,headers,maxbytes); h={k.lower():v for k,v in h.items()}
        if http==304 and not old:
            raise ValueError("304 without valid cached object")
        if old and (http==304 or (http==200 and digest(raw)==old["source_sha256"])):
            m={**old,"validated_at_epoch":now,
               "etag":h.get("etag") or old.get("etag"),"last_modified":h.get("last-modified") or old.get("last_modified")}
            status="revalidated_304" if http==304 else "unchanged_hash_200"
        elif http==200:
            items,stats=PARSERS[name](raw)
            if not items or len({x["id"] for x in items})!=len(items):
                raise ValueError("empty or duplicate normalized records")
            data=encode({"type":"Table","records":items} if name=="energy" else {"type":"FeatureCollection","features":items})
            key=digest(data);save(cache/"objects"/(key+".json"),data)
            m={"version":VERSION,"source_name":name,"source_url":url,"source_sha256":digest(raw),
               "normalized_sha256":key,"source_bytes":len(raw),"normalized_bytes":len(data),"records":len(items),
               "created_at_epoch":now,"validated_at_epoch":now,"etag":h.get("etag"),"last_modified":h.get("last-modified"),
               "license":lic,"license_url":terms,"upstream_content_type":h.get("content-type"),"stats":stats}
            status="downloaded"
        else:
            raise ValueError(f"unexpected HTTP {http}")
        save(mpath,encode(m))
        return {"source":name,"cache_status":status,"network_attempted":True,"fresh_at_check":True,
                "conditional_requested":sorted(headers),"http":http,"source_bytes_received":len(raw),"manifest":m}
    except (OSError,ValueError,EOFError,KeyError,TypeError) as ex:
        if not old:
            raise RuntimeError(f"{name}: no last-good snapshot; {ex}") from ex
        return {"source":name,"cache_status":"stale_if_error","network_attempted":True,"fresh_at_check":False,
                "error":str(ex),"source_bytes_received":0,"manifest":old}

def mapping(layers):
    boundaries=layers["boundaries"]["features"]
    def unique(k):
        a={}
        for r in boundaries:
            cc=r["properties"][k]
            if cc:
                a.setdefault(cc,[]).append(r["id"])
        return {k:v[0] for k,v in a.items() if len(v)==1},sorted(k for k,v in a.items() if len(v)>1)
    iso2,dup2=unique("iso2"); iso3,dup3=unique("iso3")
    result={"method":"Exact unique ISO_A2/ISO_A3 equality to Natural Earth snapshot; not a canonical country model.",
            "ambiguous_codes":{"iso2":dup2,"iso3":dup3}}
    for key, features, attr, idx in (("energy",layers["energy"]["records"],"iso3",iso3),
                                     ("airports",layers["airports"]["features"],"iso2",iso2)):
        counts={}; unresolved={}
        for r in features:
            p=r.get("properties",r); code=p[attr]; resolved=idx.get(code)
            bucket=counts if resolved else unresolved; marker=resolved or code or "(missing)"
            bucket[marker]=bucket.get(marker,0)+1
        result[key]={"matched":sum(counts.values()),"unmatched":sum(unresolved.values()),
                      "matching_boundary_ids":len(counts),"unmatched_by_source_code":unresolved,
                      "per_boundary_counts":counts}
        assert result[key]["matched"]+result[key]["unmatched"]==len(features)
    result["unmapped_by_design"]=["earthquakes: geography needs explicit convention, including offshore","history: modern ISO is not historical identity"]
    return result

def run(cache, mode):
    with concurrent.futures.ThreadPoolExecutor(5) as ex:
        tasks={k:ex.submit(load_one,k,cache,mode) for k in PROVIDERS}
        out={k:f.result() for k,f in tasks.items()}
    objects={k:readjson(cache/"objects"/(e["manifest"]["normalized_sha256"]+".json")) for k,e in out.items()}
    return {"script_version":VERSION,"observed_at_utc":dt.datetime.now(dt.timezone.utc).isoformat(),
            "run_mode":mode,"sources":out,"crosswalk":mapping(objects)}

if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--cache",type=Path,required=True,help="Local scratch directory; not tracked in the repository.")
    p.add_argument("--mode",choices=("normal","revalidate","offline"),default="normal")
    p.add_argument("--report",type=Path,required=True,help="Output report with counts and cache status, not bulk data.")
    args=p.parse_args()
    save(args.report,encode(run(args.cache,args.mode)))
