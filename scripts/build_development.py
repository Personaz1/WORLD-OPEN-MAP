"""Build the source inventory and a reproducible WDI development snapshot.

The inventory is metadata only. Discovery/probe/contract status never confers
ingestion or public redistribution permission. No generic URL execution.
"""
import argparse
import hashlib
import json
import math
import subprocess
from pathlib import Path

DOT = "8f27cd54c1abfc88f759e76dd22d65c414aea7ec"
FILES = {
 "research/dot/catalog/sources.json":"cd2ba153341e7347735fabb028d81a955cb90da80857198d2fd31f017c82bd78",
 "research/dot/catalog/world-bank.json":"2fa2eff033aa9cc42bac490970d553dbc12260a1c3fed15b15b79328efccfbcf",
 "research/dot/connectors/index.json":"2f2032b4faae4110488d632a98bf6ad2f18cf618416a1000c5c91864eb3a7d01",
 "research/dot/history/wdi-multi-indicator-contract.json":"f4d7b3cafce5e94d54a193f0d0db60d2dbdbe2f2475cca2244b037671f37c056",
}
PINS = {
 "EG.ELC.ACCS.ZS":"e0c25883f2978b54df7a8ce583d5896c637b96a9ebd24e95b0b1963e5852b050",
 "IT.NET.USER.ZS":"1c2eba862b0ab9c0523e793297b505be530c825bf63b18c7f6ae73bbf44c1ca7",
 "NY.GDP.PCAP.PP.KD":"f175c801298a3b3c2c391efefa50c378e5c3b56d3b754276a51a095640d116e5",
 "SP.DYN.LE00.IN":"bbd3afdd345811c2c401fa961b130887cf06d79805b1aff556b4fa8af589f7b0",
 "SP.URB.TOTL.IN.ZS":"59d3842ab7258444886d623bf92d924ea199969cabe18f0fad6993c967107a8a",
}
ROSTER="eef3fa77de0324a4640e1667847d494be703b175dae0e5f5155c59f7b7321ae9"
FIRST,LAST=1960,2025

def read_pinned(raw,pin):
    if hashlib.sha256(raw).hexdigest()!=pin:
        raise ValueError("Source pin mismatch")
    return json.loads(raw)

def dot_file(root,path):
    raw=subprocess.check_output(["git","-C",str(root),"show",DOT+":"+path])
    return read_pinned(raw,FILES[path])

def inventory(root):
    base_raw=(root/"data/sources.json").read_bytes()
    base=json.loads(base_raw)
    dots=dot_file(root,"research/dot/catalog/sources.json")+dot_file(root,"research/dot/catalog/world-bank.json")
    contracts=dot_file(root,"research/dot/connectors/index.json")["sources"]
    index={r["id"]:r for r in contracts}
    if len(index)!=100 or len(dots)!=2147 or len({r["id"] for r in dots})!=len(dots):
        raise ValueError("Unexpected DOT inventory")
    rows=[]
    for r in base:
        rows.append({"id":"foundation:"+r["source_id"],"title":r["indicator"],"provider":r["publisher"],
          "family":r["domain"],"official_url":r["url"],"license":r["license"],"verification":"foundation_reviewed" if r.get("verified") is True else "foundation_unverified",
          "state":"metadata_only","origin":"foundation","source_name":r["source_name"],"notes":r.get("caveat","")})
    for r in dots:
        c=index.get(r["id"])
        rows.append({"id":"dot:"+r["id"],"title":r["title"],"provider":r["provider"],"family":r["theme"],
          "official_url":r["official_url"],"license":r["license"],"verification":r["verification"],
          "state":"metadata_only","origin":"dot","provider_dataset_id":r["provider_dataset_id"],
          "checked_utc":r["checked_utc"],"evidence":r["evidence"],"notes":r["restrictions"],
          "contract":c["path"] if c else None,"contract_gate":c["release_gate"] if c else None})
    # Contracts may reference candidate datasets not present in the two catalog files.
    for c in contracts:
        if c["id"] not in {r["id"] for r in dots}:
            rows.append({"id":"dot-contract:"+c["id"],"title":c["title"],"provider":c["provider"],"family":c["theme"],
              "official_url":None,"license":None,"verification":c["verification"],"state":"metadata_only","origin":"dot_contract",
              "contract":c["path"],"contract_gate":c["release_gate"]})
    if len({r["id"] for r in rows})!=len(rows):
        raise ValueError("Duplicate inventory ID")
    return {"schema":"civilization_os_source_inventory_v1","dot_commit":DOT,"dot_inputs":FILES,
        "foundation_sha256":hashlib.sha256(base_raw).hexdigest(),"contract_count":len(index),"rows":rows,
        "scope":"Registry entries, not distinct APIs. Overlap retained; no automatic equivalence, execution or publication authorization."}

