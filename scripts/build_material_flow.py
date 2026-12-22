"""Reproduce the EU27 material flow snapshot from the pinned Eurostat JSON-stat payload."""
import argparse, hashlib, json, math
from pathlib import Path
PIN="e6f1f988380b228ac790015f0146d35d9c9e1438f7a8f968952f3bb3a3874416"
CODES=sorted("EU27_2020 AT BE BG CY CZ DE DK EE EL ES FI FR HR HU IE IT LT LU LV MT NL PL PT RO SE SI SK".split())
FLOWS="DE IMP EXP DMC DMI PTB".split()
MATERIALS="TOTAL MF1 MF2 MF3 MF4 MF5 MF6 MF111 MF13 MF21 MF221 MF222 MF227 MF34 MF36 MF38 MF421 MF422 SM_RAW SM_SFIN SM_FIN".split()
FLAGS={"m","i","|C","e","b","b|C"}
def build(path):
    raw=path.read_bytes()
    if hashlib.sha256(raw).hexdigest()!=PIN:raise ValueError("Source checksum")
    d=json.loads(raw)
    if d["id"]!=["freq","indic_env","material","unit","geo","time"] or d["size"]!=[1,6,21,1,36,36] or d["updated"]!="2026-07-02T11:00:00+0200":raise ValueError("Source dimensions")
    ix={k:d["dimension"][k]["category"]["index"] for k in d["id"]}
    if ix["unit"]!={"THS_T":0} or ix["freq"]!={"A":0} or set(ix["indic_env"])!=set(FLOWS) or set(ix["material"])!=set(MATERIALS) or ix["time"]!={str(y):y-1990 for y in range(1990,2026)}:raise ValueError("Source categories")
    for k,n in zip(d["id"],d["size"]):
        if sorted(ix[k].values())!=list(range(n)):raise ValueError("Source index")
    for pos,v in d["value"].items():
        if not pos.isdigit() or not 0<=int(pos)<math.prod(d["size"]) or type(v) not in (int,float) or not math.isfinite(v):raise ValueError("Invalid source value")
    for pos,f in d["status"].items():
        if not pos.isdigit() or not 0<=int(pos)<math.prod(d["size"]) or f not in FLAGS:raise ValueError("Invalid flag")
    areas=[];counts={"numeric":0,"missing":0,"flagged":0}
    for c in CODES:
        rows=[]
        for y in range(36):
            row=[]
            for m in MATERIALS:
                for f in FLOWS:
                    pos=str(((ix["indic_env"][f]*21+ix["material"][m])*36+ix["geo"][c])*36+y)
                    v=d["value"].get(pos);flag=d["status"].get(pos)
                    if f in ("DE","IMP","EXP","DMI") and v is not None and v<0:raise ValueError("Negative gross flow")
                    counts["numeric" if v is not None else "missing"]+=1;counts["flagged"]+=flag is not None
                    row.append([v,flag] if flag else v)
            rows.append(row)
        areas.append({"code":c,"kind":"aggregate" if c=="EU27_2020" else "member","rows":rows})
    return {"schema":"civilization_os_material_flow_v1","source":"https://ec.europa.eu/eurostat/databrowser/view/env_ac_mfa/default/table","method":"https://ec.europa.eu/eurostat/cache/metadata/en/env_ac_mfa_sims.htm","source_sha256":PIN,"updated":d["updated"],"first":1990,"last":2025,"unit":"THS_T","flows":FLOWS,"materials":MATERIALS,"labels":{m:d["dimension"]["material"]["category"]["label"][m] for m in MATERIALS},"counts":counts,"areas":areas}
if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__);p.add_argument("source",type=Path);p.add_argument("output",type=Path);a=p.parse_args();d=build(a.source);b=(json.dumps(d,ensure_ascii=False,separators=(",",":"),allow_nan=False)+"\n").encode();a.output.write_bytes(b);print(len(b),hashlib.sha256(b).hexdigest(),d["counts"])
