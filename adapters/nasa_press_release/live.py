"""Fetch one reviewed live record; demonstrate both native query cutoffs."""
from datetime import datetime, timedelta, timezone
from hashlib import sha256
import json
from pathlib import Path
import subprocess
import sys
from urllib.request import HTTPRedirectHandler, Request, build_opener

from adapter import SOURCE_ID, parse
HERE = Path(__file__).resolve().parent
CORE = HERE.parents[1] / "core"
sys.path.insert(0, str(CORE))
from adapter_registry import discover
from adapter_runtime import public_records, run_adapter
from evidence_index import EvidenceIndex
from ingestion import RawStore, Scope

URL = "https://www.nasa.gov/wp-json/wp/v2/press-release/799137?_fields=id,link,date_gmt,status,type,title"

class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None

def main(root):
    root.mkdir(exist_ok=False)
    manifest = discover(HERE.parent)[SOURCE_ID]
    if manifest["url"] != URL:
        raise ValueError("unreviewed URL")
    store = RawStore(root / "raw")
    trace = {}

    def fetch(limit):
        with build_opener(NoRedirect()).open(Request(URL, headers={"Accept": "application/json"}), timeout=15) as response:
            if (response.status, response.geturl(), response.headers.get_content_type()) != (200, URL, "application/json"):
                raise ValueError("unexpected NASA response")
            trace["status"] = response.status
            raw = response.read(limit + 1)
            trace["body_completed_at"] = datetime.now(timezone.utc).isoformat()
            trace["transport_sha256"] = sha256(raw).hexdigest()
            if len(raw) > limit:
                raise ValueError("response exceeds bound")
            return raw

    scope = Scope(SOURCE_ID, "nasa_wordpress_press_release", "one_press_release_25_002_metadata_live")
    review = json.loads((HERE / "review.json").read_bytes())
    result = run_adapter(manifest, scope, review, fetch, parse, store, max_bytes=4096, max_records=1)
    row, = public_records(result)
    receipt = result["receipt"]
    digest = receipt["sha256"]
    if not (sha256(store.get(digest)).hexdigest() == digest == row["raw_sha256"] == trace["transport_sha256"]):
        raise ValueError("persisted digest mismatch")
    at = datetime.fromisoformat(row["retrieved_at"])
    if at < datetime.fromisoformat(trace["body_completed_at"]):
        raise ValueError("predated retrieval")
    db = root / "index.sqlite"
    index = EvidenceIndex(db)
    try:
        index.add([row])
    finally:
        index.close()

    def query(instant):
        result = subprocess.run([sys.executable, str(CORE / "query_evidence.py"), str(db),
                                 "--question", "What did NASA report about the 2024 temperature record?",
                                 "--tag", SOURCE_ID, "--as-of", instant.isoformat()],
                                check=True, capture_output=True, timeout=10)
        return json.loads(result.stdout)["evidence"]

    before = query(at - timedelta(microseconds=1))
    after = query(at)
    if before or after != [row]:
        raise ValueError("query cutoff mismatch")
    print(json.dumps(dict(trace, bytes=receipt["bytes"], retrieved_at=at.isoformat(),
                          before_count=len(before), at_count=len(after), kind=row["kind"],
                          release_id=row["payload"]["release_id"], published_at=row["published_at"],
                          claim_status=row["payload"]["claim_status"]), indent=2))

if __name__ == "__main__":
    main(Path(sys.argv[1]))
