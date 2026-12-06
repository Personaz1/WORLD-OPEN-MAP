"""Issue #4: private WDI population export, keep v1 main shape and separate publisher aggregates."""
import argparse, collections, concurrent.futures, datetime as dt, json
from pathlib import Path
import tempfile,time

from fetch_annual_series import (
    SOURCE,SERIES,LICENSE,TERMS,METADATA,DOC,REVISION,normalize,encode,digest,save,get,page,url
)

START,END,PAGE_SIZE=1960,2026,1000
MAX_REQUESTS=24  # logical requests, helpers retry at most once
MAX_BYTES_TOTAL=15_000_000  # successful body bytes, not total on-wire attempts
MAX_WORKERS=3
ATTR="The World Bank: World Development Indicators, Population, total (SP.POP.TOTL): UN Population Division, national statistical offices, Eurostat and UN Statistics Division, as listed in indicator metadata."

def parse_rosters(country_raw, source_raw):
    m,rows=page(country_raw)
    if int(m["page"])!=1 or int(m["pages"])!=1 or len(rows)!=int(m["total"]):
        raise ValueError("publisher country roster did not fit one verified page")
    s=json.loads(source_raw)
    if not isinstance(s,dict) or s.get("page")!=1 or s.get("pages")!=1:
        raise ValueError("WDI source roster incomplete")
    source=[v for v in s.get("source",[]) if v["id"]==SOURCE]
    if len(source)!=1: raise ValueError("wrong source roster")
    concepts=[v for v in source[0]["concept"] if v["id"]=="country"]
    if len(concepts)!=1:raise ValueError("missing WDI country concept")
    vs=concepts[0]["variable"]
    scope={v["id"]:v["value"] for v in vs}
    if len(scope)!=len(vs) or len(scope)!=s["total"]:
        raise ValueError("WDI source roster size mismatch")
    global_country={x["id"]:x for x in rows}
    if len(global_country)!=len(rows):raise ValueError("duplicate publisher country code")
    roster={}
    for code,label in scope.items():
        p=global_country.get(code); region=(p or {}).get("region") or {}
        region_label=region.get("value","").strip()
        if not p: kind="unclassified"
        elif region.get("id")=="NA" and region_label=="Aggregates":kind="publisher_aggregate"
        elif region.get("id") not in (None,"","NA") and region_label not in ("","Aggregates"):kind="publisher_economy"
        else:kind="unclassified"
        roster[code]={"publisher_code":code,"source_2_label":label,"publisher_country_label":(p or {}).get("name"),
                      "publisher_code_2":(p or {}).get("iso2Code") or None,"publisher_region_id":region.get("id"),
                      "publisher_region_label":region_label or None,"kind":kind}
    return roster, sorted(set(global_country)-set(scope))

def resolve(raw, roster, aliases):
    trid=raw.get("countryiso3code"); alias=(raw.get("country") or {}).get("id")
    if trid in roster:return trid,"countryiso3code"
    if not trid and len(aliases.get(alias,()))==1:return aliases[alias][0],"unique_publisher_roster_alias"
    raise ValueError(f"WDI observation did not match a confirmed publisher roster key: {trid!r}/{alias!r}")

