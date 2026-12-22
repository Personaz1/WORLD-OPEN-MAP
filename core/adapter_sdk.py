"""Offline adapter SDK: source-specific parsing is supplied by reviewed contributors.

This boundary does not fetch, authenticate reviews, or authorize publication.
Only execute trusted adapter code. Raw bytes must come from the ingestion boundary.
"""
from hashlib import sha256
from evidence_context import evidence, stamp
from evidence_payload import validate_payload

def adapt_snapshot(raw, *, source_id, url, retrieved_at, parser, max_bytes=1048576, max_records=10000):
    if type(max_bytes) is not int or max_bytes <= 0 or type(max_records) is not int or max_records <= 0:
        raise ValueError("positive limits required")
    if not isinstance(raw, bytes) or not raw or len(raw) > max_bytes:
        raise ValueError("invalid snapshot size")
    stamp(retrieved_at)
    digest = sha256(raw).hexdigest()
    rows = []
    for item in parser(raw):
        if len(rows) >= max_records:
            raise ValueError("record limit exceeded")
        if not isinstance(item, dict) or set(item) != {"kind", "payload", "tags", "published_at"}:
            raise ValueError("invalid adapter output fields")
        validate_payload(item["kind"], item["payload"])
        rows.append(evidence(source_id=source_id, url=url, retrieved_at=retrieved_at,
                             raw_sha256=digest, **item))
    return rows
