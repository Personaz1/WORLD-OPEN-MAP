"""Run one live, reviewed NOAA request through the native runtime and query CLI."""
import argparse
from datetime import datetime, timedelta, timezone
from hashlib import sha256
import json
from pathlib import Path
import subprocess
import sys
from urllib.request import HTTPRedirectHandler, Request, build_opener

from replay import CORE, HERE, EvidenceIndex, RawStore, Scope, discover, public_records, run_adapter
from adapter import SOURCE_ID, parse

URL = ("https://erddap.gml.noaa.gov/erddap/tabledap/"
       "greenhouse_gases_co2_trends_monthly_global.csv?time,average,average_unc&time=2024-01-01T00:00:00Z")


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None


def live(root, review):
    manifest = discover(HERE.parent)[SOURCE_ID]
    if manifest["url"] != URL:
        raise ValueError("unreviewed endpoint")
    scope = Scope(SOURCE_ID, "erddap_tabledap_csv", "one_month_2024_01_cc0_live")
    store = RawStore(root / "raw")
    trace = {}

    def fetch(limit):
        with build_opener(NoRedirect()).open(Request(URL, headers={"Accept": "text/csv"}), timeout=15) as response:
            if (response.status, response.geturl(), response.headers.get_content_type()) != (200, URL, "text/csv"):
                raise ValueError("unexpected NOAA response")
            trace["status"] = response.status
            trace["body_read_started_at"] = datetime.now(timezone.utc).isoformat()
            raw = response.read(limit + 1)
            trace["body_read_completed_at"] = datetime.now(timezone.utc).isoformat()
            if len(raw) > limit:
                raise ValueError("response exceeds bound")
            trace["transport_sha256"] = sha256(raw).hexdigest()
            return raw

    def parse_live(raw):
        trace["parser_started_at"] = datetime.now(timezone.utc).isoformat()
        return parse(raw, capture_month=trace["body_read_completed_at"][:7])

    # The production default clock is used: no retrieval time, clock or admission time injected.
    result = run_adapter(manifest, scope, review, fetch, parse_live, store, max_bytes=4096, max_records=1)
    row, = public_records(result)
    receipt = result["receipt"]
    digest = receipt["sha256"]
    if not (sha256(store.get(digest)).hexdigest() == digest == row["raw_sha256"] == trace["transport_sha256"]):
        raise ValueError("raw-store digest mismatch")
    at = datetime.fromisoformat(row["retrieved_at"])
    if not (datetime.fromisoformat(trace["body_read_started_at"])
            <= datetime.fromisoformat(trace["body_read_completed_at"])
            <= at <= datetime.fromisoformat(trace["parser_started_at"])):
        raise ValueError("retrieval timestamp outside observed bounds")
    database = root / "evidence.sqlite"
    index = EvidenceIndex(database)
    try:
        index.add([row])
    finally:
        index.close()

    def query(instant):
        run = subprocess.run([sys.executable, str(CORE / "query_evidence.py"), str(database),
                              "--question", "NOAA 2024-01 monthly marine-surface CO2?",
                              "--tag", SOURCE_ID, "--as-of", instant.isoformat()],
                             check=True, capture_output=True, timeout=10)
        return json.loads(run.stdout)["evidence"]

    before = query(at - timedelta(microseconds=1))
    at_retrieval = query(at)
    if before or at_retrieval != [row]:
        raise ValueError("native CLI retrieval cutoff mismatch")
    return dict(trace, retrieved_at=at.isoformat(), bytes=receipt["bytes"], raw_sha256=digest,
                before_count=len(before), at_count=len(at_retrieval), value=row["payload"]["value"],
                uncertainty=row["payload"]["source_uncertainty"], unit=row["payload"]["unit"])


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("new_work_directory", type=Path)
    p.add_argument("scoped_review", type=Path)
    a = p.parse_args()
    review = json.loads(a.scoped_review.read_bytes())
    a.new_work_directory.mkdir(parents=True, exist_ok=False)
    print(json.dumps(live(a.new_work_directory, review), indent=2))
