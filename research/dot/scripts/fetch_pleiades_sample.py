"""Issue #4: bounded preferred JSON record retrieval at a pinned Pleiades release."""
import argparse, datetime as dt, gzip, hashlib, io, json, math, os, re, tempfile, time
from pathlib import Path
import urllib.parse,urllib.request

TAG="v4.1"
COMMIT="b6a6790f71c45e4a4ef60fce296c506f28f458bf"
DOI="https://doi.org/10.5281/zenodo.15540082"
LICENSE="https://creativecommons.org/licenses/by/3.0/"
LICENSE_EVIDENCE=f"https://raw.githubusercontent.com/isawnyu/pleiades.datasets/{COMMIT}/LICENSE"
DATA_MODEL="https://pleiades.stoa.org/help/pleiades-data-model"
CITE="https://pleiades.stoa.org/help/how-to-cite-pleiades"
POINT="https://pleiades.stoa.org/help/representative-points"
IDS=["423025","579885","118731","594964","329215","930193"]
NET_PER=2*1024*1024; DECODED_PER=8*1024*1024; NET_TOTAL=16*1024*1024; DECODED_TOTAL=48*1024*1024
BASE=f"https://raw.githubusercontent.com/isawnyu/pleiades.datasets/{COMMIT}/data/json/"

def dig(b):return hashlib.sha256(b).hexdigest()

def encode(x):return (json.dumps(x,ensure_ascii=False,allow_nan=False,indent=2,sort_keys=True)+"\n").encode()

def save(p, data):
    p.parent.mkdir(parents=True,exist_ok=True)
    with tempfile.NamedTemporaryFile(dir=p.parent,delete=False) as t:
        temp=Path(t.name)
        try:
            t.write(data);t.flush();os.fsync(t.fileno());t.close();os.replace(temp,p)
        finally: temp.unlink(missing_ok=True)

def record_path(i):
    if not isinstance(i,str) or not re.fullmatch(r"[0-9]{4,10}",i):
        raise ValueError("invalid Pleiades numeric ID")
    return "/".join(i[:4])+"/"+i+".json"

class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,*a,**kw):
        raise ValueError("redirect refused for pinned origin")

def fetch(site, cap):
    req=urllib.request.Request(site,headers={"Accept-Encoding":"gzip","User-Agent":"Civilization OS Research 1.0; bounded public GET"})
    with urllib.request.build_opener(NoRedirect()).open(req,timeout=20) as r:
        if r.status!=200 or "text/html" in r.headers.get("Content-Type",""):
            raise ValueError("not a full pinned JSON response")
        size=r.headers.get("Content-Length")
        if size and size.isdigit() and int(size)>cap: raise ValueError("declared HTTP body over limit")
        b=r.read(cap+1)
        if not b or len(b)>cap or (size and size.isdigit() and int(size)!=len(b)):
            raise ValueError("empty, oversized or incomplete HTTP body")
        return b,r.headers.get("Content-Encoding","identity")

def expand(b,encoding,cap):
    if encoding.lower()=="gzip" or b.startswith(b"\x1f\x8b"):
        with gzip.GzipFile(fileobj=io.BytesIO(b)) as g: text=g.read(cap+1)
        t="gzip"
    elif encoding.lower() in ("identity",""):
        text=b;t="identity"
    else: raise ValueError("unexpected content encoding")
    if len(text)>cap:raise ValueError("decoded byte ceiling")
    return text,t

def person_names(a):
    if not isinstance(a,list):raise ValueError("credit list not an array")
    names=[]
    for p in a:
        n=p.get("name") if isinstance(p,dict) else p if isinstance(p,str) else None
        uri=p.get("uri") if isinstance(p,dict) else None
        if not isinstance(uri,str) or not re.fullmatch(r"https://pleiades\.stoa\.org/author/[a-zA-Z0-9._-]+",uri):uri=None
        name=n if isinstance(n,str) and n.strip() else None
        names.append({"display_name":name,"source_author_uri":uri,
                      "status":"named" if name else "publisher_no_display_name"})
    return names

