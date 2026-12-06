"""Issue #7: verify three licensed samples and bilateral trade without exposing raw trade values."""
import argparse, datetime as dt, hashlib, json, os, re, tempfile, time
from pathlib import Path
import urllib.error, urllib.request
from world_systems import paired_urban_internet, energy_per_person, electricity_window, trade_response, accounting_scenario,hypothetical_transfer

START,END="2025-01-15T00:00Z","2025-01-15T02:00Z"
YEAR=2024
BASE_TRADE="https://comtradeapi.un.org/public/v1/preview/C/A/HS"
BASE_ENERGY="https://api.energy-charts.info/v2/"
ENERGY_END="?country=es&start=2025-01-15T00%3A00Z&end=2025-01-15T02%3A00Z"
URLS={"cbpf":BASE_ENERGY+"cbpf"+ENERGY_END,"cbet":BASE_ENERGY+"cbet"+ENERGY_END,
      "esp251-simple":BASE_TRADE+"?reporterCode=724&period=2023&partnerCode=251&cmdCode=TOTAL&flowCode=X",
      "fra724-simple":BASE_TRADE+"?reporterCode=251&period=2023&partnerCode=724&cmdCode=TOTAL&flowCode=X"}

def read(p,size=30_000_000):
    with p.open("rb") as f:b=f.read(size+1)
    if not b or len(b)>size:raise ValueError("empty or oversized local input")
    return b

def sha(b):return hashlib.sha256(b).hexdigest()

def encode(x):return (json.dumps(x,ensure_ascii=False,allow_nan=False,indent=2,sort_keys=True)+"\n").encode()

def save(p,data):
    p.parent.mkdir(parents=True,exist_ok=True)
    with tempfile.NamedTemporaryFile(dir=p.parent,delete=False) as t:
        temp=Path(t.name)
        try:
            t.write(data);t.flush();os.fsync(t.fileno());t.close();os.replace(temp,p)
        finally: temp.unlink(missing_ok=True)

def ordinary_under(p,path):
    if not isinstance(path,str) or not re.fullmatch(r"[a-zA-Z0-9._/-]+",path) or path.startswith("/") or ".." in path.split("/"):
        raise ValueError("invalid input relative pointer")
    q=(p/path).resolve()
    if not q.is_relative_to(p.resolve()):raise ValueError("pointer outside private root")
    return q

def wdi_snapshot(root,which,fmt):
    l=json.loads(read(root/"latest.json",8192)); man=json.loads(read(root/"provenance.json",10_000_000))
    f=read(ordinary_under(root,l[which])); x=json.loads(f)
    if man["normalized_sha256"]!=sha(f) or x["schema"]!=fmt or str(x["source_id"])!="2":
        raise ValueError("WDI provenance/version mismatch")
    return x,man,sha(f)

def index(rs,keys):
    a={}
    for x in rs:
        z=tuple(x[k] for k in keys)
        if z in a:raise ValueError("duplicate source key")
        a[z]=x
    return a

class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,*_):raise ValueError("redirect refused")
def capture(root):
    root.mkdir(exist_ok=True,parents=True); info={}
    for k,url in URLS.items():
        now=dt.datetime.now(dt.timezone.utc).isoformat(); meta={"url":url,"retrieved_at_utc":now}
        try:
            u=urllib.request.Request(url,headers={"User-Agent":"Civilization OS Research; bounded public GET"})
            with urllib.request.build_opener(NoRedirect()).open(u,timeout=18) as r:b=r.read(800_001)
            if not b or len(b)>800_000:raise ValueError("flow response body ceiling")
            meta.update(http=r.status,sha256=sha(b),bytes=len(b));save(root/(k+".raw"),b)
        except urllib.error.HTTPError as ex:
            meta.update(http=ex.code,retry_after=ex.headers.get("Retry-After"))
        except (ValueError,OSError) as ex:meta["error"]=str(ex)
        info[k]=meta
        if k=="esp251-simple":
            # Never burst; after 429 do not attempt reverse in this default capture.
            if meta.get("http")==429:break
            time.sleep(3)
    save(root/"capture.json",encode(info));return info

def read_flow(root,k,logs):
    p=root/(k+".raw"); meta=logs.get(k,{})
    # A prior local file cannot be presented as a fresh response after a failed attempt.
    if not p.is_file() or meta.get("http")!=200 or meta.get("url")!=URLS[k]:
        return None,{**meta,"intended_url":URLS[k],"verified_http_payload":False}
    b=read(p,800_000)
    if meta.get("sha256") and meta["sha256"]!=sha(b):raise ValueError("flow capture SHA mismatch")
    return json.loads(b),{**meta,"verified_http_payload":True,"hash_scope":"exact HTTP body, retrieval timestamps/elapsed may differ",
                          "sha256":sha(b),"bytes":len(b),"raw_body_committed":False}

