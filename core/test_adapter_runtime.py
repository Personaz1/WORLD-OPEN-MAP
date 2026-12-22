import unittest
import tempfile
from datetime import datetime, timezone
from ingestion import Scope, RawStore, AdmissionDenied
from adapter_runtime import run_adapter, public_records
from test_adapter_sdk import parser

class RuntimeTests(unittest.TestCase):
    def run_fixture(self, root, *, publish=True, admitted=True, fetch=None, live=False, clock=None):
        now=datetime(2026,1,1,tzinfo=timezone.utc)
        scope=Scope("fixture","endpoint","workload")
        review=dict(dataset_id="fixture",endpoint_id="endpoint",workload_id="workload",reviewer="test")
        for key,value in dict(access="data_validated",cost="free_for_workload",
                billing="no_charge_possible",terms="ingestion_allowed",
                redistribution="public_allowed",attribution="requirements_satisfied").items():
            review[key]=dict(result=value,evidence_url="https://example.org/terms",checked_at=now.isoformat())
        if not publish: del review["redistribution"]
        if not admitted: del review["access"]
        return run_adapter(dict(source_id="fixture",url="https://example.org/data"),scope,review,
                           fetch or (lambda limit:b"[0,2]"),parser,RawStore(root),
                           retrieved_at=None if live else now.isoformat(),clock=clock,now=now)

    def test_pipeline(self):
        with tempfile.TemporaryDirectory() as root:
            result=self.run_fixture(root)
            self.assertEqual(len(public_records(result)),2)
            self.assertEqual(RawStore(root).get(result["receipt"]["sha256"]),b"[0,2]")

    def test_denial_before_fetch(self):
        with tempfile.TemporaryDirectory() as root:
            with self.assertRaises(AdmissionDenied):
                self.run_fixture(root,admitted=False,fetch=lambda limit:self.fail("unexpected fetch"))

    def test_publication_separate(self):
        with tempfile.TemporaryDirectory() as root:
            result=self.run_fixture(root,publish=False)
            with self.assertRaises(AdmissionDenied):
                public_records(result)

    def test_live_timestamp_after_fetch(self):
        order=[]
        def fetch(limit):
            order.append("fetch")
            return b"[0,2]"
        def clock():
            order.append("clock")
            return "2026-01-01T00:00:05Z"
        with tempfile.TemporaryDirectory() as root:
            result=self.run_fixture(root,live=True,fetch=fetch,clock=clock)
            self.assertEqual(order,["fetch","clock"])
            self.assertEqual({r["retrieved_at"] for r in result["records"]},
                             {"2026-01-01T00:00:05Z"})
