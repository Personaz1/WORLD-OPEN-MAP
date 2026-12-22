"""Prove a new parser can reach the public query boundary without core edits."""
import tempfile
import unittest
from pathlib import Path
from test_adapter_runtime import RuntimeTests
from evidence_index import EvidenceIndex
from adapter_runtime import public_records
from adapter_registry import discover
from test_adapter_registry import RegistryTests

class EndToEndTests(unittest.TestCase):
    def test_external_source_to_context(self):
        with tempfile.TemporaryDirectory() as root:
            RegistryTests().fixture(root,"fixture")
            self.assertIn("fixture",discover(root))
            result=RuntimeTests().run_fixture(Path(root)/"raw")
            index=EvidenceIndex(Path(root)/"public.sqlite")
            try:
                index.add(public_records(result))
                out=index.query(question="What are the sample values?",tags=["fixture"],
                                as_of="2026-01-02T00:00:00Z")
                self.assertEqual(sorted(r["payload"]["value"] for r in out["evidence"]),[0,2])
            finally:
                index.close()
