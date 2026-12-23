"""Pinned FAOSTAT FBS release, selected products and elements. Preserve source flags."""
import argparse,csv,hashlib,io,json,math,zipfile,collections
from pathlib import Path
PIN="0543004bacfcb0edef6637febb836a082828bf5016f86e3da735ff2734d2751a"
URL="https://bulks-faostat.fao.org/production/FoodBalanceSheets_E_All_Data_(Normalized).zip"
ITEMS="2901 2905 2511 2514 2807 2513 2943 2948 2949 2960 2914 2918 2919".split()
ELEMENTS="5511 5611 5911 5072 5301 5521 5527 5123 5131 5154 5170 5171 5142 645 664 674 684 501 502".split()
UNITS={e:"1000 t" for e in ELEMENTS[:13]}|{"645":"kg/cap","664":"kcal/cap/d","674":"g/cap/d","684":"g/cap/d","501":"%","502":"%"}
def build(path):
    assert hashlib.sha256(path.read_bytes()).hexdigest()==PIN
    root=Path(__file__).resolve().parents[1]
    raw=(root/"data/ne110.countries.json").read_bytes()
    assert hashlib.sha256(raw).hexdigest()=="6866c877d39cba9c357620878839b336d569f8c662d3cfab4cb1dbe2d39c977f"
    geo=collections.defaultdict(list)
    for f in json.loads(raw)["features"]:
        p=f["properties"];m=p["ISO_N3"]
        if isinstance(m,str) and len(m)==3 and m.isdigit() and m==p["UN_A3"] and p["ISO_A3"] not in ("-99","FRA","NOR","XKX","CHN") and len(p["ISO_A3"])==3 and len(p["ISO_A2"])==2 and p["ISO_A2"].isalpha():
            geo[m].append(["ne:"+str(p["NE_ID"]),p["ISO_A3"],p["ISO_A2"]])
    with zipfile.ZipFile(path) as z:
        def read(name):return list(csv.DictReader(io.StringIO(z.read("FoodBalanceSheets_E_"+name+".csv").decode("utf-8-sig"))))
        areas={a["Area Code"]:[a["Area Code"],a["M49 Code"].lstrip("'"),a["Area"]] for a in read("AreaCodes")}
        items={a["Item Code"]:a["Item"] for a in read("ItemCodes")}
        elements={a["Element Code"]:a["Element"] for a in read("Elements")}
        flags={a["Flag"]:a[next(k for k in a if k.strip()=="Description")] for a in read("Flags")}
        rows=collections.defaultdict(dict);counts=collections.Counter();n=0
        with io.TextIOWrapper(z.open("FoodBalanceSheets_E_All_Data_(Normalized).csv"),encoding="utf-8-sig",newline="") as src:
            for r in csv.DictReader(src):
                i,e=r["Item Code"],r["Element Code"]
                if i not in ITEMS or e not in ELEMENTS:continue
                a,y=r["Area Code"],int(r["Year"]);f=r["Flag"]
                assert a in areas and r["Area Code (M49)"].lstrip("'")==areas[a][1] and 2010<=y<=2024 and r["Year Code"]==str(y) and r["Unit"]==UNITS[e] and f in flags and not r["Note"]
                assert r["Item"]==items[i] and r["Element"]==elements[e]
                v=float(r["Value"]) if r["Value"] else None
                assert v is None or math.isfinite(v)
                assert f!="L" or v is None
                k=(a,y,i);assert e not in rows[k]
                rows[k][e]=[int(v) if v is not None and v.is_integer() else v,f]
                counts[f]+=1;n+=1
    assert n==586559
    used={k[0] for k in rows};mcounts=collections.Counter(areas[a][1] for a in used)
    area_rows=[]
    for a in sorted(used,key=int):
        r=areas[a];m=r[1];match=geo.get(m,[])
        # FAOSTAT aggregates have area codes >=5000; conditional placement only.
        anchor=match[0] if int(a)<5000 and mcounts[m]==1 and len(match)==1 else None
        area_rows.append(r+[anchor])
    result={"schema":"civilization_os_food_balance_v1","source":URL,"source_sha256":PIN,"release":"2026-11-23","first":2010,"last":2024,"items":[[i,items[i]] for i in ITEMS],"elements":[[e,elements[e],UNITS[e]] for e in ELEMENTS],"flags":flags,"areas":area_rows,"counts":dict(counts),"rows":[[a,y,i,[cells.get(e) for e in ELEMENTS]] for (a,y,i),cells in sorted(rows.items(),key=lambda x:(int(x[0][0]),x[0][1],ITEMS.index(x[0][2])))]}
    return result
if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__);p.add_argument("source",type=Path);p.add_argument("output",type=Path);a=p.parse_args()
    d=build(a.source);b=(json.dumps(d,ensure_ascii=False,separators=(",",":"),allow_nan=False)+"\n").encode();a.output.write_bytes(b);print(len(b),hashlib.sha256(b).hexdigest(),len(d["areas"]),len(d["rows"]),sum(x[3] is not None for x in d["areas"]),d["counts"],flush=True)
