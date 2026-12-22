"""Offline-testable ingestion boundary; transport and trusted reviews are injected."""
from dataclasses import dataclass
from hashlib import sha256
from pathlib import Path
import os
import tempfile
from admission import evaluate


@dataclass(frozen=True)
class Scope:
    dataset_id: str
    endpoint_id: str
    workload_id: str


class AdmissionDenied(PermissionError):
    pass


class RawStore:
    def __init__(self, root):
        self.root = Path(root)

    def put(self, payload):
        if not isinstance(payload, bytes):
            raise TypeError('payload must be bytes')
        digest = sha256(payload).hexdigest()
        target = self.root / digest[:2] / digest
        target.parent.mkdir(parents=True, exist_ok=True)
        fd, name = tempfile.mkstemp(dir=target.parent)
        try:
            with os.fdopen(fd, 'wb') as stream:
                stream.write(payload)
                stream.flush()
                os.fsync(stream.fileno())
            try:
                os.link(name, target)
            except FileExistsError:
                if target.read_bytes() != payload:
                    raise IOError('stored content does not match digest')
        finally:
            os.unlink(name)
        return digest

    def get(self, digest):
        if len(digest) != 64 or any(c not in '0123456789abcdef' for c in digest):
            raise ValueError('invalid digest')
        payload = (self.root / digest[:2] / digest).read_bytes()
        if sha256(payload).hexdigest() != digest:
            raise IOError('snapshot integrity failure')
        return payload


def ingest(scope, review, fetch, validate, store, *, max_bytes, now=None):
    """Fetch one bounded payload only after scope and admission checks.

    fetch(limit) must enforce the limit during transfer. validate(bytes) must
    raise on invalid data. The caller must supply a trusted, scoped review and
    transport; neither review authentication nor HTTP is implemented here.
    """
    if type(max_bytes) is not int or max_bytes <= 0:
        raise ValueError('positive integer byte limit required')
    if any(review.get(k) != getattr(scope, k) for k in ('dataset_id', 'endpoint_id', 'workload_id')):
        raise AdmissionDenied('review scope mismatch')
    decision = evaluate(review, now=now)
    if not decision['ingestion']:
        raise AdmissionDenied(', '.join(decision['ingestion_blockers']))
    payload = fetch(max_bytes)
    if not isinstance(payload, bytes) or not payload or len(payload) > max_bytes:
        raise ValueError('empty, invalid or oversized payload')
    validate(payload)
    return {'scope': scope, 'sha256': store.put(payload), 'bytes': len(payload),
            'publication_review_passed': decision['publication']}
