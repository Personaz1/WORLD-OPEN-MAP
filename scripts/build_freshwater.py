"""Build reviewed freshwater WDI archive; preserve all source values and missing years."""
import json, hashlib, math, argparse
from pathlib import Path
PINS={
"ER.H2O.INTR.K3":"fef5c852a7ebd358aad27adb79cec9538a3e2f3756051ad1d448594ecc6f7732",
"ER.H2O.FWTL.K3":"d101b92c60216f96ccf63a058a1df63e35e617fb80efda8e2fecc625a9ddd149",
"ER.H2O.FWAG.ZS":"dd774172d13e6d06cd9c878f3ddb7553025d9fb9e5f095d945d72472a0712abb",
"ER.H2O.FWDM.ZS":"b75703d1a325ab0e385abd6106a0e9598b2eeac4b6873779851a28caefa86fb4",
"ER.H2O.FWIN.ZS":"154cc14ba4af67469f84130d15efe97f2f92e5e546a4d0309bc10b62726a21d8",
"ER.H2O.FWST.ZS":"85d49db4cf110e516a3a567eb4e9a7ff83f7f9d70c632fbecbf5a46e47c04174"}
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
            assert v is None or type(v) in (int,float) and math.isfinite(v) and v>=0
            seen.add((area,year));values[area][i][year-1960]=v;count+=v is not None
        counts.append(count)
        sources[code]={"name":rows[0]["indicator"]["value"],"sha256":pin,"url":"https://data.worldbank.org/indicator/"+code,"api":"https://api.worldbank.org/v2/country/all/indicator/"+code+"?format=json&date=1960:2025&per_page=20000","attribution":"FAO AQUASTAT via World Bank WDI","license_url":"https://creativecommons.org/licenses/by/4.0/"}
    return {"schema":"civilization_os_freshwater_v1","release":"2026-11-11","first":1960,"last":2025,"codes":list(PINS),"counts":counts,"sources":sources,"series":[{**entries[k],"values":values[k]} for k in sorted(entries,key=lambda k:entries[k]["code"])]}
if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__);p.add_argument("source",type=Path);p.add_argument("output",type=Path);a=p.parse_args()
    b=(json.dumps(build(Path(__file__).resolve().parents[1],a.source),ensure_ascii=False,separators=(",",":"),allow_nan=False)+"\n").encode();a.output.write_bytes(b);print(len(b),hashlib.sha256(b).hexdigest(),json.loads(b)["counts"])
