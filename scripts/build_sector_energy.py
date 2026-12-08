"""Pinned Eurostat complete energy balances: EU27 final energy by sector.
Preserve publisher totals, source units and sparse cells. No inferred balance terms."""
import argparse
import hashlib
import json
import math
from pathlib import Path

SPECS={
 "electricity":("fcd28b4e60124eb4c99e0965e5cff63b92cff083a08f40b396679e9295622369","E7000","GWH"),
 "total":("83dd88bcdd88ac7127e3369c65afe79dfe0759dcebad5c5b080b1e5b77c73c91","TOTAL","TJ")
}
SECTORS=["FC_E","FC_IND_E","FC_TRA_E","FC_OTH_CP_E","FC_OTH_HH_E","FC_OTH_AF_E","FC_OTH_FISH_E","FC_OTH_NSP_E"]
CODES=sorted("EU27_2020 AT BE BG CY CZ DE DK EE EL ES FI FR HR HU IE IT LT LU LV MT NL PL PT RO SE SI SK".split())
RELEASE="2026-08-27T11:00:00+0200"
def build(root):
    sources,arrays,labels={}, {}, {}
    for key,(pin,siec,unit) in SPECS.items():
        raw=(root/(key+".json")).read_bytes()
        if hashlib.sha256(raw).hexdigest()!=pin:raise ValueError("Source checksum")
        doc=json.loads(raw)
        if doc["id"]!=["freq","nrg_bal","siec","unit","geo","time"] or doc["size"]!=[1,8,1,1,41,35] or doc["updated"]!=RELEASE or doc.get("status") or len(doc["value"])!=10672:raise ValueError("Unexpected JSON-stat dimensions, status or release")
        dims=doc["dimension"]
        ix={k:dims[k]["category"]["index"] for k in doc["id"]}
        if ix["freq"]!={"A":0} or ix["siec"]!={siec:0} or ix["unit"]!={unit:0} or ix["time"]!={str(y):y-1990 for y in range(1990,2025)} or set(ix["nrg_bal"])!=set(SECTORS):raise ValueError("Unexpected source categories")
        for k,size in zip(doc["id"],doc["size"]):
            if sorted(ix[k].values())!=list(range(size)):raise ValueError("Invalid dimension index")
        for i,v in doc["value"].items():
            if not i.isdigit() or not 0<=int(i)<11480 or type(v) not in (int,float) or not math.isfinite(v) or v<0:raise ValueError("Invalid source cell")
        labels[key]={c:dims["geo"]["category"]["label"][c] for c in CODES}
        arrays[key]={c:[[doc["value"].get(str((ix["nrg_bal"][s]*41+ix["geo"][c])*35+y)) for s in SECTORS] for y in range(35)] for c in CODES}
        if sum(v is not None for rows in arrays[key].values() for row in rows for v in row)!=7840:raise ValueError("Unexpected EU coverage")
        sources[key]={"sha256":pin,"siec":siec,"unit":unit,"updated":RELEASE,"observations":7840,"source_observations":10672,
         "api_url":"https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/nrg_bal_c?lang=EN&freq=A&unit="+unit+"&siec="+siec+"&nrg_bal="+ "&nrg_bal=".join(["FC_E","FC_IND_E","FC_TRA_E","FC_OTH_HH_E","FC_OTH_CP_E","FC_OTH_AF_E","FC_OTH_FISH_E","FC_OTH_NSP_E"])+"&sinceTimePeriod=1990&untilTimePeriod=2025"}
    assert labels["electricity"]==labels["total"]
    return {"schema":"civilization_os_sector_energy_v1","source":"https://doi.org/10.2908/NRG_BAL_C","reuse_url":"https://ec.europa.eu/eurostat/help/copyright-notice",
        "scope":"Fixed EU27 member selection plus publisher EU27_2020 aggregate; historical territory equivalence not certified. Excludes 13 other source areas. Adapted from Eurostat; Eurostat is not responsible for the adaptation.",
        "first":1990,"last":2024,"updated":RELEASE,"sectors":SECTORS,"sources":sources,
        "areas":[{"code":c,"name":labels["total"][c],"kind":"aggregate" if c=="EU27_2020" else "member","electricity":arrays["electricity"][c],"total":arrays["total"][c]} for c in CODES]}
if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__);p.add_argument("source",type=Path);p.add_argument("output",type=Path);a=p.parse_args()
    b=(json.dumps(build(a.source),ensure_ascii=False,separators=(",",":"),allow_nan=False)+"\n").encode()
    a.output.write_bytes(b);print(len(b),hashlib.sha256(b).hexdigest())
