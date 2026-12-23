"""Validate the genuine dated capture using the native SDK, RawStore and query CLI."""
import argparse
from datetime import datetime
import hashlib
import json
from pathlib import Path
import sys

HERE = Path(__file__).resolve().parent
CORE = HERE.parents[1] / "core"
sys.path.insert(0, str(CORE))
from adapter_registry import discover
from adapter_runtime import run_adapter, public_records
from evidence_index import EvidenceIndex
from ingestion import Scope, RawStore
from adapter import SOURCE_ID, parse


def replay(root):
    m = discover(HERE.parent)[SOURCE_ID]
    raw = (HERE / "fixture.csv").read_bytes()
    capture = json.loads((HERE / "capture.json").read_bytes())
    review = json.loads((HERE / "review.json").read_bytes())
    if (capture["url"], capture["status"], capture["type"], capture["bytes"], capture["sha256"]) != (
            m["url"], 200, "text/csv", len(raw), hashlib.sha256(raw).hexdigest()):
        raise ValueError("capture, manifest and fixture do not match")
    scope = Scope(SOURCE_ID, "erddap_tabledap_csv", "one_month_2024_01_cc0_replay")
    store = RawStore(root / "raw")
    now = datetime.fromisoformat(capture["retrieved_at"])
    result = run_adapter(m, scope, review, lambda limit: raw[:limit+1], parse,
                         store, retrieved_at=capture["retrieved_at"], now=now,
                         max_bytes=4096, max_records=1)
    if store.get(result["receipt"]["sha256"]) != raw:
        raise ValueError("raw-store round trip failed")
    index = EvidenceIndex(root / "evidence.sqlite")
    try:
        index.add(public_records(result))
    finally:
        index.close()
    return result


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("new_work_directory", type=Path)
    a = p.parse_args()
    a.new_work_directory.mkdir(parents=True, exist_ok=False)
    r = replay(a.new_work_directory)
    print(json.dumps({"sha256": r["receipt"]["sha256"], "records": len(r["records"]),
                      "publication_review_passed": r["receipt"]["publication_review_passed"]}))