def development(root,source):
    roster=read_pinned((root/"atlas/samples/wdi-trade.json").read_bytes(),ROSTER)
    entries={r["code2"]:{k:r[k] for k in ("code","code2","name","kind")} for r in roster["series"]}
    if len(entries)!=266:raise ValueError("Invalid roster")
    contracts=dot_file(root,"research/dot/history/wdi-multi-indicator-contract.json")["indicator_contracts"]
    series={k:[[None]*(LAST-FIRST+1) for _ in PINS] for k in entries}
    sources={};counts=[]
    for i,(code,pin) in enumerate(PINS.items()):
        meta,rows=read_pinned((source/(code+".json")).read_bytes(),pin)
        if meta["pages"]!=1 or meta["total"]!=17556 or len(rows)!=17556 or meta["sourceid"]!="2" or meta["lastupdated"]!="2026-11-11":
            raise ValueError("Incomplete or changed release")
        seen=set();count=0
        contract=contracts[code]
        if contract["license_url"]!="https://creativecommons.org/licenses/by/4.0/":raise ValueError("Unreviewed license")
        for r in rows:
            area=r["country"]["id"];year=int(r["date"]);v=r["value"];e=entries[area]
            if ((area,year) in seen or not FIRST<=year<=LAST or r["indicator"]["id"]!=code or r["obs_status"]!="" or
                (r["countryiso3code"]!=e["code"] and not (r["countryiso3code"]=="" and e["kind"]=="publisher_aggregate")) or
                (v is not None and (type(v) not in (int,float) or not math.isfinite(v) or v<0 or (code.endswith(".ZS") and v>100) or (code=="SP.DYN.LE00.IN" and v>125)))):
                raise ValueError("Invalid observation")
            seen.add((area,year));series[area][i][year-FIRST]=v;count+=v is not None
        counts.append(count)
        sources[code]={**contract,"source_sha256":pin,"api_url":"https://api.worldbank.org/v2/country/all/indicator/"+code+"?date=1960:2025&format=json&per_page=20000&source=2"}
    return {"schema":"civilization_os_development_v1","first":FIRST,"last":LAST,"release":"2026-11-11","dot_commit":DOT,
       "roster_sha256":ROSTER,"indicators":list(PINS),"sources":sources,"counts":counts,
       "series":[{**entries[k],"values":series[k]} for k in sorted(entries,key=lambda k:entries[k]["code"])]}

def write(path,doc):
    raw=(json.dumps(doc,ensure_ascii=False,separators=(",",":"),allow_nan=False)+"\n").encode()
    path.write_bytes(raw)
    print(path,len(raw),hashlib.sha256(raw).hexdigest())

if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__);p.add_argument("source",type=Path);p.add_argument("--root",type=Path,default=Path(__file__).resolve().parents[1]);a=p.parse_args()
    inv=inventory(a.root);dev=development(a.root,a.source)
    print("Inventory records:",len(inv["rows"]),"contracts:",inv["contract_count"],"WDI counts:",dev["counts"],"total:",sum(dev["counts"]))
    write(a.root/"atlas/samples/source-inventory.json",inv)
    write(a.root/"atlas/samples/development.json",dev)
