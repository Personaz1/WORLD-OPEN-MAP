#!/usr/bin/env python3
"""
Aggregate validated unit reports into data/sources.json and data/map.json.

The registry is a list of sources, not a list of country measurements. A source
that covers countries in general is never silently promoted to a per-country
fact: per-country data comes only from data/wb.json (World Bank / OWID), and
that is labeled by its own source and year.

Usage: python3 scripts/aggregate.py
"""
import json
import os
from collections import Counter, defaultdict
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
UNITS = ROOT / "research" / "units.json"
UNIT_DIR = ROOT / "research" / "units"
SOURCES_OUT = ROOT / "data" / "sources.json"
MAP_OUT = ROOT / "data" / "map.json"
WB = ROOT / "data" / "wb.json"
GEO = ROOT / "data" / "ne110.countries.json"

GRADES = {"A": 1.0, "B": 0.72, "C": 0.45, "D": 0.2}
REQUIRED = [
    "source_id", "indicator", "indicator_definition", "domain", "publisher",
    "source_name", "url", "access", "license", "spatial_level",
    "spatial_coverage", "temporal_frequency", "latest_period", "method",
    "update_lag", "known_gaps", "quality_grade", "verified", "confidence",
]


def load_units():
    d = json.loads(UNITS.read_text(encoding="utf-8"))
    return {u["id"]: u for u in d["units"]}


def geo_countries():
    d = json.loads(GEO.read_text(encoding="utf-8"))
    out = {}
    for f in d["features"]:
        p = f["properties"]
        iso = p.get("ISO_A3")
        if not iso or iso in ("-99", "NA", ""):
            continue
        out[iso] = {
            "name": p.get("ADMIN") or p.get("NAME") or iso,
            "continent": p.get("CONTINENT") or "",
            "label": [p.get("LABEL_X"), p.get("LABEL_Y")],
        }
    return out


def load_wb():
    if not WB.exists():
        return {"indicators": {}, "values": {}}
    return json.loads(WB.read_text(encoding="utf-8"))


