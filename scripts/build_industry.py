"""Build the PRODCOM industrial reference slice, preserving native indicator fields."""
import json, hashlib, argparse, math
from pathlib import Path
CODES=sorted("EU27_2020 AT BE BG CY CZ DE DK EE GR ES FI FR HR HU IE IT LT LU LV MT NL PL PT RO SE SI SK".split())
PRODUCTS=["08112050","23511100","23511210","24102110"]
SOLD="PRODVAL PVALFLAG PVALBASE EXPVAL IMPVAL PRODQNT QNTUNIT PQNTFLAG PQNTBASE EXPQNT IMPQNT OWNPRODVAL OWNVALFLAG OWNVALBASE OWNPRODQNT OWNQNTFLAG OWNQNTBASE SCPRODVAL SCVALFLAG SCVALBASE SCPRODQNT SCQNTFLAG SCQNTBASE".split()
ACTUAL="APRODQNT QNTUNIT APQNTFLAG APQNTBASE".split()
SPECS={"sold":("sold-full.json","45c847760414b3d98dc5fde16441ac312d283812b4c4248d11df7a3d4e3e97f6",PRODUCTS,SOLD,"DS-059358"),"actual":("actual.json","7f9495201b00c0cb1a029a1dc65691d2728c7447f81a5ca8010ae2c1580216c0",PRODUCTS[:2],ACTUAL,"DS-059359")}
def build(root):
    areas={c:{"code":c,"kind":"aggregate" if c=="EU27_2020" else "member"} for c in CODES}
    sources={};labels={}
    for key,(filename,pin,products,indicators,dataset) in SPECS.items():
        raw=(root/filename).read_bytes()
        if hashlib.sha256(raw).hexdigest()!=pin:raise ValueError("Source pin")
        d=json.loads(raw)
        if d["id"]!=["freq","reporter","product","indicators","time"] or d["size"]!=[1,46,len(products),len(indicators),2] or d["updated"]!="2026-10-20T11:00:00+0200" or d["extension"]["id"]!=dataset or d.get("status"):raise ValueError("Source schema")
        ix={k:d["dimension"][k]["category"]["index"] for k in d["id"]}
        if ix["freq"]!={"A":0} or set(ix["product"])!=set(products) or set(ix["indicators"])!=set(indicators) or ix["time"]!={"2023":0,"2024":1}:raise ValueError("Source dimensions")
        for k,size in zip(d["id"],d["size"]):
            if sorted(ix[k].values())!=list(range(size)):raise ValueError("Source index")
        for p in products:
            label=d["dimension"]["product"]["category"]["label"][p]
            if p in labels and labels[p]!=label:raise ValueError("Label mismatch")
            labels[p]=label
        counts={"numeric":0,"text":0,"missing":0}
        for c in CODES:
            rows=[]
            for y in range(2):
                row=[]
                for p in products:
                    for i in indicators:
                        pos=str(((ix["reporter"][c]*len(products)+ix["product"][p])*len(indicators)+ix["indicators"][i])*2+y)
                        v=d["value"].get(pos)
                        if i=="QNTUNIT" and v!="KG":raise ValueError("Unexpected quantity unit")
                        if v is not None:
                            if i.endswith("FLAG"):
                                if not isinstance(v,str) or v not in (":C",":R",":E",":U","-"):raise ValueError("Unexpected flag")
                            elif i!="QNTUNIT" and (type(v) not in (int,float) or not math.isfinite(v) or v<0):raise ValueError("Invalid numeric value")
                        counts["missing" if v is None else "text" if isinstance(v,str) else "numeric"]+=1
                        row.append(v)
                rows.append(row)
            areas[c][key]=rows
        sources[key]={"dataset":dataset,"sha256":pin,"indicators":indicators,"products":products,"counts":counts,"source_url":"https://ec.europa.eu/eurostat/databrowser/view/"+dataset+"/default/table"}
    return {"schema":"civilization_os_industry_v1","updated":"2026-10-20T11:00:00+0200","first":2023,"last":2024,"labels":labels,"sources":sources,"areas":list(areas.values()),"scope":"Fixed EU27 members and published aggregate. Native unit KG, EUR. Source flags and rounding bases retained; no inferred factory or production data."}
if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__);p.add_argument("source",type=Path);p.add_argument("output",type=Path);a=p.parse_args();d=build(a.source);b=(json.dumps(d,ensure_ascii=False,separators=(",",":"),allow_nan=False)+"\n").encode();a.output.write_bytes(b);print(len(b),hashlib.sha256(b).hexdigest(),[(k,v["counts"]) for k,v in d["sources"].items()])
