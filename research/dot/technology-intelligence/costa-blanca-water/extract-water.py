"""Reproduce the two offline, hash-pinned 2025 extracts with Poppler."""
import hashlib
import json
from pathlib import Path
import re
import subprocess
import sys

MONTHS = "ene feb mar abr may jun jul ago sep oct nov dic".split()
SOURCES = {
    "chs": {
        "publisher": "Confederación Hidrográfica del Segura",
        "url": "https://www.chsegura.es/export/sites/chs/descargas/informaciongeneral/elorganismo/memoriaanual/docsdescarga/MEMORIA_CHS_2025.pdf#page=45",
        "table": "TAB-04",
        "page": 45,
        "sha256": "2d415c802df7df5c957094d24cf2ac3526973c6e1f1411ab6b90e718a737efed",
        "bytes": 39234766,
        "license": "CC-BY-SA-4.0",
        "reuse_url": "https://www.chsegura.es/es/aviso-legal/",
        "columns": ["distributed", "irrigation_designated", "public_supply_mct"],
    },
    "mct": {
        "publisher": "Mancomunidad de los Canales del Taibilla",
        "url": "https://www.mct.es/documents/74411/0/Memoria%2Bde%2BGesti%C3%B3n%2Bdel%2BServicio%2Bde%2Bla%2BMCT%2B2025/62d54914-36d5-45b6-8b66-25ad9d30a8bb#page=89",
        "table": "§4.2.1 / §4.2.2, ACUAMED Torrevieja",
        "page": 89,
        "sha256": "f3f57add6030c536e7488adbfeb9b770c32825be17752f8c2beb8ea5698bc16d",
        "bytes": 17996306,
        "reuse_terms": "Report legal notice on PDF page 2: cite source and last update date if applicable; no SPDX license claimed.",
        "columns": ["torrevieja_volume_in_mct_report"],
    },
}


def extract(key, path):
    source = SOURCES[key]
    with path.open("rb") as f:
        blob = f.read(source["bytes"] + 1)
    if len(blob) != source["bytes"] or hashlib.sha256(blob).hexdigest() != source["sha256"]:
        raise ValueError(f"{key}: changed PDF, recheck source and reuse terms")
    page = str(source["page"])
    raw = subprocess.check_output(
        ["pdftotext", "-layout", "-f", page, "-l", page, "-", "-"], input=blob
    ).decode()
    rows = {}
    totals = None
    if key == "mct":
        raw = raw.split("4.2.1.-", 1)[1].split("4.2.2.-", 1)[0]
    for line in raw.splitlines():
        bits = line.lower().split()
        if not bits:
            continue
        if key == "chs" and (re.fullmatch(r"[a-z]{3}-25", bits[0]) or bits[0] == "total"):
            label, entries = bits[0], bits[1:]
        elif key == "mct":
            labels = [i for i, bit in enumerate(bits) if re.fullmatch(r"[a-z]{3}-25|2025", bit)]
            if len(labels) != 1:
                continue
            index = labels[0]
            if len(bits[index + 1:]) != 6:
                raise ValueError("unexpected MCT column count")
            label = "total" if bits[index] == "2025" else bits[index]
            entries = [bits[index + 4]]
        else:
            continue
        if len(entries) != len(source["columns"]) or any(not re.fullmatch(r"\d{1,3}(?:\.\d{3})*|\d+", v) for v in entries):
            raise ValueError("unexpected values")
        values = [int(x.replace(".", "")) for x in entries]
        if label == "total":
            if totals is not None:
                raise ValueError("duplicate total")
            totals = values
        else:
            if label in rows:
                raise ValueError("duplicate month")
            rows[label] = values
    labels = [m + "-25" for m in MONTHS]
    if list(rows) != labels or [sum(x) for x in zip(*rows.values())] != totals:
        raise ValueError("missing months or annual sum mismatch")
    if key == "chs" and not all(a == b + c for a, b, c in rows.values()):
        raise ValueError("CHS monthly balance mismatch")
    return {
        "source": source, "unit": "m3", "year": 2025, "status": "reported_historical",
        "transformation": "Selected 2025 calendar-month observations, normalized to integer cubic metres.",
        "months": [{"period": f"2025-{i:02}", **dict(zip(source["columns"], rows[l]))}
                   for i, l in enumerate(labels, 1)],
        "published_annual": dict(zip(source["columns"], totals)),
    }


if __name__ == "__main__":
    print(json.dumps(extract(sys.argv[1], Path(sys.argv[2])), ensure_ascii=False, indent=2))
