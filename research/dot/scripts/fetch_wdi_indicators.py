"""Issue #5: six bounded WDI series, separate from the existing population-v1 envelope."""
import argparse, concurrent.futures, collections, datetime as dt, json, math, re, time
from pathlib import Path
from fetch_annual_series import SOURCE, DOC, REVISION, TERMS, LICENSE, digest, encode, save, get, page, url
from fetch_global_demography import parse_rosters

ECONOMIES=("ESP","IND","KIR","PSE","BRA","ZAF","NOR","XKX")
SERIES={
    "NY.GDP.MKTP.CD":{"unit":"USD_current","hint":"GDP (current US$)","base_year":None,
                      "comparability":"Nominal USD converted at period exchange rates; price and exchange-rate shifts are not real growth."},
    "NY.GDP.PCAP.PP.KD":{"unit":"international_dollar_constant_2021_per_person","hint":"constant 2021 international $","base_year":2021,
                         "comparability":"Real per-person PPP at 2021 international-dollar base; not nominal USD, total output, or market exchange rate."},
    "SP.DYN.LE00.IN":{"unit":"years","hint":"Life expectancy at birth","base_year":None,
                     "comparability":"Period life expectancy at birth at prevailing mortality patterns, not a forecast of the actual lifespan of a birth cohort."},
    "SP.URB.TOTL.IN.ZS":{"unit":"percent_of_total_population","hint":"Urban population","base_year":None,
                        "comparability":"Persons in urban areas under national definitions, not built-up area or standardized DEGURBA; national definitions change."},
    "EG.ELC.ACCS.ZS":{"unit":"percent_of_population","hint":"Access to electricity","base_year":None,
                     "comparability":"SDG 7.1.1 access estimate, not generation, grid reliability, installed capacity or uptime."},
    "IT.NET.USER.ZS":{"unit":"percent_of_in_scope_individuals","hint":"Individuals using the Internet","base_year":None,
                      "comparability":"Individuals who used Internet in the previous 3 months, not subscriptions/network reach; cite ITU. Direct ITU terms are separate."},
}
START,END,PAGE=1960,2026,350
MAX_GETS=24; MAX_BYTES=6_000_000; WORKERS=3
LICENSE_SCOPE="Exact WDI indicator marked CC BY 4.0, World Bank supplemental terms and third-party exceptions apply; never infer rights to external/direct source."

def spec(code,source_row):
    if source_row["id"]!=code or source_row.get("source",{}).get("id")!=SOURCE:
        raise ValueError(f"{code}: indicator source mismatch")
    d=SERIES[code]
    if d["hint"].lower() not in source_row["name"].lower():
        raise ValueError(f"{code}: indicator title/constant-base drift; review before reuse")
    return {**d,"code":code,"title":source_row["name"],"published_api_unit":source_row.get("unit"),
            "definition":source_row.get("sourceNote"),"source_providers":source_row.get("sourceOrganization"),
            "indicator_url":f"https://data.worldbank.org/indicator/{code}",
            "glossary_url":f"https://databank.worldbank.org/metadataglossary/world-development-indicators/series/{code}",
            "license_url":LICENSE,"binding_terms_url":TERMS,"reuse_scope":LICENSE_SCOPE,
            "attribution":f"The World Bank: World Development Indicators, {source_row['name']} ({code}): {source_row.get('sourceOrganization') or 'World Bank listed publishers'}"}

def observation(r,scope,first,last):
    code=(r.get("indicator") or {}).get("id"); economy=r.get("countryiso3code"); yr=r.get("date")
    if code not in SERIES or economy not in scope or not isinstance(yr,str) or not re.fullmatch(r"[0-9]{4}",yr) or not first<=int(yr)<=last:
        raise ValueError("unexpected code/economy/year")
    if "value" not in r:raise ValueError("value property missing from returned row")
    value=r["value"]
    if value is not None and (isinstance(value,bool) or not isinstance(value,(int,float)) or not math.isfinite(value)):
        raise ValueError("nonfinite/non numeric observation")
    status=r.get("obs_status"); kind="missing_reported" if value is None else "forecast_flagged_by_provider" if status=="F" else "published_value_status_unspecified"
    u=SERIES[code]["unit"]
    return {"source_system":"world_bank_wdi","source_id":SOURCE,"indicator_id":code,"economy_id":economy,
            "economy_label":(r.get("country") or {}).get("value"),"year":int(yr),"value":value,
            "raw_unit":r.get("unit"),"normalized_unit":u,"base_year_for_constant_prices":SERIES[code]["base_year"],
            "raw_observation_status":status,"decimal":r.get("decimal"),"observation_kind":kind,
            "availability":"explicit_null" if value is None else "numeric",
            "domain_warning":"outside expected percent 0–100; not clipped" if value is not None and u.startswith("percent_") and not 0<=value<=100 else None}

