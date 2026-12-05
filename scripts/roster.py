#!/usr/bin/env python3
"""
Generate research/ROSTER.md from the unit list and the aggregated registry.

The roster is a status board, not evidence: it says which units are done, how
many sources they produced, how many were verified, and which are missing.
Counts come from data/sources.json; the unit list comes from research/units.json.

Usage: python3 scripts/roster.py
"""
import json
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
UNITS = ROOT / "research" / "units.json"
SOURCES = ROOT / "data" / "sources.json"
OUT = ROOT / "research" / "ROSTER.md"


def main():
    units = json.loads(UNITS.read_text(encoding="utf-8"))["units"]
    sources = json.loads(SOURCES.read_text(encoding="utf-8")) if SOURCES.exists() else []
    by_unit = {}
    for s in sources:
        by_unit.setdefault(s.get("unit_id"), []).append(s)

    rows = []
    total_sources = 0
    total_verified = 0
    for u in sorted(units, key=lambda x: (x["family"], x["id"])):
        rows_s = by_unit.get(u["id"], [])
        grades = Counter(s.get("quality_grade") for s in rows_s)
        verified = sum(1 for s in rows_s if s.get("verified"))
        total_sources += len(rows_s)
        total_verified += verified
        status = "ok" if rows_s else "MISSING"
        if rows_s and len(rows_s) < u["min_sources"]:
            status = "THIN"
        rows.append((u, len(rows_s), verified, grades, status))

    lines = [
        "# Research roster",
        "",
        f"Units: {len(units)} · sources: {total_sources} · verified: {total_verified}",
        "",
        "Status: `ok` = at least the unit minimum · `THIN` = below minimum but non-empty · `MISSING` = no `sources.json`.",
        "This is a status board, not evidence. The evidence is each unit's `sources.json` and the validation gate.",
        "",
        "| Unit | Family | Era | Sources | Verified | A | B | C | D | Status |",
        "|---|---|---:|---:|---:|---:|---:|---:|---:|---|",
    ]
    for u, n, v, g, status in rows:
        lines.append(
            f"| {u['id']} | {u['family']} | {u['era']} | {n} | {v} | {g.get('A', 0)} | {g.get('B', 0)} | {g.get('C', 0)} | {g.get('D', 0)} | {status} |"
        )

    missing = [r for r in rows if r[4] == "MISSING"]
    thin = [r for r in rows if r[4] == "THIN"]
    lines += [
        "",
        "## Summary",
        "",
        f"- Units with sources: {len(rows) - len(missing) - len(thin)}/{len(rows)}",
        f"- Units below minimum: {len(thin)}",
        f"- Missing units: {len(missing)}",
        f"- Sources: {total_sources}",
        f"- Verified: {total_verified}",
        "",
        "## Second-wave targets",
        "",
        "Priorities, in order: unverified URLs, low confidence, zero-coverage domains, explicit contradictions,",
        "units below minimum, and sources whose landing page does not match the record. One agent per target.",
    ]
    OUT.write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(f"wrote {OUT.relative_to(ROOT)}: {len(rows)} units, {total_sources} sources, {total_verified} verified")


if __name__ == "__main__":
    main()