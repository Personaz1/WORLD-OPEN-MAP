"""Issue #3: bounded, reproducible WDI population sample. Writes only to a caller's scratch directory."""
import argparse, collections, datetime as dt, hashlib, json, os, re, tempfile
from pathlib import Path
import urllib.error, urllib.parse, urllib.request
import time

API="https://api.worldbank.org/v2"
SERIES="SP.POP.TOTL"
SOURCE="2"
LICENSE="https://creativecommons.org/licenses/by/4.0/"
TERMS="https://www.worldbank.org/ext/en/legal/terms-conditions/datasets"
METADATA="https://databank.worldbank.org/metadataglossary/world-development-indicators/series/SP.POP.TOTL"
DOC="https://datahelpdesk.worldbank.org/knowledgebase/articles/898581-api-basic-call-structures"
REVISION="https://datahelpdesk.worldbank.org/knowledgebase/articles/114939-how-are-revisions-managed"
MAX_BYTES=4000000

def digest(b):return hashlib.sha256(b).hexdigest()

def encode(x):return (json.dumps(x,ensure_ascii=False,allow_nan=False,indent=2,sort_keys=True)+"\n").encode()

def save(p, data):
    p.parent.mkdir(parents=True,exist_ok=True)
    with tempfile.NamedTemporaryFile(dir=p.parent,delete=False) as t:
        temp=Path(t.name)
        try:
            t.write(data);t.flush();os.fsync(t.fileno());t.close();os.replace(temp,p)
        finally: temp.unlink(missing_ok=True)

def get_once(url):
    q=urllib.request.Request(url,headers={"User-Agent":"Civilization OS research/1.0; bounded public GET"})
    with urllib.request.urlopen(q,timeout=22) as r:
        if r.status!=200 or urllib.parse.urlsplit(r.geturl()).hostname!="api.worldbank.org":
            raise ValueError("unexpected upstream")
        b=r.read(MAX_BYTES+1)
        if not b or len(b)>MAX_BYTES:
            raise ValueError("upstream JSON byte ceiling")
    return b

def get(url):
    for attempt in range(2):
        try:return get_once(url)
        except (TimeoutError,urllib.error.URLError) as exc:
            if attempt or (isinstance(exc,urllib.error.HTTPError) and exc.code not in (429,500,502,503,504)):
                raise
            delay=exc.headers.get("Retry-After") if isinstance(exc,urllib.error.HTTPError) else None
            if delay and (not delay.isdigit() or int(delay)>10):
                raise
            time.sleep(int(delay) if delay else 0.5)

def url(path,**params):return API+path+"?"+urllib.parse.urlencode(params,safe=":")

def page(raw):
    a=json.loads(raw)
    if not isinstance(a,list) or len(a)!=2 or not isinstance(a[0],dict) or not isinstance(a[1],list):
        raise ValueError("unexpected WDI metadata/data structure (including error envelope)")
    m,rows=a
    for k in ("page","pages","total","per_page"):
        if k not in m:
            raise ValueError("missing pagination metadata: "+k)
    return m,rows

def normalize(r,codes,first,last):
    c=r.get("countryiso3code"); y=r.get("date"); s=(r.get("indicator") or {}).get("id")
    if s!=SERIES or c not in codes or not isinstance(y,str) or not re.fullmatch(r"[0-9]{4}",y) or not first<=int(y)<=last:
        raise ValueError("unexpected year, country or series")
    if "value" not in r:
        raise ValueError("value missing from returned observation object")
    n=r["value"]
    if n is not None and (isinstance(n,bool) or not isinstance(n,(int,float)) or n<0 or int(n)!=n):
        raise ValueError("expected nonnegative whole people or JSON null")
    return {"source_system":"world_bank_wdi","source_id":SOURCE,"indicator_id":SERIES,"economy_id":c,
            "economy_api_iso2_or_provider_alias":r.get("country",{}).get("id"),
            "economy_label":r.get("country",{}).get("value"),"year":int(y),
            "value":n,"normalized_unit":"persons","api_unit":r.get("unit"),
            "api_obs_status":r.get("obs_status"),"api_decimal":r.get("decimal"),"api_footnote":r.get("footnote"),
            "observation_kind":("forecast_flagged_by_provider" if r.get("obs_status")=="F" else "midyear_de_facto_estimate") if n is not None else "not_available",
            "availability":"present" if n is not None else "reported_null","projection_scenario":None}

