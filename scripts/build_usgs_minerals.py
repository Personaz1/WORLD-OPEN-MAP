"""Preserve all USGS MCS 2026 World table rows, including qualifiers and notes."""
import argparse
import csv
import hashlib
import io
import json
from pathlib import Path

SHA = "582a0aa231aea53d8a97dc8d1cd3dfa5f885cf3760353e3d029d7f0ae4fbaaf5"
FIELDS = ["MCS chapter", "Section", "Commodity", "Country", "Statistics", "Statistics_detail", "Unit", "Year", "Value", "Notes", "Is critical mineral 2025", "Other notes"]
KEY = [0,1,2,4,5,6]

def build(path):
    raw = path.read_bytes()
    if hashlib.sha256(raw).hexdigest() != SHA:
        raise ValueError("Source checksum mismatch")
    reader = csv.reader(io.StringIO(raw.decode("cp1252")))
    if next(reader) != FIELDS:
        raise ValueError("Source schema mismatch")
    groups, seen, notes = {}, set(), {}
    count = 0
    for line, row in enumerate(reader, 2):
        if len(row) != len(FIELDS):
            raise ValueError("Malformed source record")
        if not row[1].startswith("World"):
            continue
        key = tuple(row[i] for i in KEY)
        identity = (*key,row[3],row[7])
        if identity in seen or row[4] not in ("Production","Reserves","Capacity") or row[7] not in ("2023","2024","2025"):
            raise ValueError("Ambiguous observation")
        seen.add(identity)
        group = groups.setdefault(key, [])
        note = row[11]
        if note not in notes:
            notes[note] = len(notes)
        group.append([row[3],int(row[7]),row[8],row[9],row[10],notes[note],line])
        count += 1
    if count != 3303 or len(groups) != 377:
        raise ValueError("Unexpected coverage")
    return {"schema":"civilization_os_usgs_mcs2026_world_v1","source":"https://doi.org/10.5066/P1WKQ63T",
        "source_item":"https://www.sciencebase.gov/catalog/item/69837e43b66b01367d7ec7c7",
        "source_csv":"MCS2026_Commodities_Data.csv","source_sha256":SHA,"encoding":"cp1252",
        "attribution":"USGS National Minerals Information Center, Mineral Commodity Summaries 2026",
        "license":"CC0-1.0","license_url":"https://creativecommons.org/publicdomain/zero/1.0/",
        "metadata_sha256":"0588a74c5257484630cd41dbb60cbd9ef4862bd24b6660a762d1aecf3c73e15a",
        "group_fields":[FIELDS[i] for i in KEY],"row_fields":["Country","Year","Value","Notes","Is critical mineral 2025","Other notes index","CSV record number"],
        "other_notes":list(notes),"groups":[{"id":i,"key":list(key),"rows":groups[key]} for i,key in enumerate(sorted(groups))]}

if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__);p.add_argument("source",type=Path);p.add_argument("output",type=Path);a=p.parse_args()
    doc=build(a.source);a.output.write_text(json.dumps(doc,ensure_ascii=False,separators=(",",":"),allow_nan=False)+"\n",encoding="utf-8")
    print("World records",sum(len(g["rows"]) for g in doc["groups"]),"exact series",len(doc["groups"]))
