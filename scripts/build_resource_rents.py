"""Normalize pinned WDI resource-rent series using the existing classified WDI roster.
Resource rents are estimated economic surplus as % of GDP, not tonnes or reserves.
"""
import argparse
import hashlib
import json
import math
from pathlib import Path

PINS = {
    "NY.GDP.TOTL.RT.ZS": "6234ff4195fd6a65f8ef85c52c2d102f13468ae5feba401a9bbdb7d55e089088",
    "NY.GDP.PETR.RT.ZS": "1def1856d4286aa95ad4a88a515e2d74e961c9b8ba9933db1b78a314f201713b",
    "NY.GDP.NGAS.RT.ZS": "920a80136300d8f02b8caaa69389822afb8fac6904d1790044626be44a368e48",
    "NY.GDP.COAL.RT.ZS": "271c4da1d4b940d6322992e86ee2d5c4996667d9797525acf9d4adecb14e4b1d",
    "NY.GDP.MINR.RT.ZS": "0ff4405c1f1c2f121e431fa72243f53db53e8cc2e65f12143f9429f98ab70859",
    "NY.GDP.FRST.RT.ZS": "72a4db56154b5af045c1ac8b549e2371429ffe27044e68f959b7b4ed5970525b",
}
ROSTER = "eef3fa77de0324a4640e1667847d494be703b175dae0e5f5155c59f7b7321ae9"
FIRST, LAST = 1970, 2025
def build(root, roster):
    raw = roster.read_bytes()
    if hashlib.sha256(raw).hexdigest() != ROSTER:
        raise ValueError("Unexpected classified roster")
    entries = {s["code2"]: {k: s[k] for k in ("code", "code2", "name", "kind")}
               for s in json.loads(raw)["series"]}
    assert len(entries) == 266
    values = {code: [[None] * (LAST-FIRST+1) for _ in PINS] for code in entries}
    sources, counts = {}, []
    for i, (indicator, pin) in enumerate(PINS.items()):
        blob = (root / (indicator + ".json")).read_bytes()
        if hashlib.sha256(blob).hexdigest() != pin:
            raise ValueError("Unexpected source " + indicator)
        meta, rows = json.loads(blob)
        if meta["pages"] != 1 or meta["total"] != len(rows) or len(rows) != 14896 or meta["lastupdated"] != "2026-11-11" or meta["sourceid"] != "2":
            raise ValueError("Incomplete source")
        seen, numeric = set(), 0
        for row in rows:
            code, year, v = row["country"]["id"], int(row["date"]), row["value"]
            entry = entries[code]
            if ((code, year) in seen or not FIRST <= year <= LAST
                    or row["indicator"]["id"] != indicator or row["obs_status"] != ""
                    or row["countryiso3code"] != entry["code"] and not
                    (row["countryiso3code"] == "" and entry["kind"] == "publisher_aggregate")
                    or v is not None and (type(v) not in (int,float) or not math.isfinite(v) or v < 0)):
                raise ValueError("Invalid WDI row")
            seen.add((code, year)); numeric += v is not None
            values[code][i][year-FIRST] = v
        counts.append(numeric)
        sources[indicator] = {"sha256":pin, "api_url":"https://api.worldbank.org/v2/country/all/indicator/"+indicator+"?date=1970:2025&format=json&per_page=20000&source=2",
          "metadata_url":"https://data.worldbank.org/indicator/"+indicator}
    return {"schema":"civilization_os_resource_rents_v1","first":FIRST,"last":LAST,"last_numeric_year":2021,
        "unit":"percent_GDP","source_id":"2","last_updated_as_reported":"2026-11-11",
        "obs_status":"all_source_flags_blank","attribution":"World Bank WDI / Changing Wealth of Nations staff estimates",
        "license_url":"https://datacatalog.worldbank.org/public-licenses#cc-by",
        "roster_sha256":ROSTER,"indicators":list(PINS),"sources":sources,"counts":counts,
        "series":[{**entries[k],"values":values[k]} for k in sorted(entries,key=lambda k:entries[k]["code"])]}
if __name__ == "__main__":
    p=argparse.ArgumentParser(description=__doc__);p.add_argument("source",type=Path);p.add_argument("roster",type=Path);p.add_argument("output",type=Path);a=p.parse_args()
    doc=build(a.source,a.roster);a.output.write_text(json.dumps(doc,ensure_ascii=False,separators=(",",":"),allow_nan=False)+"\n",encoding="utf-8")
    print("Resource rent observations:",sum(doc["counts"]), "numeric counts:",doc["counts"])
