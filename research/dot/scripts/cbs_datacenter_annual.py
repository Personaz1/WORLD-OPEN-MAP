"""Extract only Netherlands annual aggregate grid supply from the pinned CBS workbook."""
import argparse
import hashlib
import io
import json
from pathlib import Path

URL = "https://www.cbs.nl/-/media/_excel/2026/47/datacenters_elektriciteit_2017_2025.xlsx"
SOURCE = "https://www.cbs.nl/nl-nl/maatwerk/2026/47/levering-van-elektriciteit-aan-datacenters"
SHA256 = "a0838e77d090b8a992c791998f5acb8709090152ba23e0c25ead544aa470fa6e"
LABEL = "Levering elektriciteit aan datacenters als hoofdactiviteit"

def workbook_rows(years, row):
    expected = (*range(2017, 2025), "2025*")
    if tuple(years) != expected or tuple(row[:3]) != (LABEL, "Totaal", "GWh") or len(row) != 12:
        raise ValueError("unexpected CBS year header or metric row")
    out = []
    for label, amount in zip(expected, row[3:]):
        if type(amount) is not int or amount < 0:
            raise ValueError("unexpected annual total")
        provisional = label == "2025*"
        out.append({"year": 2025 if provisional else label, "value": amount,
                    "release_status": "provisional" if provisional else "not_marked_provisional"})
    return out

def extract(path):
    with path.open("rb") as f:
        raw = f.read(1_000_001)
    if len(raw) > 1_000_000 or hashlib.sha256(raw).hexdigest() != SHA256:
        raise ValueError("workbook changed; verify scope and license before changing pin")
    from openpyxl import load_workbook
    wb = load_workbook(io.BytesIO(raw), read_only=True, data_only=True)
    try:
        table = wb["Tabel 1"]
        years = next(table.iter_rows(min_row=5, max_row=5, min_col=4, max_col=12, values_only=True))
        row = next(table.iter_rows(min_row=12, max_row=12, max_col=12, values_only=True))
        observations = workbook_rows(years, row)
    finally:
        wb.close()
    return {"source": SOURCE, "url": URL, "license": "CC-BY-4.0", "attribution": "Statistics Netherlands (CBS)",
            "license_url": "https://www.cbs.nl/en-gb/about-us/website/copyright",
            "release": "2026-11-18", "sha256": SHA256, "body_bytes": len(raw), "sheet": "Tabel 1",
            "cells": {"metric_label": "A12:C12", "years": "D5:L5", "values": "D12:L12"},
            "modified": "Selected national totals; normalized years and provisional flag.",
            "geography_scheme": "ISO3", "geography_id": "NLD", "unit": "GWh",
            "statistic_kind": "grid_delivery",
            "scope": "grid electricity supplied to Netherlands facilities whose principal activity is data centres",
            "observations": observations}

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("workbook", type=Path)
    print(json.dumps(extract(parser.parse_args().workbook), indent=2, ensure_ascii=False))
