"""Run a reviewed adapter with injected transport and explicit publication policy."""
from adapter_sdk import adapt_snapshot
from ingestion import ingest, AdmissionDenied
from evidence_context import stamp
from datetime import datetime, timezone

def run_adapter(manifest, scope, review, fetch, parser, store, *,
                retrieved_at=None, clock=None, max_bytes=1048576, max_records=10000, now=None):
    if manifest["source_id"] != scope.dataset_id:
        raise AdmissionDenied("manifest and review dataset mismatch")
    if retrieved_at is not None and clock is not None:
        raise ValueError('choose replay timestamp or live clock, not both')
    if retrieved_at is not None:
        stamp(retrieved_at)
    clock = clock or (lambda: datetime.now(timezone.utc).isoformat())
    rows = []
    def validate(raw):
        captured_at = retrieved_at if retrieved_at is not None else clock()
        stamp(captured_at)
        rows.extend(adapt_snapshot(raw, source_id=manifest["source_id"],
                    url=manifest["url"], retrieved_at=captured_at, parser=parser,
                    max_bytes=max_bytes, max_records=max_records))
    receipt = ingest(scope, review, fetch, validate, store, max_bytes=max_bytes, now=now)
    return {"receipt": receipt, "records": rows}

def public_records(result):
    if result["receipt"]["publication_review_passed"] is not True:
        raise AdmissionDenied("publication review required")
    return result["records"]
