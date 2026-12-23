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

URL = "https://www.federalregister.gov/api/v1/documents/2024-06469.json?fields%5B%5D=document_number&fields%5B%5D=publication_date&fields%5B%5D=title&fields%5B%5D=type&fields%5B%5D=pdf_url"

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
                raise ValueError("unexpected Federal Register response")
            trace["status"] = response.status
            raw = response.read(limit + 1)
            trace["body_completed_at"] = datetime.now(timezone.utc).isoformat()
            trace["transport_sha256"] = sha256(raw).hexdigest()
            if len(raw) > limit:
                raise ValueError("response exceeds bound")
            return raw

    scope = Scope(SOURCE_ID, "federalregister_api_v1", "one_notice_2024_06469_metadata_live")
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
                                 "--question", "What did OMB publish as 2024-06469?",
                                 "--tag", SOURCE_ID, "--as-of", instant.isoformat()],
                                check=True, capture_output=True, timeout=10)
        return json.loads(result.stdout)["evidence"]

    before = query(at - timedelta(microseconds=1))
    after = query(at)
    if before or after != [row]:
        raise ValueError("query cutoff mismatch")
    print(json.dumps(dict(trace, bytes=receipt["bytes"], retrieved_at=at.isoformat(),
                          before_count=len(before), at_count=len(after), kind=row["kind"],
                          document_id=row["payload"]["document_id"], published_at=row["published_at"],
                          published_date=row["payload"]["published_date"]), indent=2))

if __name__ == "__main__":
    main(Path(sys.argv[1]))
