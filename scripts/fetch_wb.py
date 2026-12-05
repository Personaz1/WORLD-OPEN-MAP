#!/usr/bin/env python3
"""
Fetch real World Bank WDI indicators for the atlas and cache them as data/wb.json.

The globe's "Measure" mode is built only from this file. Every value carries its
year. Countries absent from the file are genuinely missing for that indicator and
are shown as gaps, never as zero.

Usage: python3 scripts/fetch_wb.py [--force]
"""
import argparse
import csv
import json
import os
import time
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "data" / "wb.json"
GEO = ROOT / "data" / "ne110.countries.json"
API = "https://api.worldbank.org/v2/country/all/indicator/{code}"
DATE_RANGE = "2015:2024"

INDICATORS = {
    "pop": {
        "code": "SP.POP.TOTL",
        "name": "Population, total",
        "unit": "people",
        "family": "People",
        "era": 1,
        "description": "De facto population, mid-year estimates.",
        "what_it_misses": "Does not distinguish de facto from de jure population; informal and conflict-affected populations may be undercounted.",
        "color": "#7ef0d0",
    },
    "urban": {
        "code": "SP.URB.TOTL.IN.ZS",
        "name": "Urban population (% of total)",
        "unit": "%",
        "family": "People",
        "era": 4,
        "description": "Urban population as a share of total population, harmonized to a common urban definition.",
        "what_it_misses": "National urban definitions differ; the harmonized series smooths real administrative variation.",
        "color": "#7fd8ff",
    },
    "gdp": {
        "code": "NY.GDP.MKTP.CD",
        "name": "GDP (current US$)",
        "unit": "current US$",
        "family": "Economic",
        "era": 3,
        "description": "Gross domestic product at current purchaser's market prices.",
        "what_it_misses": "Current US$ ignores price levels and exchange-rate swings; informal economy is incomplete.",
        "color": "#ffd166",
    },
    "gdp_pc": {
        "code": "NY.GDP.PCAP.CD",
        "name": "GDP per capita (current US$)",
        "unit": "current US$",
        "family": "Economic",
        "era": 3,
        "description": "Gross domestic product per capita at current purchaser's market prices.",
        "what_it_misses": "Average only; no distribution, no informal income, no purchasing-power adjustment.",
        "color": "#ffb86b",
    },
    "elec_access": {
        "code": "EG.ELC.ACCS.ZS",
        "name": "People using electricity at home (% of population)",
        "unit": "%",
        "family": "Material",
        "era": 5,
        "description": "Share of the population with access to electricity, from surveys and national reporting.",
        "what_it_misses": "Connection is not reliability or consumption; definitions and survey years vary.",
        "color": "#9dff6b",
    },
    "elec_kwh": {
        "code": "EG.USE.ELEC.KH.PC",
        "name": "Electricity consumption per capita (kWh)",
        "unit": "kWh",
        "family": "Material",
        "era": 5,
        "description": "Electricity consumption per capita, final consumption.",
        "what_it_misses": "Domestic consumption only; does not capture power used by export industry or lost in transmission.",
        "color": "#ff9f6b",
    },
    "internet": {
        "code": "IT.NET.USER.ZS",
        "name": "Internet users (% of population)",
        "unit": "%",
        "family": "Knowledge",
        "era": 4,
        "description": "Individuals using the internet, as a share of the population.",
        "what_it_misses": "Self-reported or modeled; does not measure speed, quality, affordability or usage intensity.",
        "color": "#b48cff",
    },
    "life": {
        "code": "SP.DYN.LE00.IN",
        "name": "Life expectancy at birth, total (years)",
        "unit": "years",
        "family": "Life",
        "era": 3,
        "description": "Period life expectancy at birth, total population.",
        "what_it_misses": "Modeled estimates where vital registration is incomplete; not a prediction.",
        "color": "#6bd6ff",
    },
    "co2": {
        "code": "OWID:co2-emissions-per-capita",
        "name": "CO2 emissions (metric tons per capita)",
        "unit": "t CO2",
        "family": "Planet",
        "era": 5,
        "description": "CO2 emissions from fossil fuel combustion and industrial processes, per capita (Global Carbon Project via Our World in Data).",
        "what_it_misses": "Territorial emissions only; excludes consumption-based emissions and most non-CO2 gases.",
        "color": "#ff7b7b",
        "source_url": "https://ourworldindata.org/co2-emissions",
    },
    "renew": {
        "code": "EG.FEC.RNEW.ZS",
        "name": "Renewable electricity consumption (% of final energy consumption)",
        "unit": "%",
        "family": "Material",
        "era": 5,
        "description": "Renewable energy consumption as a share of final energy consumption.",
        "what_it_misses": "Mix definition varies (includes hydro, excludes some traditional biomass); not the same as renewable electricity share.",
        "color": "#7bf1a8",
    },
}


