"""Small fixed WDI sample against a retained official Ember CSV. Prints counts, not raw rows."""
import argparse
import csv
import hashlib
import json
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.request import urlopen
from aggregate_energy_model import pair_context

COUNTRIES = {"ESP", "DEU", "KOR", "BRA"}
YEARS = set(range(2019, 2024))
INDICATORS = ("TM.VAL.ICTG.ZS.UN", "TX.VAL.ICTG.ZS.UN")

def blob(path):
    with path.open("rb") as f:
        data = f.read(24_000_001)
    if len(data) > 24_000_000:
        raise ValueError("CSV exceeds bounded test ceiling")
    return data

def base(country, year, release, unit, value):
    return {"geography_scheme": "ISO3", "geography_id": country, "year": year,
            "scope_id": "country:" + country, "release": release, "unit": unit, "value": value}

def put(out, key, value):
    if key in out:
        raise ValueError(f"duplicate key: {key}")
    out[key] = value

def select_ember(path):
    data = blob(path)
    sha = hashlib.sha256(data).hexdigest()
    d = {}
    for row in csv.DictReader(data.decode("utf-8-sig").splitlines()):
        co, year = row["ISO 3 code"], int(row["Year"])
        if co in COUNTRIES and year in YEARS and row["Area type"] == "Country or economy" and row["Electricity source"] == "Demand":
            cell = row["Generation (TWh)"]
            put(d, (co, year), base(co, year, sha, "TWh", float(cell) if cell else None))
    return sha, d

def wdi(indicator):
    url = f"https://api.worldbank.org/v2/country/ESP;DEU;KOR;BRA/indicator/{indicator}?source=2&date=2019:2023&format=json&per_page=50"
    with urlopen(url, timeout=12) as res:
        if res.status != 200 or res.url != url:
            raise ValueError("unexpected HTTP response")
        raw = res.read(120_001)
    if len(raw) > 120_000:
        raise ValueError("response cap exceeded")
    meta, rows = json.loads(raw)
    if int(meta["pages"]) != 1 or int(meta["total"]) != len(rows):
        raise ValueError("incomplete WDI response")
    selected = {}
    for row in rows:
        co, year = row["countryiso3code"], int(row["date"])
        if co not in COUNTRIES or year not in YEARS or row["indicator"]["id"] != indicator:
            raise ValueError("unexpected key")
        put(selected, (co, year), base(co, year, meta["lastupdated"], "pct", row["value"]))
    return meta["lastupdated"], selected

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--ember-csv", type=Path, required=True)
    args = parser.parse_args()
    sha, demand = select_ember(args.ember_csv)
    result = {"ember_sha256": sha, "ember_records_selected":len(demand),
              "expected_country_years_per_indicator":len(COUNTRIES)*len(YEARS), "wdi":{}}
    with ThreadPoolExecutor(max_workers=2) as pool:
        for ind, (release, values) in zip(INDICATORS, pool.map(wdi, INDICATORS)):
            paired = [pair_context(row, demand[key]) for key, row in values.items() if key in demand]
            result["wdi"][ind] = {"release":release, "wdi_country_years":len(values),
                                  "paired":sum(p is not None for p in paired),
                                  "paired_numeric":sum(p is not None and p["ict_pct"] is not None
                                                       and p["demand_twh"] is not None for p in paired)}
    print(json.dumps(result, indent=2, sort_keys=True))
if __name__ == "__main__":
    main()
