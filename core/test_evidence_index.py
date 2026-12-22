import tempfile
import unittest
from pathlib import Path
from evidence_index import EvidenceIndex
from adapter_sdk import adapt_snapshot
from test_adapter_sdk import parser

class IndexTests(unittest.TestCase):
    def test_persistence_dedup_cutoff_and_atomicity(self):
        rows=adapt_snapshot(b"[0,2]",source_id="fixture",url="https://example.org/data",
                            retrieved_at="2026-01-01T00:00:00Z",parser=parser)
        with tempfile.TemporaryDirectory() as root:
            path=Path(root)/"index.sqlite"
            index=EvidenceIndex(path)
            bad=dict(rows[1],id="bad")
            with self.assertRaises(ValueError):
                index.add([rows[0],bad])
            args=dict(question="fixture?",tags=["fixture"],as_of="2026-01-02T00:00:00Z")
            self.assertEqual(index.query(**args)["evidence"],[])
            index.add(rows)
            index.add(rows)
            index.close()
            index=EvidenceIndex(path)
            self.assertEqual(len(index.query(**args)["evidence"]),2)
            args["as_of"]="2025-12-31T23:59:59Z"
            self.assertEqual(index.query(**args)["evidence"],[])
            index.close()