def credit(d):return {"creators":person_names(d.get("creators",[])), "contributors":person_names(d.get("contributors",[]))}

def validate_pos(p):
    if not isinstance(p,list) or len(p) not in (2,3) or any(type(x) not in (int,float) or not math.isfinite(x) for x in p):
        raise ValueError("coordinate must be finite numeric lon/lat")
    if not -180<=p[0]<=180 or not -90<=p[1]<=90:raise ValueError("longitude/latitude range")
    return p

def geometry(g):
    if g is None:return None
    d={"Point":0,"MultiPoint":1,"LineString":1,"MultiLineString":2,"Polygon":2,"MultiPolygon":3}
    if not isinstance(g,dict) or g.get("type") not in d:raise ValueError("unexpected geometry type")
    def pos(t,n):
        if n==0:return validate_pos(t)
        if not isinstance(t,list) or not t:raise ValueError("missing geometry parts")
        return [pos(v,n-1) for v in t]
    return {"type":g["type"],"coordinates":pos(g["coordinates"],d[g["type"]])}

def attestations(d):
    rows=d.get("attestations",[])
    if not isinstance(rows,list):raise ValueError("unexpected attestations")
    return [{k:p.get(k) for k in ("confidence","confidenceURI","timePeriod","timePeriodURI") if k in p} for p in rows]

def coverage_fields(d):
    # Signed source years; do not aggregate into place-wide occupation or convert calendars.
    return {"source_start_year":d.get("start"),"source_end_year":d.get("end"),"attestations":attestations(d),
            "association_certainty_uri":d.get("associationCertaintyURI")}

def project(d,wanted):
    if str(d.get("id"))!=wanted or d.get("@type")!="Place":
        raise ValueError("place type or requested ID was not validated")
    canonical=f"https://pleiades.stoa.org/places/{wanted}"
    if d.get("uri")!=canonical:raise ValueError("unexpected canonical place URI")
    rights=d.get("rights")
    if not isinstance(rights,str) or "Creative Commons Attribution 3.0" not in rights:
        raise ValueError("unexpected record-level rights; hold for review")
    bounds=d.get("bbox"); pt=d.get("reprPoint")
    if bounds is not None:
        if not isinstance(bounds,list) or len(bounds)!=4:raise ValueError("unexpected bbox size")
        validate_pos(bounds[:2]);validate_pos(bounds[2:])
        if bounds[1]>bounds[3]:raise ValueError("unexpected latitude bounds")
    if pt is not None:validate_pos(pt)
    out={"id":"pleiades:"+wanted,"source_id":wanted,"canonical_uri":canonical,"title":d.get("title"),
         "credits":credit(d),"rights_notice_source":rights,"bbox_source":bounds,"representative_point_source":pt,
         "representative_point_is_exact_location":False,"source_place_types":d.get("placeTypes"),
         "editorial_created_at":d.get("created"),"chronology":"Resource assertions only; no inferred existence span.",
         "modern_country_assignment":None,"resource_lists":{}}
    if not out["credits"]["creators"] and not out["credits"]["contributors"]:raise ValueError("place credit missing")
    for group in ("locations","names","connections"):
        rr=d.get(group,[])
        if not isinstance(rr,list):raise ValueError("unexpected resource list")
        values=[]
        for r in rr:
            row={"id":r.get("id"),"uri":r.get("uri"),"title":r.get("title"),"credits":credit(r),**coverage_fields(r)}
            if group=="locations":
                row.update(geometry=geometry(r.get("geometry")),accuracy_source=r.get("accuracy"),
                           accuracy_value_source=r.get("accuracy_value"),precision_source=r.get("locationPrecision"),
                           location_type_source=r.get("locationType"),location_type_uri_source=r.get("locationTypeURI"))
            if group=="names":row.update(attested_name=r.get("attested"),romanized_name=r.get("romanized"))
            if group=="connections":row.update(connection_type_uri=r.get("connectionTypeURI"),source_target=r.get("connectsTo"))
            values.append(row)
        out["resource_lists"][group]=values
    return out

