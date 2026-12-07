"""Reproducible compact raster package from pinned NOAA and NASA GISS source bytes."""
import argparse
import array
import base64
import csv
import gzip
import hashlib
import io
import json
from pathlib import Path
import sys

NOAA = "https://coastwatch.pfeg.noaa.gov/erddap/griddap/etopo180.csv?altitude[(-90):15:(90)][(-180):15:(180)]"
GISS = "https://data.giss.nasa.gov/landuse/"
PINS = {
    "etopo-quarter.csv": "20da66a3af66c28b1e58350f596d7b91f35e669e231176ff789d5a394e75b6aa",
    "VEG1X1.gz": "366c8129eb3821b2901699542bd7ab9c7cd556fea72b935a9d1f14b03fcb10b0",
    "CULT1X1.gz": "8a34caa80fcd042f58dbb08f9503575f6ddd39987f0d55dc09ba89ba708b852d",
}


def pinned(root, name):
    raw = (root / name).read_bytes()
    if hashlib.sha256(raw).hexdigest() != PINS[name]:
        raise ValueError("Source pin mismatch: " + name)
    return raw


def elevation(raw):
    rows = csv.reader(io.StringIO(raw.decode("ascii")))
    if next(rows) != ["latitude", "longitude", "altitude"] or next(rows) != ["degrees_north", "degrees_east", "m"]:
        raise ValueError("Unexpected NOAA CSV schema")
    data = array.array("h")
    for i, row in enumerate(rows):
        if i >= 721 * 1441 or len(row) != 3:
            raise ValueError("Unexpected NOAA row")
        lat, lon, value = row
        y, x = divmod(i, 1441)
        if float(lat) != -90 + y / 4 or float(lon) != -180 + x / 4:
            raise ValueError("NOAA grid alignment mismatch")
        z = int(value)
        if not -12000 <= z <= 10000:
            raise ValueError("Unexpected elevation")
        data.append(z)
    if len(data) != 721 * 1441:
        raise ValueError("Incomplete NOAA grid")
    lo, hi = min(data), max(data)
    if data.itemsize != 2:
        raise ValueError("Expected 16-bit integers")
    if sys.byteorder != "little":
        data.byteswap()
    return data.tobytes(), lo, hi


def giss_grid(raw, maximum, title):
    lines = gzip.decompress(raw).decode("ascii").splitlines()
    if not lines[0].startswith(title) or "DIMENSION = 360 X 180" not in lines[0] or "SCALE = 1" not in lines[0]:
        raise ValueError("Unexpected GISS title or dimensions")
    if "OCEAN =   -9999" not in lines[1] or "UNDEF =   99999" not in lines[1]:
        raise ValueError("Unexpected GISS missing-value codes")
    values = [int(s) for line in lines[3:] for s in line.split()]
    if len(values) != 64800:
        raise ValueError("Unexpected GISS grid size")
    # Keep the publisher's ocean/mask and undefined codes separate.
    packed = bytearray()
    for v in values:
        if v == -9999:
            packed.append(254)
        elif v == 99999:
            packed.append(255)
        elif 1 <= v <= maximum:
            packed.append(v)
        else:
            raise ValueError("Unknown GISS class")
    return bytes(packed)


def payload(raw):
    return {"base64": base64.b64encode(raw).decode("ascii"), "sha256": hashlib.sha256(raw).hexdigest(), "bytes": len(raw)}


def build(root):
    dem, lo, hi = elevation(pinned(root, "etopo-quarter.csv"))
    vegetation = giss_grid(pinned(root, "VEG1X1.gz"), 32, "GLOBAL VEGETATION TYPES")
    cultivation = giss_grid(pinned(root, "CULT1X1.gz"), 5, "CULTIVATION INTENSITIES")
    common = {
        "attribution": "Elaine Matthews, NASA Goddard Institute for Space Studies",
        "scope": "Archival natural vegetation and cultivation reference, original publication 1983; exact reference year unspecified",
        "doi": "10.5065/6RCB-YJ96",
        "license": "CC BY 4.0 (NCAR GDEX dataset d765000)",
        "license_url": "https://creativecommons.org/licenses/by/4.0/",
        "license_record": "https://gdex.ucar.edu/datasets/d765000/",
        "format_url": GISS + "arrays.html",
        "width": 360, "height": 180, "step": 1, "origin_lon": -179.5, "origin_lat": -89.5,
        "encoding": "u8_south_to_north", "ocean_mask": 254, "undefined": 255,
    }
    return {
        "schema": "civilization_os_strategy_terrain_v1",
        "elevation": {
            "attribution": "NOAA NGDC / NCEI ETOPO1 Ice Sheet Surface, NOAA CoastWatch ERDDAP",
            "scope": "Static global relief model; every 15th node of the 1 arc-minute grid, not a 0.25 degree mean",
            "source_url": NOAA, "source_sha256": PINS["etopo-quarter.csv"],
            "terms_url": "https://oceanwatch.aoml.noaa.gov/erddap/info/etopo180/index.htmlTable",
            "terms": "Free use and redistribution; not intended for legal use",
            "width": 1441, "height": 721, "step": 0.25, "origin_lon": -180, "origin_lat": -90,
            "encoding": "i16le_south_to_north", "unit": "m", "minimum": lo, "maximum": hi,
            **payload(dem),
        },
        "vegetation": {**common, "source_url": GISS + "data/VEG1X1.MATTHEWS.txt.gz",
                       "source_sha256": PINS["VEG1X1.gz"], "description_url": GISS + "vegeem.html",
                       **payload(vegetation)},
        "cultivation": {**common, "source_url": GISS + "data/CULT1X1.MATTHEWS.txt.gz",
                        "source_sha256": PINS["CULT1X1.gz"], "description_url": GISS + "cultint.html",
                        **payload(cultivation)},
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    doc = build(args.source)
    args.output.write_text(json.dumps(doc, ensure_ascii=False, sort_keys=True, separators=(",", ":"), allow_nan=False) + "\n", encoding="utf-8")
    print("NOAA nodes:", doc["elevation"]["width"] * doc["elevation"]["height"],
          "GISS cells per layer:", 64800)