def download(codes,first,last,perpage,client=get):
    if not codes or len(codes)>10 or len(set(codes))!=len(codes) or any(not re.fullmatch(r"[A-Z]{3}",x) for x in codes):
        raise ValueError("supply up to ten unique provider economy codes")
    if not 1900<=first<=last<=2100 or not 1<=perpage<=200:
        raise ValueError("invalid years or page size")
    when=dt.datetime.now(dt.timezone.utc).isoformat()
    query=dict(source=SOURCE,date=f"{first}:{last}",format="json",per_page=perpage)
    country="/country/"+";".join(codes)+"/indicator/"+SERIES
    meta_url=url("/indicator/"+SERIES,source=SOURCE,format="json")
    meta_raw=client(meta_url); meta=json.loads(meta_raw)
    if not isinstance(meta,list) or len(meta)!=2 or not meta[1] or meta[1][0].get("id")!=SERIES or meta[1][0].get("source",{}).get("id")!=SOURCE:
        raise ValueError("indicator metadata did not confirm WDI source=2")
    fields=meta[1][0]
    raws={"indicator-metadata.json":meta_raw}; records=[]; pages=[]; seen=set(); signature=None
    for i in range(1,151):
        u=url(country,**query,page=i); body=client(u); m,rr=page(body)
        k=(int(m["pages"]),int(m["total"]),str(m.get("lastupdated")),str(m.get("sourceid")),int(m["per_page"]))
        if i==1:signature=k
        if k!=signature or int(m["page"])!=i or str(m.get("sourceid"))!=SOURCE or len(rr)>perpage:
            raise ValueError("pagination or source/version changed during retrieval")
        for raw in rr:
            x=normalize(raw,codes,first,last); key=x["economy_id"],x["year"]
            if key in seen:raise ValueError("duplicate observation or repeated page")
            seen.add(key);records.append(x)
        filename=f"page-{i:03}.json";raws[filename]=body
        pages.append({"page":i,"rows":len(rr),"url":u,"sha256":digest(body),"bytes":len(body)})
        if i==signature[0]:break
    if not pages or len(pages)!=signature[0] or len(records)!=signature[1]:
        raise ValueError("incomplete pagination")
    records.sort(key=lambda x:(x["economy_id"],x["year"]))
    gaps={c:[y for y in range(first,last+1) if (c,y) not in seen] for c in codes}
    summary={}
    for c in codes:
        sub=[x for x in records if x["economy_id"]==c]
        present=[x["year"] for x in sub if x["availability"]=="present"]
        summary[c]={"returned_rows":len(sub),"first_present_year":min(present,default=None),
                    "last_present_year":max(present,default=None),
                    "reported_null_years":[x["year"] for x in sub if x["availability"]=="reported_null"],
                    "not_returned_years":gaps[c],"actual_zero_rows":sum(x["value"]==0 for x in sub)}
    data={"schema":"civilization_os_wdi_annual_series_v1","indicator_id":SERIES,"source_id":SOURCE,
          "last_updated_as_reported":signature[2],"rows":records,"requested_without_response":gaps}
    data_bytes=encode(data)
    provenance={"retrieved_at_utc":when,"indicator_id":SERIES,"source_id":SOURCE,
        "indicator_definition":fields.get("sourceNote"),"listed_providers":fields.get("sourceOrganization"),
        "indicator_metadata":{"url":meta_url,"sha256":digest(meta_raw)},"request":{"economies":codes,"first_year":first,"last_year":last,"per_page":perpage,"footnote_requested":False},
        "http_pages":pages,"api_total":signature[1],"last_updated_as_reported":signature[2],"normalized_sha256":digest(data_bytes),
        "coverage":summary,"raw_units":dict(collections.Counter(str(x["api_unit"]) for x in records)),
        "raw_observation_statuses":dict(collections.Counter(str(x["api_obs_status"]) for x in records)),
        "unit_basis":"count of persons per World Bank indicator definition; API unit may be blank",
        "projection_semantics":"WDI midyear estimates; no projection variant exposed in this response. WPP forecasts are a separate series.",
        "revision_semantics":"Store immutable retrieval vintages; reread all years, compare hashes and values; nulls and disappearing years remain gaps.",
        "api_documentation_url":DOC,"revision_evidence_url":REVISION,"indicator_glossary_url":METADATA,"license_url":LICENSE,
        "binding_terms_url":TERMS,"attribution":"The World Bank: World Development Indicators, Population, total (SP.POP.TOTL): UN Population Division, national statistical offices, Eurostat and UN Statistics Division, as listed in indicator metadata.",
        "reuse_scope":"Exact WDI indicator marked CC BY 4.0; provider restrictions and supplemental terms still apply to exceptional/source-native materials. Do not mix raw upstream data.",
        "committed_numeric_values":False}
    return raws,data_bytes,provenance

if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--out",type=Path,required=True)
    p.add_argument("--economies",nargs="+",default=["ESP","IND","XKX","KIR","FRA","NOR"])
    p.add_argument("--first",type=int,default=1960);p.add_argument("--last",type=int,default=2026)
    p.add_argument("--per-page",type=int,default=83)
    a=p.parse_args()
    raws,data,provenance=download(a.economies,a.first,a.last,a.per_page)
    key=provenance["normalized_sha256"]
    revision=a.out/"vintages"/key
    for n,b in raws.items():save(revision/"raw"/n,b)
    save(revision/"annual-series.json",data)
    # A same-data second retrieval can still have different metadata. Archive each run by its own hash.
    retrieval=digest(encode(provenance))
    save(revision/"runs"/(retrieval+".json"),encode(provenance))
    save(a.out/"provenance.json",encode(provenance))
    save(a.out/"latest.json",encode({"vintage":key,"retrieval":retrieval,"path":f"vintages/{key}/annual-series.json"}))
    print(f'{provenance["api_total"]} WDI rows, {len(provenance["http_pages"])} pages, {len(a.economies)} provider economies')