def run(ids,client=fetch):
    if not 1<=len(ids)<=12 or len(ids)!=len(set(ids)):raise ValueError("choose 1–12 distinct IDs")
    paths=[(i,BASE+record_path(i)) for i in ids]; start=time.monotonic(); utc=dt.datetime.now(dt.timezone.utc).isoformat()
    raw={}; pp=[]; evidence=[]; nn=0; dd=0
    for i,site in paths:
        b,h=client(site,min(NET_PER,NET_TOTAL-nn)); nn+=len(b)
        if nn>NET_TOTAL:raise ValueError("HTTP total byte budget exceeded")
        c,enc=expand(b,h,min(DECODED_PER,DECODED_TOTAL-dd));dd+=len(c)
        j=project(json.loads(c),i); pp.append(j);raw[i]=c
        evidence.append({"id":i,"canonical_uri":j["canonical_uri"],"url":site,"wire_body_bytes":len(b),
                         "decoded_json_bytes":len(c),"http_content_encoding":enc,"wire_sha256":dig(b),"json_sha256":dig(c),
                         "place_creator_count":len(j["credits"]["creators"]),"place_contributor_count":len(j["credits"]["contributors"]),
                         "resource_counts":{k:len(v) for k,v in j["resource_lists"].items()},
                         "source_location_geometry_types":sorted({u["geometry"]["type"] if u["geometry"] else "null" for u in j["resource_lists"]["locations"]}),
                         "repr_point_status":"null" if j["representative_point_source"] is None else "present_not_exact",
                         "scoped_attestations":sum(len(r["attestations"]) for v in j["resource_lists"].values() for r in v),
                         "credits_without_display_name":sum(1 for entry in [j]+[r for rr in j["resource_lists"].values() for r in rr] for role in entry["credits"].values() for credit in role if not credit["display_name"]),
                         "resource_credit_roles":sum(len(r["credits"]["creators"])+len(r["credits"]["contributors"]) for v in j["resource_lists"].values() for r in v)})
    doc={"schema":"civilization_os_pleiades_private_sample_v1","release_tag":TAG,"release_commit":COMMIT,"release_doi":DOI,
         "license_url":LICENSE,"attribution":"Pleiades and per-place/per-resource creators and contributors; projected from preferred pinned JSON. Not complete regional coverage.",
         "records":pp}
    dd_bytes=encode(doc)
    report={"run_kind":"live bounded explicit ID selection; not a regional census","retrieved_at_utc":utc,"release_tag":TAG,"release_commit":COMMIT,
            "release_version_doi":DOI,"license_url":LICENSE,"license_evidence_url":LICENSE_EVIDENCE,
            "citation_guidance_url":CITE,"data_model_url":DATA_MODEL,"representative_points_url":POINT,
            "changes":"Field projection with original credit names, time bounds/attestations per resource and null/uncertainty; no modern country.",
            "out_normalized_sha256":dig(dd_bytes),"out_normalized_bytes":len(dd_bytes),"wire_body_bytes":nn,"decoded_json_bytes":dd,
            "elapsed_seconds":round(time.monotonic()-start,3),"http_calls":len(ids),"max_http_record_bytes":NET_PER,
            "max_expanded_record_bytes":DECODED_PER,"full_archive_retrieved":False,"records":evidence}
    return raw,dd_bytes,report

if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__);p.add_argument("--out",type=Path,required=True)
    p.add_argument("--ids",nargs="+",default=IDS);a=p.parse_args()
    raws,data,report=run(a.ids)
    snapshot=report["out_normalized_sha256"];b=a.out/"vintages"/snapshot
    for k,j in raws.items():save(b/"raw"/(k+".json"),j)
    save(b/"places.json",data)
    save(a.out/"provenance.json",encode(report));save(a.out/"latest.json",encode({"vintage":snapshot,"places":f"vintages/{snapshot}/places.json"}))
    print(report["http_calls"],report["wire_body_bytes"],report["decoded_json_bytes"],len(data))
