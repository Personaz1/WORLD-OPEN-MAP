#!/usr/bin/env python3
"""
Validate the research fleet output and the aggregated registry.

Usage:
  python3 scripts/validate.py                 # structural gate
  python3 scripts/validate.py --check-urls     # also probe every URL (cached)
  python3 scripts/validate.py --require-complete

Exit code 0 only if structural checks pass. Use --require-complete for the
release gate (400+ sources, 45+ units, no unit below its minimum).
"""
import argparse
import json
import re
import sys
import time
from collections import Counter, defaultdict
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
UNITS = ROOT / "research" / "units.json"
UDIR = ROOT / "research" / "units"
SOURCES = ROOT / "data" / "sources.json"
CACHE = ROOT / "research" / "validation" / "url_check.json"

REQUIRED = [
    "source_id", "indicator", "indicator_definition", "domain", "publisher",
    "source_name", "url", "access", "license", "spatial_level",
    "spatial_coverage", "temporal_frequency", "latest_period", "method",
    "update_lag", "known_gaps", "quality_grade", "verified", "confidence",
]
SPATIAL = {"global", "region", "country", "admin1", "admin2", "city", "grid", "point", "network", "other"}
TEMPORAL = {"real_time", "hourly", "daily", "weekly", "monthly", "quarterly", "annual",
            "biennial", "decadal", "census", "decennial", "variable", "event", "irregular", "unknown"}
URL_TYPES = {"portal", "api", "bulk", "report", "wms", "map"}
GRADES = {"A", "B", "C", "D"}
CONF = {"high", "medium", "low"}
SID_RE = re.compile(r"^[a-z0-9][a-z0-9\-]*-[0-9]{3}$")


def load_units():
    return {u["id"]: u for u in json.loads(UNITS.read_text(encoding="utf-8"))["units"]}


