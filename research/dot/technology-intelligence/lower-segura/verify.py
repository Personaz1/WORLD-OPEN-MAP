"""Reproduce the licensed IGN geometry; audit CEDEX archive locally only."""
import argparse
import calendar
import csv
import hashlib
import io
import json
import math
import sys
from pathlib import Path

IGN_SHA = "e582d6a59bb82ae9b59ec67aeadef4837bf3463538a88f6aa103f310d5e138d5"
CEDEX_SHA = "2b1ad1c34380b7817497bc3ce6302cd429c73129b1439f302e92ca76c87f560b"
CHS_SHA = "c565450feafef115922107cb6219b57d39123a771ef49c6b3c97c399bccbfeca"
IGN_URL = "https://api-features.idee.es/collections/watercourselink/items?f=json&limit=1000&bbox=-0.96,38.04,-0.63,38.15"
IDS = (3877, 3875, 3873, 3874, 3872, 3871, 3870, 3869, 3866, 3865, 3864,
       3863, 3861, 3862, 3860, 3859, 3858, 3857, 3856, 3854)


def pinned(path, sha, cap=3_000_000):
    with path.open("rb") as f:
        data = f.read(cap + 1)
    if len(data) > cap or hashlib.sha256(data).hexdigest() != sha:
        raise ValueError(f"{path.name}: source payload changed; inspect before repinning")
    return data


def distance(p, a, b):
    # Local tangent approximation in metres; used for diagnostics, not surveying.
    scale = 111195 * math.cos(math.radians(38.1))
    u, v = (p[0] - a[0]) * scale, (p[1] - a[1]) * 111195
    x, y = (b[0] - a[0]) * scale, (b[1] - a[1]) * 111195
    t = max(0, min(1, (u*x + v*y) / (x*x + y*y))) if x or y else 0
    return math.hypot(u - t*x, v - t*y)


def geometry(ign_path, chs_path):
    raw = json.loads(pinned(ign_path, IGN_SHA))
    identifier = lambda suffix: f"ES070HYWCLL000000815{suffix}"
    wanted = {identifier(n) for n in IDS}
    by_id = {}
    for f in raw["features"]:
        if f["id"] in wanted:
            if f["id"] in by_id:
                raise ValueError("duplicate IGN link")
            by_id[f["id"]] = f
    if set(by_id) != wanted:
        raise ValueError("missing IGN link")
    chs = json.loads(pinned(chs_path, CHS_SHA))["features"]
    if len(chs) != 1 or chs[0]["properties"]["EUMSPFCOD"] != "ES070MSPF002080116":
        raise ValueError("wrong CHS reference")
    segments = [(a, b) for line in chs[0]["geometry"]["coordinates"] for a, b in zip(line, line[1:])]
    features, offsets = [], []
    for suffix in IDS:
        f = by_id[identifier(suffix)]
        p = f["properties"]
        if (p["id_curso"] != "20016" or p["nombre"] != "Río Segura"
                or f["geometry"]["type"] != "LineString"):
            raise ValueError("wrong IGN feature")
        coords = [[round(x, 6), round(y, 6)] for x, y, *_ in f["geometry"]["coordinates"]]
        if features and (features[-1]["geometry"]["coordinates"][-1] != coords[0]
                         or features[-1]["properties"]["to_node"] != p["nodo_ini"]):
            raise ValueError("selected links not continuous; do not bridge")
        offsets.extend(min(distance(v, a, b) for a, b in segments) for v in coords)
        features.append({"type": "Feature", "id": f["id"],
                         "properties": {"from_node": p["nodo_ini"], "to_node": p["nodo_fin"],
                                        "source_ficticio": p["ficticio"]},
                         "geometry": {"type": "LineString", "coordinates": coords}})
    if max(offsets) > 30 or features[-1]["geometry"]["coordinates"][-1] != [-0.646704, 38.110509]:
        raise ValueError("selected route does not match the reference")
    print(f"{len(features)} IGN links; {len(offsets)} vertices incl. shared endpoints; "
          f"max CHS comparison offset {max(offsets):.1f} m", file=sys.stderr)
    return {"type": "FeatureCollection", "attribution": "Instituto Geográfico Nacional (IGN); IDEE",
            "license": "https://creativecommons.org/licenses/by/4.0/",
            "source": IGN_URL, "source_sha256": IGN_SHA,
            "changes": "Selected 20 linked records; rounded longitude/latitude to six decimals and dropped Z and unused properties.",
            "features": features}


def audit(csv_path):
    rows = {}
    wanted = {"7030", "7128", "7129"}
    months = ("201009", "201010", "201011")
    raw = pinned(csv_path, CEDEX_SHA).decode("latin1")
    for row in csv.DictReader(io.StringIO(raw), delimiter=";"):
        code, month = row["indroea"], row["anomes"]
        if code not in wanted or month not in months:
            continue
        key = (code, month)
        if key in rows:
            raise ValueError("duplicate station-month")
        q = float(row["qmedmes"])
        volume = float(row["apormedmes"])
        days = calendar.monthrange(int(month[:4]), int(month[4:]))[1]
        if q < 0 or abs(volume - q * days * 86400 / 1e6) > .003:
            raise ValueError("published flow and volume do not match at rounding tolerance")
        rows[key] = q
    if len(rows) != 8 or ("7128", "201010") in rows or rows.get(("7030", "201010")) != 0:
        raise ValueError("fixture does not show both genuine missingness and reported zero")
    print("9 station-month slots: 8 published (including one zero), 1 omitted; volumes cross-checked.")


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--ign", type=Path)
    p.add_argument("--chs", type=Path)
    p.add_argument("--cedex", type=Path)
    a = p.parse_args()
    if a.ign and a.chs:
        print(json.dumps(geometry(a.ign, a.chs), ensure_ascii=False, separators=(",", ":")))
    if a.cedex:
        audit(a.cedex)
    if not ((a.ign and a.chs) or a.cedex):
        p.error("supply --ign and --chs, or --cedex")
