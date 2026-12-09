"""Reproduce the two-year INE Padrón stock evidence, not a simulator."""
import hashlib
from pathlib import Path
import json

SERIES={"DPOP814":("municipality","03133","Torrevieja"),
        "DPOP466":("municipality","03014","Alacant/Alicante"),
        "DPOP424":("province","03","Alicante/Alacant")}
BASE="https://servicios.ine.es/wstempus/js/es/DATOS_SERIE/"
LICENCE="https://www.ine.es/aviso_legal/"

def select(code, raw):
    level,id,name=SERIES[code]
    series=json.loads(raw)
    if (series.get("COD")!=code or not series.get("Nombre","").startswith(name+".")
        or series.get("FK_Unidad")!=3 or "Total habitantes" not in series.get("Nombre","")):
        raise ValueError("identity or unit mismatch")
    obs={}
    for row in series["Data"]:
        y=row["Anyo"]
        if type(y) is not int or y in obs or row.get("FK_Periodo")!=28:
            raise ValueError("unexpected year/period")
        v=row.get("Valor")
        if row.get("Secreto") is not False or v is None:
            v=None
        elif type(v) not in (int,float) or not v>=0 or v!=int(v):
            raise ValueError("not a population count")
        obs[y]=int(v) if v is not None else None
    if set(obs)!={2025,2026}:
        raise ValueError("unexpected snapshot coverage; version intentionally pinned")
    a,b=obs[2025],obs[2026]
    return {"series":code,"source_url":BASE+code+"?nult=2","sha256":hashlib.sha256(raw).hexdigest(),
            "geography_level":level,"ine_code":id,"name":name,"unit":"persons","period":"1 January each year",
            "values":obs,"delta":b-a if a is not None and b is not None else None,
            "change_pct":100*(b-a)/a if a and b is not None else None,
            "net_migration":None,"flow_decomposition":"not_observed"}

def main():
    root=Path(__file__).with_name("snapshots")
    out={"schema_version":1,"publisher":"Instituto Nacional de Estadística (INE)","data_operation":"Official figures from revision of municipal register", "licence_terms":LICENCE,
         "checked_at_date_utc":"2026-12-09",
         "modification":"Selected levels/series, extracted Anyo and population, computed change",
         "observations":[select(c,(root/f"INE-{c}.json").read_bytes()) for c in SERIES]}
    print(json.dumps(out,ensure_ascii=False,indent=2))

if __name__=="__main__":
    main()