def probe(url, cache):
    if url in cache:
        return cache[url]
    import urllib.error
    import urllib.request

    req = urllib.request.Request(url, method="GET", headers={
        "User-Agent": "Mozilla/5.0 (compatible; WORLD-OPEN-MAP/1.0; +research)",
        "Accept": "text/html,application/json,text/csv,*/*;q=0.8",
        "Range": "bytes=0-2047",
    })
    ok = False
    status = None
    err = None
    try:
        with urllib.request.urlopen(req, timeout=12) as r:
            status = r.status
            r.read(1024)
            ok = status in (200, 206)
    except urllib.error.HTTPError as e:
        status = e.code
        # 401/403/405 mean the resource exists but blocked the probe; not a broken URL.
        ok = status in (200, 206, 301, 302, 303, 307, 308, 401, 403, 405)
    except Exception as e:  # noqa: BLE001
        err = f"{type(e).__name__}: {e}"[:200]
    rec = {"ok": ok, "status": status, "error": err, "checked_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())}
    cache[url] = rec
    return rec


def check_urls(urls):
    CACHE_PATH = CACHE
    CACHE_PATH.parent.mkdir(parents=True, exist_ok=True)
    cache = json.loads(CACHE_PATH.read_text()) if CACHE_PATH.exists() else {}
    todo = [u for u in urls if u not in cache]
    print(f"url check: {len(urls) - len(todo)} cached, {len(todo)} to probe")
    if todo:
        with ThreadPoolExecutor(max_workers=20) as ex:
            futs = {ex.submit(probe, u, cache): u for u in todo}
            for i, f in enumerate(as_completed(futs), 1):
                if i % 25 == 0:
                    print(f"  ... {i}/{len(todo)}")
    CACHE_PATH.write_text(json.dumps(cache, indent=0, ensure_ascii=False))
    return cache


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--check-urls", action="store_true")
    ap.add_argument("--require-complete", action="store_true")
    args = ap.parse_args()

    units = load_units()
    errors, warnings = [], []
    if len(units) != 50:
        errors.append(f"expected 50 units, found {len(units)}")

    all_sources = []
    per_unit = {}
    for uid, meta in units.items():
        p = UDIR / uid / "sources.json"
        if not p.exists():
            errors.append(f"{uid}: missing research/units/{uid}/sources.json")
            continue
        try:
            doc = json.loads(p.read_text(encoding="utf-8"))
        except Exception as e:  # noqa: BLE001
            errors.append(f"{uid}: invalid JSON: {e}")
            continue
        if doc.get("unit_id") not in (None, uid):
            errors.append(f"{uid}: unit_id mismatch {doc.get('unit_id')!r}")
        rows = doc.get("sources") or []
        per_unit[uid] = rows
        if len(rows) < meta["min_sources"]:
            warnings.append(f"{uid}: {len(rows)} sources < min {meta['min_sources']}")
        if not rows:
            errors.append(f"{uid}: no sources")
        seen = set()
        for s in rows:
            sid = s.get("source_id", "")
            if not SID_RE.match(sid):
                errors.append(f"{uid}/{sid}: bad source_id (want unit-NNN)")
            if sid in seen:
                errors.append(f"{uid}: duplicate source_id {sid}")
            seen.add(sid)
            all_sources.append((uid, s))
            missing = [k for k in REQUIRED if k not in s or (k != "verified" and s.get(k) in (None, ""))]
            if missing:
                errors.append(f"{uid}/{sid}: missing {','.join(missing)}")
            if not str(s.get("url", "")).startswith("https://"):
                errors.append(f"{uid}/{sid}: url not https")
            if s.get("quality_grade") not in GRADES:
                errors.append(f"{uid}/{sid}: bad grade {s.get('quality_grade')!r}")
            if s.get("confidence") not in CONF:
                errors.append(f"{uid}/{sid}: bad confidence {s.get('confidence')!r}")
            if s.get("spatial_level") not in SPATIAL:
                errors.append(f"{uid}/{sid}: bad spatial_level {s.get('spatial_level')!r}")
            if s.get("temporal_frequency") not in TEMPORAL:
                errors.append(f"{uid}/{sid}: bad temporal_frequency {s.get('temporal_frequency')!r}")
            if s.get("url_type") not in URL_TYPES:
                errors.append(f"{uid}/{sid}: bad url_type {s.get('url_type')!r}")
            if s.get("era") != meta["era"]:
                errors.append(f"{uid}/{sid}: era {s.get('era')} != {meta['era']}")
            if not str(s.get("known_gaps", "")).strip() or len(str(s.get("known_gaps", "")).strip()) < 8:
                errors.append(f"{uid}/{sid}: known_gaps too empty")
            if len(str(s.get("indicator_definition", ""))) < 10:
                errors.append(f"{uid}/{sid}: indicator_definition too short")
            if not isinstance(s.get("verified"), bool):
                errors.append(f"{uid}/{sid}: verified not bool")

    # global checks
    ids = [s.get("source_id") for _, s in all_sources]
    dup = [k for k, v in Counter(ids).items() if v > 1]
    if dup:
        errors.append(f"duplicate source_ids across units: {dup[:10]}")
    if args.check_urls:
        cache = check_urls([s["url"] for _, s in all_sources])
        bad = [(s["source_id"], s["url"]) for _, s in all_sources if not cache.get(s["url"], {}).get("ok")]
        print(f"url failures: {len(bad)}/{len(all_sources)}")
        for sid, u in bad[:30]:
            rec = cache.get(u, {})
            print(f"  {sid}: {rec.get('status')} {rec.get('error') or ''} {u}")
    else:
        print("url check skipped (use --check-urls)")

    # aggregate view
    if SOURCES.exists():
        try:
            data = json.loads(SOURCES.read_text())
            print(f"aggregated: {len(data)} sources")
        except Exception as e:  # noqa: BLE001
            errors.append(f"data/sources.json invalid: {e}")
    else:
        warnings.append("data/sources.json not built yet")

    print(f"\nunits: {len(per_unit)}  sources: {len(all_sources)}  errors: {len(errors)}  warnings: {len(warnings)}")
    for w in warnings[:20]:
        print("  warn:", w)
    for e in errors[:40]:
        print("  ERROR:", e)

    if args.require_complete:
        if len(all_sources) < 400:
            errors.append(f"release gate: {len(all_sources)} < 400 sources")
        ok_units = sum(1 for uid, rows in per_unit.items() if len(rows) >= units[uid]["min_sources"])
        if ok_units < 45:
            errors.append(f"release gate: {ok_units} units above minimum, need 45")

    print("\nRESULT:", "PASS" if not errors else "FAIL")
    return 0 if not errors else 1


if __name__ == "__main__":
    sys.exit(main())