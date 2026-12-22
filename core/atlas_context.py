"""Adapt the existing atlas cache without claiming original API response provenance."""
import argparse
import hashlib
import json
from pathlib import Path
from evidence_context import evidence, compile_context, canonical, stamp
from math import isfinite
from evidence_payload import validate_payload

def atlas_records(raw, *, country, cache_available_at):
    doc = json.loads(raw)
    fetched_at = doc["meta"]["fetched_at"]
    if not isinstance(fetched_at, str) or not isinstance(cache_available_at, str):
        raise ValueError("cache timestamps must be ISO 8601 strings with a timezone")
    if stamp(cache_available_at) < stamp(fetched_at):
        raise ValueError("cache availability precedes its declared fetch time")
    digest = hashlib.sha256(raw).hexdigest()
    for key, meta in sorted(doc["indicators"].items()):
        row = doc["values"].get(key, {}).get(country)
        if row is None:
            continue
        value, year = row["value"], row["year"]
        if type(value) not in (int,float) or not isfinite(value) or type(year) is not int:
            raise ValueError("invalid atlas observation")
        code = meta["code"]
        owid = code.startswith("OWID:")
        url = meta["source_url"] if owid else "https://data.worldbank.org/indicator/" + code
        payload = dict(entity_namespace="atlas_iso3", entity=country,
                       indicator=code, year=year, value=value, unit=meta["unit"],
                       definition=meta["description"], caveat=meta["what_it_misses"],
                       artifact_kind="derived_atlas_cache", cache_reported_fetch=fetched_at,
                       original_response_hash=None)
        validate_payload("observation", payload)
        yield evidence(kind="observation", source_id="owid:"+code[5:] if owid else "wdi:"+code,
                       url=url, retrieved_at=cache_available_at, published_at=None,
                       raw_sha256=digest, tags=[country, key, meta["family"].lower()],
                       payload=payload)

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("cache",type=Path)
    p.add_argument("--country",required=True)
    p.add_argument("--available-at",required=True,help="Verified availability of this cache artifact, not observation year")
    p.add_argument("--as-of",required=True)
    p.add_argument("--question",required=True)
    p.add_argument("--max-bytes",type=int,default=16000)
    a=p.parse_args()
    with a.cache.open("rb") as f: raw=f.read(8*1024*1024+1)
    if len(raw)>8*1024*1024: raise ValueError("cache too large")
    try:
        result=compile_context(atlas_records(raw,country=a.country,cache_available_at=a.available_at),
                               question=a.question,tags=[a.country],as_of=a.as_of,max_bytes=a.max_bytes,strict_payloads=True)
    except ValueError as exc:
        p.error(str(exc))
    print(canonical(result))

if __name__=="__main__": main()
