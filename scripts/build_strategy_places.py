"""Normalize pinned Natural Earth v5.1.2 public-domain place layers offline.

Download the exact files from https://github.com/nvkelso/natural-earth-vector/tree/v5.1.2/geojson
into a private input directory, then run this script. No source download at runtime.
"""
import argparse
import hashlib
import json
import math
from pathlib import Path

PINS = {
    "ne_10m_populated_places_simple": (7342, "fd3fa867a320cbd5c5b6bb5bc550afeec2939fb2cef688e508007282a55ac42f"),
    "ne_50m_populated_places_simple": (1251, "8e70756b39fae9bcdc1e332bfc510c024c5edd3a13203ffd20092ee37b61d978"),
    "ne_110m_populated_places_simple": (243, "0dbd25c9ad8bd797ddf164b067f563be5c16be2c002254eb594862377963f9dc"),
    "ne_10m_airports": (893, "28892a892f670f1cf654c62253c6169fdc2504b92c956addb4ac8224f50cebe0"),
    "ne_10m_ports": (1081, "c5a5028f5187a5e1b9fe7f0fab99804a8be7482099a2365d404fb7e9dd6b5457"),
}
BASE = "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/v5.1.2/geojson/"
TERMS = "https://www.naturalearthdata.com/about/terms-of-use/"


def load(root, key):
    raw = (root / (key + ".geojson")).read_bytes()
    count, digest = PINS[key]
    if hashlib.sha256(raw).hexdigest() != digest:
        raise ValueError("source hash mismatch: " + key)
    data = json.loads(raw)
    if data["type"] != "FeatureCollection" or len(data["features"]) != count:
        raise ValueError("source count mismatch: " + key)
    rows = {}
    for feature in data["features"]:
        prop, geom = feature["properties"], feature["geometry"]
        ident = prop["ne_id"]
        xy = geom["coordinates"]
        if (geom["type"] != "Point" or len(xy) != 2 or ident in rows
                or type(ident) is not int or not all(type(v) in (float, int) and math.isfinite(v) for v in xy)
                or not -180 <= xy[0] <= 180 or not -90 <= xy[1] <= 90):
            raise ValueError("invalid point")
        rows[ident] = (prop, xy)
    return rows


def build(root):
    world = load(root, "ne_110m_populated_places_simple")
    regional = load(root, "ne_50m_populated_places_simple")
    sources = {"city": "ne_10m_populated_places_simple", "airport": "ne_10m_airports", "port": "ne_10m_ports"}
    records = []
    counts = {}
    for kind, source in sources.items():
        rows = load(root, source)
        accepted = 0
        for ident, (p, xy) in sorted(rows.items()):
            cls = p.get("featurecla")
            if kind == "city" and cls in {"Scientific station", "Historic place", "Meteorological Station"}:
                continue
            if kind == "airport" and p.get("type") not in {"major", "mid", "small"}:
                continue
            name = p.get("name")
            if not isinstance(name, str) or not name.strip():
                raise ValueError("missing name")
            if kind == "city":
                tier = 0 if ident in world else 1 if ident in regional else 2
                attrs = {"class": cls, "capital": p.get("adm0cap") == 1, "publisher_area": p.get("adm0name")}
            elif kind == "airport":
                tier = 1 if p["type"] == "major" else 2
                attrs = {"class": p["type"], "iata": p.get("iata_code") if isinstance(p.get("iata_code"), str) and len(p["iata_code"]) == 3 else None}
            else:
                tier = 2 if p.get("scalerank", 10) > 5 else 1
                attrs = {"class": cls}
            records.append([f"ne:{ident}", kind, name, xy[0], xy[1], tier, attrs])
            accepted += 1
        counts[kind] = accepted
    assert len({r[0] for r in records}) == len(records), "cross-layer ID collision"
    return {"schema": "civilization_os_strategy_places_v1", "release": "Natural Earth v5.1.2",
            "temporal_scope": "undated_cartographic_reference_not_historical_or_operational",
            "attribution": "Natural Earth (public domain)", "license_url": TERMS,
            "sources": {key: {"url": BASE + key + ".geojson", "sha256": sha, "source_count": count}
                        for key, (count, sha) in PINS.items()},
            "layer_sources": sources, "counts": counts,
            "fields": ["id", "kind", "name", "lon", "lat", "lod_tier", "attributes"], "records": records}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    doc = build(args.source)
    args.output.write_text(json.dumps(doc, ensure_ascii=False, sort_keys=True, separators=(",", ":"), allow_nan=False) + "\n", encoding="utf-8")
    print(doc["counts"], "total:", len(doc["records"]))
