"""Build reviewed agricultural WDI archive; preserve all source values and missing years."""
import json, hashlib, math, argparse
from pathlib import Path
PINS={'AG.LND.AGRI.K2': '7805a9c00e14050014bdd981338a84a1ac64da0904e0d5571f948c85a55c2cf0', 'AG.LND.ARBL.HA': '2e67a7c1f4cdc9c9f21aa3242eb0d0b3279932abdbac546a80118b70929e66ef', 'AG.LND.IRIG.AG.ZS': '35813094f73e91186e9d3f35bf8044c8adc0635ddeca0c1f55e47857baa18ece', 'AG.PRD.CREL.MT': 'a99397727715760bc0dfa2fa1086c7012bb075f8ca01adc0973d14b0b61845d7', 'AG.YLD.CREL.KG': '3f1f1ab8311df0f73a342e8dd0224a6fe96b9672b2bb9a626d6f1706aed8b3ef', 'AG.LND.CREL.HA': 'a377b8a3630dc2215366f7e2134f49cb227ae58ecd21d53fe310963c1035b80a'}
def build(root,source):
    roster=(root/"atlas/samples/wdi-trade.json").read_bytes()
    assert hashlib.sha256(roster).hexdigest()=="eef3fa77de0324a4640e1667847d494be703b175dae0e5f5155c59f7b7321ae9"
    entries={r["code2"]:{k:r[k] for k in ("code","code2","name","kind")} for r in json.loads(roster)["series"]}
    assert len(entries)==266
    values={k:[[None]*66 for _ in PINS] for k in entries};sources={};counts=[]
    for i,(code,pin) in enumerate(PINS.items()):
        b=(source/(code+".json")).read_bytes();assert hashlib.sha256(b).hexdigest()==pin
        meta,rows=json.loads(b);assert meta["pages"]==1 and meta["total"]==len(rows)==17556 and meta["sourceid"]=="2" and meta["lastupdated"]=="2026-11-11"
        seen=set();count=0
        for r in rows:
            area=r["country"]["id"];e=entries[area];year=int(r["date"]);v=r["value"]
            assert (area,year) not in seen and 1960<=year<=2025 and r["indicator"]["id"]==code and r["obs_status"]=="" and (r["countryiso3code"]==e["code"] or r["countryiso3code"]=="" and e["kind"]=="publisher_aggregate")
            assert v is None or type(v) in (int,float) and math.isfinite(v) and v>=0 and (code!="AG.LND.IRIG.AG.ZS" or v<=100)
            seen.add((area,year));values[area][i][year-1960]=v;count+=v is not None
        counts.append(count)
        sources[code]={"name":rows[0]["indicator"]["value"],"sha256":pin,"url":"https://data.worldbank.org/indicator/"+code,"api":"https://api.worldbank.org/v2/country/all/indicator/"+code+"?format=json&date=1960:2025&per_page=20000","attribution":"FAO via World Bank WDI","license_url":"https://creativecommons.org/licenses/by/4.0/"}
    return {"schema":"civilization_os_food_v1","release":"2026-11-11","first":1960,"last":2025,"codes":list(PINS),"counts":counts,"sources":sources,"series":[{**entries[k],"values":values[k]} for k in sorted(entries,key=lambda k:entries[k]["code"])]}
if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__);p.add_argument("source",type=Path);p.add_argument("output",type=Path);a=p.parse_args()
    b=(json.dumps(build(Path(__file__).resolve().parents[1],a.source),ensure_ascii=False,separators=(",",":"),allow_nan=False)+"\n").encode();a.output.write_bytes(b);print(len(b),hashlib.sha256(b).hexdigest(),json.loads(b)["counts"])
