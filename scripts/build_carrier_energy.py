"""Pinned Eurostat energy products and supply accounts, fixed EU27 scope."""
import json, hashlib, argparse, math
from pathlib import Path
CODES=sorted("EU27_2020 AT BE BG CY CZ DE DK EE EL ES FI FR HR HU IE IT LT LU LV MT NL PL PT RO SE SI SK".split())
PRODUCTS="TOTAL C0000X0350-0370 C0350-0370 P1000 S2000 G3000 O4000XBIO RA000 W6100_6220 N900H E7000 H8000".split()
SECTORS="FC_E FC_IND_E FC_TRA_E FC_OTH_CP_E FC_OTH_HH_E FC_OTH_AF_E FC_OTH_FISH_E FC_OTH_NSP_E".split()
BALANCE="PPRD RCV_RCY IMP EXP STK_CHG GAE INTMARB INTAVI TI_E TI_NE TO NRG_E DL FC_NE FC_E".split()
SPECS={"sectors":("929f56a47c2c5f0ea696dc079f5ac2d73fd882b71bb2983eb9613bd669c9de6c",SECTORS,PRODUCTS,116058),"balance":("128a3788436968bef4b957ed60e05e67305035098b9da1ea6d0debf9c15f0536",BALANCE,["TOTAL"],20010)}
def build(root):
    areas={c:{"code":c,"kind":"aggregate" if c=="EU27_2020" else "member"} for c in CODES}
    sources={}
    for name,(pin,flows,products,n) in SPECS.items():
        raw=(root/(name+".json")).read_bytes()
        if hashlib.sha256(raw).hexdigest()!=pin:raise ValueError("Source pin")
        d=json.loads(raw)
        if d["id"]!=["freq","nrg_bal","siec","unit","geo","time"] or d["size"]!=[1,len(flows),len(products),1,41,35] or d["updated"]!="2026-08-27T11:00:00+0200" or len(d["value"])!=n:raise ValueError("Source dimensions")
        ix={k:d["dimension"][k]["category"]["index"] for k in d["id"]}
        if ix["freq"]!={"A":0} or ix["unit"]!={"TJ":0} or set(ix["nrg_bal"])!=set(flows) or set(ix["siec"])!=set(products) or ix["time"]!={str(y):y-1990 for y in range(1990,2025)}:raise ValueError("Source categories")
        for k,size in zip(d["id"],d["size"]):
            if sorted(ix[k].values())!=list(range(size)):raise ValueError("Source index")
        flags=d.get("status",{})
        if set(flags.values())-{"m"} or set(flags)&set(d["value"]):raise ValueError("Unexpected flags")
        for i,v in d["value"].items():
            if not i.isdigit() or not 0<=int(i)<math.prod(d["size"]) or type(v) not in (int,float) or not math.isfinite(v):raise ValueError("Source value")
        count=missing=0
        for c in CODES:
            rows=[]
            for y in range(35):
                row=[]
                for f in flows:
                    for p in products:
                        pos=str(((ix["nrg_bal"][f]*len(products)+ix["siec"][p])*41+ix["geo"][c])*35+y)
                        v=d["value"].get(pos)
                        if v is not None and name=="sectors" and v<0:raise ValueError("Negative final energy")
                        row.append(v if v is not None else "m" if flags.get(pos)=="m" else None)
                        count+=v is not None;missing+=flags.get(pos)=="m"
                rows.append(row)
            areas[c][name]=rows
        sources[name]={"sha256":pin,"numeric":count,"flag_m":missing,"source_numeric":n,"flows":flows,"products":products,"unit":"TJ"}
    return {"schema":"civilization_os_carrier_energy_v1","source":"https://doi.org/10.2908/NRG_BAL_C","updated":"2026-08-27T11:00:00+0200","first":1990,"last":2024,"sources":sources,"areas":list(areas.values()),"scope":"Fixed EU27 members and published aggregate; Eurostat adaptation, not Eurostat responsibility. Published zero is ambiguous under source methodology."}
if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__);p.add_argument("source",type=Path);p.add_argument("output",type=Path);a=p.parse_args()
    d=build(a.source);b=(json.dumps(d,ensure_ascii=False,separators=(",",":"),allow_nan=False)+"\n").encode();a.output.write_bytes(b);print(len(b),hashlib.sha256(b).hexdigest(),d["sources"])