def main():
    units = load_units()
    wb = load_wb()
    geo = geo_countries()

    sources = []
    unit_rows = []
    errors = []

    for uid, meta in units.items():
        udir = UNIT_DIR / uid
        sp = udir / "sources.json"
        row = {
            "unit_id": uid,
            "title": meta["title"],
            "family": meta["family"],
            "domain": meta["domain"],
            "era": meta["era"],
            "min_sources": meta["min_sources"],
            "status": "missing",
            "sources": 0,
            "verified": 0,
            "grade_counts": {},
            "error": None,
        }
        if not sp.exists():
            errors.append(f"{uid}: missing sources.json")
            unit_rows.append(row)
            continue
        try:
            doc = json.loads(sp.read_text(encoding="utf-8"))
        except Exception as e:  # noqa: BLE001
            errors.append(f"{uid}: invalid JSON: {e}")
            unit_rows.append(row)
            continue

        if doc.get("unit_id") not in (None, uid):
            errors.append(f"{uid}: unit_id mismatch ({doc.get('unit_id')})")
        rows = doc.get("sources") or []
        seen = set()
        for s in rows:
            sid = s.get("source_id", "")
            if sid in seen:
                errors.append(f"{uid}: duplicate source_id {sid}")
            seen.add(sid)
            missing = [k for k in REQUIRED if k not in s or (k != "verified" and not s.get(k))]
            if missing:
                errors.append(f"{uid}/{sid}: missing {','.join(missing)}")
            if not str(s.get("url", "")).startswith("https://"):
                errors.append(f"{uid}/{sid}: url is not https")
            if s.get("quality_grade") not in GRADES:
                errors.append(f"{uid}/{sid}: bad grade {s.get('quality_grade')!r}")
            if s.get("confidence") not in {"high", "medium", "low"}:
                errors.append(f"{uid}/{sid}: bad confidence")
            if not isinstance(s.get("verified"), bool):
                errors.append(f"{uid}/{sid}: verified must be bool")
            if not str(s.get("known_gaps", "")).strip():
                errors.append(f"{uid}/{sid}: empty known_gaps")
            if s.get("era") not in (None, meta["era"]):
                errors.append(f"{uid}/{sid}: era {s.get('era')} != unit era {meta['era']}")

            sources.append({
                **s,
                "researcher_note": doc.get("researcher_note"),
                "unit_id": uid,
                "unit_title": meta["title"],
                "family": meta["family"],
                "domain": meta["domain"],
                "era": meta["era"],
            })

        gc = Counter(s.get("quality_grade") for s in rows)
        row.update({
            "status": "ok" if rows else "empty",
            "sources": len(rows),
            "verified": sum(1 for s in rows if s.get("verified")),
            "grade_counts": dict(gc),
        })
        if len(rows) < meta["min_sources"]:
            row["error"] = f"below minimum ({len(rows)} < {meta['min_sources']})"
        unit_rows.append(row)

    # dedupe globally by source_id, keeping the first (units are disjoint)
    by_id = {}
    for s in sources:
        by_id.setdefault(s["source_id"], s)
    sources = list(by_id.values())

    fam = defaultdict(lambda: {"family": None, "sources": 0, "verified": 0, "grades": Counter(), "domains": set()})
    dom = defaultdict(lambda: {"domain": None, "sources": 0, "verified": 0, "grades": Counter(), "families": set()})
    for s in sources:
        for store, key in ((fam, s["family"]), (dom, s["domain"])):
            d = store[key]
            d["sources"] += 1
            d["verified"] += 1 if s.get("verified") else 0
            d["grades"][s.get("quality_grade")] += 1
            d["domains" if store is fam else "families"].add(s["domain"])
        fam[s["family"]]["family"] = s["family"]
        dom[s["domain"]]["domain"] = s["domain"]

    for d in list(fam.values()):
        d["grades"] = dict(d["grades"])
        d["domains"] = sorted(d["domains"])
    for d in list(dom.values()):
        d["grades"] = dict(d["grades"])
        d["families"] = sorted(d["families"])

    # ---- per-country availability from the real measurement extract ----
    values = wb.get("values", {})
    ind_meta = wb.get("indicators", {})
    countries = {}
    for iso, g in geo.items():
        per_ind = {}
        for key, meta in ind_meta.items():
            v = values.get(key, {}).get(iso)
            if isinstance(v, dict):
                per_ind[key] = {"value": v["value"], "year": v["year"]}
        available = len(per_ind)
        countries[iso] = {
            "name": g["name"],
            "continent": g["continent"],
            "label": g["label"],
            "available": available,
            "missing": [k for k in ind_meta if k not in per_ind],
            "values": per_ind,
        }

    # include WB countries that are not in the 110m file, for completeness of the registry
    for iso, per in values.items():
        if iso in countries or not isinstance(per, dict):
            continue
        # aggregates and tiny territories: keep only ISO3-looking codes
        if len(iso) != 3:
            continue
        countries[iso] = {
            "name": iso,
            "continent": "unknown",
            "label": None,
            "available": 0,
            "missing": [],
            "values": {},
        }

    map_doc = {
        "meta": {
            "generated_at": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
            "units_total": len(units),
            "units_ok": sum(1 for u in unit_rows if u["status"] == "ok"),
            "sources": len(sources),
            "countries": len(countries),
            "indicators": len(ind_meta),
            "measurement_source": "World Bank WDI (2015-2024) + Our World in Data / Global Carbon Project (CO2)",
            "note": "Per-country values are real observations from the named sources, latest year in 2015-2025. available = number of the 10 indicators present for that country; it is a coverage count, not a quality score.",
        },
        "indicators": ind_meta,
        "families": {k: v for k, v in sorted(fam.items())},
        "domains": {k: v for k, v in sorted(dom.items())},
        "countries": countries,
    }

    SOURCES_OUT.write_text(json.dumps(sources, ensure_ascii=False, separators=(",", ":")))
    MAP_OUT.write_text(json.dumps(map_doc, ensure_ascii=False, separators=(",", ":")))

    # coverage report
    lines = [
        "# Coverage report",
        "",
        f"Generated: {map_doc['meta']['generated_at']}",
        f"Units: {map_doc['meta']['units_ok']}/{map_doc['meta']['units_total']} with sources",
        f"Sources: {len(sources)}",
        f"Countries with measurement data: {len(countries)}",
        "",
        "## By family",
        "",
        "| Family | Sources | Verified | A | B | C | D | Domains |",
        "|---|---:|---:|---:|---:|---:|---:|---|",
    ]
    for name, d in sorted(fam.items(), key=lambda kv: -kv[1]["sources"]):
        g = d["grades"]
        lines.append(f"| {name} | {d['sources']} | {d['verified']} | {g.get('A', 0)} | {g.get('B', 0)} | {g.get('C', 0)} | {g.get('D', 0)} | {len(d['domains'])} |")
    lines += ["", "## By domain", "", "| Domain | Sources | Verified | A | B | C | D |", "|---|---:|---:|---:|---:|---:|---:|"]
    for name, d in sorted(dom.items(), key=lambda kv: -kv[1]["sources"]):
        g = d["grades"]
        lines.append(f"| {name} | {d['sources']} | {d['verified']} | {g.get('A', 0)} | {g.get('B', 0)} | {g.get('C', 0)} | {g.get('D', 0)} |")
    lines += ["", "## Unit status", "", "| Unit | Family | Sources | Verified | Status |", "|---|---|---:|---:|---|"]
    for u in sorted(unit_rows, key=lambda x: (x["family"], x["unit_id"])):
        lines.append(f"| {u['unit_id']} | {u['family']} | {u['sources']} | {u['verified']} | {u['status']} {u['error'] or ''} |")
    (ROOT / "data" / "coverage.md").write_text("\n".join(lines) + "\n", encoding="utf-8")

    print(f"sources: {len(sources)}  units ok: {map_doc['meta']['units_ok']}/{len(units)}  countries: {len(countries)}")
    if errors:
        print(f"ERRORS: {len(errors)}")
        for e in errors[:40]:
            print("  -", e)
    else:
        print("no structural errors")
    raise SystemExit(1 if errors else 0)


if __name__ == "__main__":
    main()