def iso_set():
    d = json.loads(GEO.read_text(encoding="utf-8"))
    out = set()
    for f in d["features"]:
        iso = f["properties"].get("ISO_A3")
        if iso and iso not in ("-99", "NA", ""):
            out.add(iso)
    return out


def fetch(code, force=False):
    url = f"{API.format(code=code)}?format=json&per_page=20000&date={DATE_RANGE}"
    req = urllib.request.Request(url, headers={"User-Agent": "WORLD-OPEN-MAP/1.0 (research)"})
    for attempt in range(4):
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                payload = json.loads(r.read().decode("utf-8"))
            if isinstance(payload, list) and len(payload) > 1 and isinstance(payload[0], dict):
                return payload[1] or []
            if isinstance(payload, dict) and "message" in payload:
                raise RuntimeError(f"API message: {payload['message']}")
            raise RuntimeError(f"unexpected payload: {str(payload)[:200]}")
        except Exception as e:  # noqa: BLE001
            wait = 2 ** attempt
            print(f"  ! {code} attempt {attempt + 1} failed: {e}; retry in {wait}s")
            time.sleep(wait)
    return None


def latest(rows, wanted_iso):
    """Return {iso3: {year, value}} using the latest non-null observation per country."""
    best = {}
    for r in rows:
        if not r:
            continue
        iso = r.get("countryiso3code")
        if iso not in wanted_iso:
            continue
        try:
            year = int(r["date"])
            value = r.get("value")
        except (KeyError, TypeError, ValueError):
            continue
        if value is None:
            continue
        cur = best.get(iso)
        if cur is None or year > cur["year"]:
            best[iso] = {"year": year, "value": value}
    return best


OWID_CO2_URL = "https://ourworldindata.org/grapher/co2-emissions-per-capita.csv?v=1&csvType=full&useColumnShortNames=true"


def fetch_co2(wanted):
    """CO2 per capita from OWID's grapher CSV (Global Carbon Project)."""
    req = urllib.request.Request(OWID_CO2_URL, headers={"User-Agent": "WORLD-OPEN-MAP/1.0 (research)"})
    with urllib.request.urlopen(req, timeout=90) as r:
        text = r.read().decode("utf-8", errors="replace")
    best = {}
    for row in csv.DictReader(text.splitlines()):
        iso = (row.get("code") or "").strip()
        if iso not in wanted:
            continue
        try:
            year = int(row["year"])
            value = float(row["emissions_total_per_capita"])
        except (KeyError, TypeError, ValueError):
            continue
        cur = best.get(iso)
        if cur is None or year > cur["year"]:
            best[iso] = {"year": year, "value": value}
    return best


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--force", action="store_true")
    args = ap.parse_args()

    wanted = iso_set()
    print(f"countries in Natural Earth 110m: {len(wanted)}")

    if OUT.exists() and not args.force:
        old = json.loads(OUT.read_text())
        if old.get("meta", {}).get("complete") and not args.force:
            print(f"{OUT} exists and is complete; use --force to refetch")
            return

    out = {
        "meta": {
            "source": "World Bank World Development Indicators",
            "api": "https://api.worldbank.org",
            "date_range": DATE_RANGE,
            "fetched_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
            "country_count": len(wanted),
            "note": "Latest non-null observation per country in 2015-2024. Missing is missing, not zero.",
        },
        "indicators": INDICATORS,
        "values": {},
    }

    for key, meta in INDICATORS.items():
        if key == "co2":
            continue
        print(f"fetching {key} ({meta['code']}) ...")
        rows = fetch(meta["code"], args.force)
        if rows is None:
            print(f"  !! giving up on {key}")
            out["values"][key] = {"error": "fetch_failed"}
            continue
        vals = latest(rows, wanted)
        out["values"][key] = vals
        print(f"  {len(vals)} countries with data")

    print("fetching co2 (Our World in Data / Global Carbon Project) ...")
    out["values"]["co2"] = fetch_co2(wanted)
    print(f"  {len(out['values']['co2'])} countries with data")

    OUT.write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")))
    total = sum(len(v) for v in out["values"].values() if isinstance(v, dict))
    print(f"wrote {OUT} — {total} country-indicator values")


if __name__ == "__main__":
    main()