def make_report(client=get,choices=ECONOMIES,first=START,last=END):
    if not choices or len(choices)>10 or len(set(choices))!=len(choices) or any(not re.fullmatch(r"[A-Z]{3}",v) for v in choices) or not START<=first<=last<=2100:
        raise ValueError("bounded sample: up to ten unique provider economy codes, sensible fixed year range")
    start=dt.datetime.now(dt.timezone.utc).isoformat(); t=time.monotonic()
    work=[("publisher-country-roster",url("/country",format="json",per_page=300,page=1)),
          ("wdi-source-roster",url("/sources/2/country",format="json",per_page=300,page=1))]
    work.extend(("meta-"+k,url("/indicator/"+k,source=SOURCE,format="json")) for k in SERIES)
    ep="/country/"+";".join(choices)+"/indicator/"+";".join(SERIES)
    def obs_url(p):return url(ep,source=SOURCE,date=f"{first}:{last}",format="json",per_page=PAGE,page=p)
    work.append(("page-001",obs_url(1)))
    def fetch(one):
        name,u=one; b=client(u);return name,u,b
    def collect(tasks):
        with concurrent.futures.ThreadPoolExecutor(WORKERS) as ex:
            for n,u,b in ex.map(fetch,tasks):
                raw[n]=b;links[n]=u
                if sum(len(x) for x in raw.values())>MAX_BYTES:raise ValueError("combined successful body ceiling")
    raw={}; links={};collect(work)
    roster,_=parse_rosters(raw["publisher-country-roster"],raw["wdi-source-roster"])
    for k in choices:
        if k not in roster or roster[k]["kind"]!="publisher_economy":
            raise ValueError("sample must use confirmed publisher economies, not aggregates")
    specs={}
    for k in SERIES:
        meta,rows=page(raw["meta-"+k])
        if len(rows)!=1:raise ValueError("missing exact indicator metadata")
        specs[k]=spec(k,rows[0])
    h,_=page(raw["page-001"])
    expected=(int(h["pages"]),int(h["total"]),str(h.get("sourceid")),str(h.get("lastupdated")),int(h["per_page"]))
    if not 1<=expected[0]<=MAX_GETS-8 or expected[2] not in (SOURCE,"None") or expected[4]!=PAGE:raise ValueError("unexpected page plan/source")
    collect([(f"page-{n:03}",obs_url(n)) for n in range(2,expected[0]+1)])
    obs={}
    for n in range(1,expected[0]+1):
        m,rows=page(raw[f"page-{n:03}"])
        k=(int(m["pages"]),int(m["total"]),str(m.get("sourceid")),str(m.get("lastupdated")),int(m["per_page"]))
        if k!=expected or int(m["page"])!=n or len(rows)>PAGE:raise ValueError("unstable provider vintage/pagination")
        for r in rows:
            x=observation(r,choices,first,last)
            key=x["indicator_id"],x["economy_id"],x["year"]
            if key in obs:raise ValueError("duplicate observation or repeated page")
            obs[key]=x
    if len(obs)!=expected[1]:raise ValueError("pagination incomplete")
    coverage={}; yrs=range(first,last+1)
    def stats(rr,total):
        vals=[x for x in rr if x["availability"]=="numeric"]
        return {"returned_rows":len(rr),"numeric":len(vals),"explicit_nulls":len(rr)-len(vals),
                "not_returned":total-len(rr),"forecast_flags":sum(x["raw_observation_status"]=="F" for x in rr),
                "domain_warnings":sum(bool(x["domain_warning"]) for x in rr)}
    for k in SERIES:
        rr=[o for o in obs.values() if o["indicator_id"]==k]; sp={}
        for c in choices:
            vals=[obs[k,c,y] for y in yrs if (k,c,y) in obs]; f=[x["year"] for x in vals if x["availability"]=="numeric"]
            sp[c]={**stats(vals,len(yrs)),"first_numeric_year":min(f,default=None),"last_numeric_year":max(f,default=None),
                   "explicit_null_years":[x["year"] for x in vals if x["availability"]=="explicit_null"],
                   "not_returned_years":[y for y in yrs if (k,c,y) not in obs]}
        coverage[k]={**stats(rr,len(choices)*len(yrs)),
                     "raw_observation_statuses":dict(collections.Counter(str(x["raw_observation_status"]) for x in rr)),
                     "raw_units":dict(collections.Counter(str(x["raw_unit"]) for x in rr)),
                     "by_economy":sp,"by_year":{str(y):stats([obs[k,c,y] for c in choices if (k,c,y) in obs],len(choices)) for y in yrs}}
    ordered=[obs[k] for k in sorted(obs)]
    data=encode({"schema":"civilization_os_wdi_multi_indicator_sample_v1","source_id":SOURCE,
                 "last_updated_as_reported":expected[3],"observations":ordered,
                 "complete_for_validated_query_not_global":True})
    estimate_rows=len(roster)*66*len(SERIES)
    page_bytes=sum(len(raw[k]) for k in raw if k.startswith("page-"))
    estimate={"scenario":"266 publisher roster codes including aggregates × 66 returned years × 6, modelled from Issue #4 population; not measured worldwide.",
              "rows_working_estimate":estimate_rows,
              "max_grid_if_all_67_requested_years_present":len(roster)*67*len(SERIES),"observation_logical_gets_if_page_size_1000":math.ceil(estimate_rows/1000),
              "metadata_logical_gets":8,"response_body_bytes_estimate_based_on_sample_row_weight":round(estimate_rows*(page_bytes/max(len(obs),1))),
              "warning":"Provider series and page weights can differ. This is a separate large batch, outside the bounded sample limit; no price or SLA quoted."}
    report={"schema":"civilization_os_wdi_multi_indicator_verification_v1","retrieved_at_utc":start,
            "source_id":SOURCE,"batch_reported_sourceid":h.get("sourceid"),
            "source_selection_evidence":"Explicit source=2 query and exact per-indicator source=2 metadata; combined API may report null sourceid.",
            "reported_release_vintage":expected[3],"first_year_requested":first,"last_year_requested":last,
            "sample_only":True,"sample_roster":{k:roster[k] for k in choices},
            "source2_roster_size":len(roster),"metadata":specs,"rows":len(obs),"coverage":coverage,
            "actual":{"logical_gets":len(raw),"observation_pages":expected[0],"observations_per_page_limit":PAGE,
                      "successful_response_body_bytes":sum(len(b) for b in raw.values()),"sample_observation_body_bytes":page_bytes,
                      "elapsed_seconds":round(time.monotonic()-t,3),"parallelism_limit":WORKERS,"within_byte_budget":MAX_BYTES},
            "input_hashes":{n:{"url":links[n],"sha256":digest(b),"bytes":len(b)} for n,b in raw.items()},
            "normalized_sha256":digest(data),"normalized_bytes":len(data),"global_retrieval_estimate":estimate,
            "api_documentation_url":DOC,"revision_evidence_url":REVISION,"full_values_committed_to_git":False}
    return raw,data,report

if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__);p.add_argument("--out",type=Path,required=True)
    p.add_argument("--economies",nargs="+",default=ECONOMIES);p.add_argument("--first",type=int,default=START);p.add_argument("--last",type=int,default=END)
    a=p.parse_args();raw,data,summary=make_report(choices=a.economies,first=a.first,last=a.last)
    v=a.out/"vintages"/summary["normalized_sha256"]; run_id=digest(encode(summary)); replay=v/"runs"/run_id
    for k,b in raw.items():save(replay/"raw"/(k+".json"),b)
    save(replay/"provenance.json",encode(summary));save(v/"sample.json",data)
    save(a.out/"provenance.json",encode(summary));save(a.out/"latest.json",encode({"sample":f"vintages/{summary['normalized_sha256']}/sample.json","run":run_id}))
    print(json.dumps({"rows":summary["rows"],"actual":summary["actual"],"global_estimate":summary["global_retrieval_estimate"]}))