def snapshot(q_client=get,first=START,last=END):
    if not START<=first<=last<=2100:raise ValueError("invalid year window")
    started=dt.datetime.now(dt.timezone.utc).isoformat(); t=time.monotonic()
    work=[
        ("publisher-country-roster",url("/country",format="json",per_page=300,page=1)),
        ("wdi-source-roster",url("/sources/2/country",format="json",per_page=300,page=1)),
        ("indicator-metadata",url("/indicator/"+SERIES,source=SOURCE,format="json")),
        ("page-001",url("/country/all/indicator/"+SERIES,source=SOURCE,date=f"{first}:{last}",format="json",per_page=PAGE_SIZE,page=1)),
    ]
    def handle(z):
        name,u=z; b=q_client(u)
        return name,u,b
    with concurrent.futures.ThreadPoolExecutor(MAX_WORKERS) as ex:initial=list(ex.map(handle,work))
    raw={n:b for n,u,b in initial}
    mappings={n:u for n,u,b in initial}
    country_scope,outside=parse_rosters(raw["publisher-country-roster"],raw["wdi-source-roster"])
    aliases=collections.defaultdict(list)
    for k,i in country_scope.items():
        if i.get("publisher_code_2"):aliases[i["publisher_code_2"]].append(k)
    indicator=json.loads(raw["indicator-metadata"])[1][0]
    if indicator["id"]!=SERIES or indicator["source"]["id"]!=SOURCE:raise ValueError("wrong indicator metadata")
    head,_=page(raw["page-001"])
    expected=(int(head["pages"]),int(head["total"]),str(head.get("lastupdated")),str(head.get("sourceid")),int(head["per_page"]))
    if not 1<=expected[0]<=MAX_REQUESTS-3 or expected[3]!=SOURCE or expected[4]!=PAGE_SIZE:
        raise ValueError("pagination exceeds request budget or source/page size mismatch")
    work2=[(f"page-{n:03}",url("/country/all/indicator/"+SERIES,source=SOURCE,date=f"{first}:{last}",format="json",per_page=PAGE_SIZE,page=n)) for n in range(2,expected[0]+1)]
    with concurrent.futures.ThreadPoolExecutor(MAX_WORKERS) as ex:
        for n,u,b in ex.map(handle,work2):
            raw[n]=b;mappings[n]=u
            if sum(len(i) for i in raw.values())>MAX_BYTES_TOTAL:raise ValueError("combined response byte ceiling")
    records=collections.defaultdict(list); seen=set(); id_methods=collections.Counter(); ids_by={}
    n_raw=0; raw_pages=[]
    for i in range(1,expected[0]+1):
        name=f"page-{i:03}"
        m,rs=page(raw[name])
        k=(int(m["pages"]),int(m["total"]),str(m.get("lastupdated")),str(m.get("sourceid")),int(m["per_page"]))
        if k!=expected or int(m["page"])!=i or len(rs)>PAGE_SIZE:raise ValueError("unstable or repeated WDI page metadata")
        for r in rs:
            code,method=resolve(r,country_scope,aliases)
            rk={**r,"countryiso3code":code}
            o=normalize(rk,country_scope,first,last); key=code,o["year"]
            if key in seen:raise ValueError("duplicate WDI observation")
            seen.add(key); id_methods[method]+=1; n_raw+=1
            if method!="countryiso3code":
                ids_by.setdefault(code,{"publisher_code":code,"resolved_using":"unique publisher roster 2-code; raw countryiso3code blank","raw_alias":(r.get("country") or {}).get("id")})
            records[country_scope[code]["kind"]].append(o)
        raw_pages.append({"page":i,"rows":len(rs),"sha256":digest(raw[name]),"bytes":len(raw[name]),"url":mappings[name]})
    if n_raw!=expected[1]:raise ValueError("incomplete WDI observation count")
    year_list=range(first,last+1); data_by={}; coverage={}
    for kind in ("publisher_economy","publisher_aggregate","unclassified"):
        rr=sorted(records[kind],key=lambda x:(x["economy_id"],x["year"]))
        codes=sorted(c for c,x in country_scope.items() if x["kind"]==kind)
        bykey={(r["economy_id"],r["year"]):r for r in rr}
        gaps={c:[y for y in year_list if (c,y) not in bykey] for c in codes}
        data_by[kind]={"schema":"civilization_os_wdi_annual_series_v1","indicator_id":SERIES,"source_id":SOURCE,
                       "last_updated_as_reported":expected[2],"rows":rr,"requested_without_response":gaps}
        cdata={}
        for c in codes:
            found=[bykey[c,y] for y in year_list if (c,y) in bykey]; vals=[i["year"] for i in found if i["availability"]=="present"]
            cdata[c]={"returned_rows":len(found),"first_present_year":min(vals,default=None),"last_present_year":max(vals,default=None),
                      "reported_null_years":[r["year"] for r in found if r["availability"]=="reported_null"],"not_returned_years":gaps[c],
                      "source_years_flagged_forecast":[r["year"] for r in found if r["api_obs_status"]=="F"],
                      "actual_zero_rows":sum(r["value"]==0 for r in found)}
        byyear={}
        for y in year_list:
            found=[bykey[c,y] for c in codes if (c,y) in bykey]
            ct=collections.Counter(r["availability"] for r in found)
            byyear[str(y)]={"returned_rows":len(found),"numeric_values":ct["present"],"explicit_nulls":ct["reported_null"],
                           "not_returned":len(codes)-len(found),"forecast_flags":sum(r["api_obs_status"]=="F" for r in found)}
        coverage[kind]={"publisher_rows":len(codes),"observations":len(rr),"numeric_values":sum(r["availability"]=="present" for r in rr),
                        "explicit_nulls":sum(r["availability"]=="reported_null" for r in rr),
                        "not_returned":sum(len(ys) for ys in gaps.values()),"raw_obs_statuses":dict(collections.Counter(str(r["api_obs_status"]) for r in rr)),
                        "raw_unit_values":dict(collections.Counter(str(r["api_unit"]) for r in rr)),
                        "by_economy":cdata,"by_year":byyear}
    files={"annual-series.json":encode(data_by["publisher_economy"]),"aggregates.json":encode(data_by["publisher_aggregate"]),
           "unclassified.json":encode(data_by["unclassified"]),"coverage.json":encode(coverage),
           "publisher-roster.json":encode({"scope_source_id":SOURCE,"entries":country_scope,"country_endpoint_codes_outside_source_2":outside,
                                          "identity_mapping_overrides":ids_by,
                                          "warning":"Code may be an economy, territory or publisher aggregate; labels are not geopolitical recognition."})}
    out_hash={n:{"sha256":digest(b),"bytes":len(b)} for n,b in files.items()}
    manifest={"schema":"civilization_os_wdi_annual_provenance_v1","retrieved_at_utc":started,
              "last_updated_as_reported":expected[2],"indicator_id":SERIES,"source_id":SOURCE,
              "indicator_definition":indicator.get("sourceNote"),"listed_providers":indicator.get("sourceOrganization"),
              "worldbank_total_observations":n_raw,"coverage_group_totals":{k:{n:v for n,v in s.items() if n not in ("by_economy","by_year")} for k,s in coverage.items()},
              "row_identity_methods":dict(id_methods),"normalized_sha256":out_hash["annual-series.json"]["sha256"],
              "files":out_hash,"request":{"first_year":first,"last_year":last,"per_page":PAGE_SIZE,"scope":"all countries via source=2; separate source-specific roster"},
              "normalized_unit":"persons; blank upstream unit retained","projection_semantics":"WDI midyear estimates; explicit provider F stays flagged; no WPP forecast appended.",
              "coverage_path":"coverage.json","roster_path":"publisher-roster.json","api_documentation_url":DOC,"revision_evidence_url":REVISION,
              "indicator_glossary_url":METADATA,"binding_terms_url":TERMS,"license_url":LICENSE,"attribution":ATTR,
              "upstream_inputs":{n:{"url":mappings[n],"sha256":digest(b),"bytes":len(b)} for n,b in raw.items()},
              "http_pages":raw_pages,"operation":{"logical_gets":len(raw),"observation_gets":len(raw_pages),
              "successful_response_body_bytes":sum(len(b) for b in raw.values()),"elapsed_seconds":round(time.monotonic()-t,3),
              "max_parallel_gets":MAX_WORKERS,"logical_get_limit":MAX_REQUESTS,"helper_retry_max_per_request":1,
              "successful_body_limit_bytes":MAX_BYTES_TOTAL,"numeric_provider_quota_verified":False},
              "reuse_scope":"Exact WDI indicator marked CC BY 4.0, with supplemental World Bank terms and stated exceptions; preserve source and modification disclosure."}
    return files,manifest,raw

def write_snapshot(out,files,manifest,raw):
    bundle=digest(encode({k:v["sha256"] for k,v in manifest["files"].items()}))
    vintage=out/"vintages"/bundle; run_id=digest(encode(manifest))
    # Temp output files are private if the caller uses umask 077; pointer is written last.
    for n,b in files.items():save(vintage/n,b)
    for n,b in raw.items():save(vintage/"runs"/run_id/"raw"/(n+".json"),b)
    save(vintage/"runs"/run_id/"provenance.json",encode(manifest))
    save(out/"provenance.json",encode(manifest))
    save(out/"latest.json",encode({"vintage":bundle,"run":run_id,"annual_series":f"vintages/{bundle}/annual-series.json"}))
    return bundle

if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__);p.add_argument("--out",type=Path,required=True)
    p.add_argument("--first",type=int,default=START);p.add_argument("--last",type=int,default=END);a=p.parse_args()
    files,manifest,raw=snapshot(first=a.first,last=a.last)
    v=write_snapshot(a.out,files,manifest,raw)
    print(json.dumps({"vintage":v,"observations":manifest["worldbank_total_observations"],
                      "coverage_group_totals":manifest["coverage_group_totals"],"operation":manifest["operation"]},ensure_ascii=False))