def run(cache,pilot_path,pop,wdi,flows,out):
    r=json.loads(read(pilot_path,5_000_000)); m=r["sources"]["energy"]["manifest"]
    key=m["normalized_sha256"]
    if not re.fullmatch(r"[a-f0-9]{64}",key):raise ValueError("bad Ember hash")
    b=read(cache/"objects"/(key+".json"))
    if sha(b)!=key or r["sources"]["energy"]["source"]!="energy":
        raise ValueError("Ember pilot provenance mismatch")
    energy=index(json.loads(b)["records"],("iso3","year"))
    wpp,popm,poph=wdi_snapshot(pop,"annual_series","civilization_os_wdi_annual_series_v1")
    ww,wdim,wdih=wdi_snapshot(wdi,"sample","civilization_os_wdi_multi_indicator_sample_v1")
    pi=index(wpp["rows"],("economy_id","year")); wi=index(ww["observations"],("indicator_id","economy_id","year"))
    expected=sorted(wdim["sample_roster"])
    energy_sample=[energy_per_person(energy.get((c,YEAR)),pi.get((c,YEAR)),YEAR,c) for c in ["BRA","ESP","FRA","IND","NOR","XKX","ZAF"]]
    urban=[paired_urban_internet(wi.get(("SP.URB.TOTL.IN.ZS",c,YEAR)),wi.get(("IT.NET.USER.ZS",c,YEAR)),YEAR,c) for c in expected]
    logs=json.loads(read(flows/"capture.json",1_000_000))
    elec=[]; tr=[]; upstream={}
    for k in URLS:
        d,meta=read_flow(flows,k,logs);upstream[k]=meta
        if d is None:continue
        if k in ("cbpf","cbet"):
            for neighbor in ("france","portugal"):
                elec.append(electricity_window(d,k,neighbor,START,END))
        else:
            codes=(724,251) if k=="esp251-simple" else (251,724)
            tr.append(trade_response(d,*codes))
    model=accounting_scenario(100,100,10,5,5,10_000_000,-0.1,0.02)
    model["two_area_transfer_example"]=hypothetical_transfer(8,model["balance_twh"],5,0.9)
    summary={"run_kind":"verified cached WDI/Ember publications, bounded keyless HTTP flow captures and local scenario arithmetic",
             "run_utc":dt.datetime.now(dt.timezone.utc).isoformat(),"energy_per_person":energy_sample,"urban_internet_pairs":urban,
             "electricity_windows":elec,"trade_edges_validation_only":tr,"hypothetical_model":model,
             "flow_requests":upstream,"limitations":["None of the sample n or windows is global.","Do not join a customs area or bidding-zone code to a political polygon by name.","No operational routing or plant data is used."],
             "input_hashes":{
                 "ember":{"normalized_sha256":key,"source_sha256":m["source_sha256"],"source_url":m["source_url"],
                          "measured_records":m["records"],"observed_snapshot_utc":r["observed_at_utc"]},
                 "wdi_population":{"normalized_sha256":poph,"reported_vintage":popm["last_updated_as_reported"],"indicator":popm["indicator_id"],
                                   "attribution":popm["attribution"]},
                 "wdi_paired":{"normalized_sha256":wdih,"reported_vintage":wdim["reported_release_vintage"],
                               "sources":{k:wdim["metadata"][k]["attribution"] for k in ("SP.URB.TOTL.IN.ZS","IT.NET.USER.ZS")}}},
             "raw_comtrade_values_committed":False}
    # Raw Comtrade bodies remain private. Export one aggregate fixture per verified permissive relation.
    samples={
        "energy-per-person-minimal":{"licence":"CC BY 4.0 with publisher exceptions; no claims about independently fetched upstream files",
          "attribution":["Ember — Yearly Electricity Data, annual generation","The World Bank: World Development Indicators, Population, total — UN Population Division, national statistical offices, Eurostat and UN Statistics Division"],
          "source_urls":[m["source_url"],"https://data.worldbank.org/indicator/SP.POP.TOTL"],"transforms":"Pilot totals / midyear estimate; rounded to 3 decimals; same years.",
          "rows":[q for q in energy_sample if q["economy"]=="ESP" and q["status"]=="qualified_derived"]},
        "urban-internet-minimal":{"licence":"CC BY 4.0 label for exact WDI series, subject to World Bank terms; no direct ITU data used",
          "attribution":[wdim["metadata"][v]["attribution"] for v in ("SP.URB.TOTL.IN.ZS","IT.NET.USER.ZS")],
          "source_urls":["https://data.worldbank.org/indicator/SP.URB.TOTL.IN.ZS","https://data.worldbank.org/indicator/IT.NET.USER.ZS"],
          "transforms":"Same economy/year pairing; units unchanged.",
          "rows":[q for q in urban if q["economy"]=="ESP" and q["status"]=="descriptive_pair"]},
        "electricity-integral-minimal":{"licence":"CC BY 4.0","attribution":"Energy-Charts.info / Fraunhofer ISE",
          "source_urls":[URLS["cbpf"],URLS["cbet"]],"transforms":"Derived GWh from 8 quarter-hour intervals; endpoint and non-bilateral sum excluded.",
          "rows":[q for q in elec if q["neighbour"]=="FR"]}}
    for label,q in samples.items():
        if q["rows"]:
            q["license_url"]="https://creativecommons.org/licenses/by/4.0/"
            q["source_credentials_used"]=False
            save(out/"samples"/(label+".json"),encode(q))
    save(out/"world-systems-results.json",encode(summary))
    print(json.dumps({"energy_pairs":len([x for x in energy_sample if x["status"]=="qualified_derived"]),
                      "urban_pairs":len([x for x in urban if x["status"]=="descriptive_pair"]),
                      "electricity_windows":len(elec),"trade_edges":len([x for x in tr if x["status"]=="payload_verified_value_withheld"])}))
    return summary

if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__)
    for n in ("pilot-cache","pilot-report","population","wdi-six","flows","out"):p.add_argument("--"+n,type=Path,required=True)
    p.add_argument("--capture-flows",action="store_true");a=p.parse_args()
    if a.capture_flows:capture(a.flows)
    run(a.pilot_cache,a.pilot_report,a.population,a.wdi_six,a.flows,a.out)
