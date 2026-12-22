import json
from pathlib import Path
import tempfile
import unittest

from adapter import parse, SOURCE_ID
from replay import HERE, replay
from evidence_index import EvidenceIndex
from datetime import datetime, timedelta


class NOAAIntegration(unittest.TestCase):
    def setUp(self):
        self.raw = (HERE / "fixture.csv").read_bytes()
        self.capture = json.loads((HERE / "capture.json").read_bytes())

    def test_native_round_trip(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            ran = replay(root)
            a = ran["records"][0]
            self.assertEqual(a["raw_sha256"], self.capture["sha256"])
            self.assertEqual(a["payload"]["source_uncertainty"], 0.14)
            self.assertEqual(a["payload"]["reference_period_end_exclusive"], "2024-02-01")
            index = EvidenceIndex(root / "evidence.sqlite")
            try:
                at = datetime.fromisoformat(self.capture["retrieved_at"])
                q = dict(question="NOAA monthly aggregate?", tags=[SOURCE_ID])
                self.assertEqual(index.query(**q, as_of=(at - timedelta(microseconds=1)).isoformat())["evidence"], [])
                self.assertEqual(index.query(**q, as_of=at.isoformat())["evidence"], [a])
            finally:
                index.close()

    def test_fail_closed_on_drift(self):
        for mutated in (self.raw.replace(b"422.2", b"NaN"),
                        self.raw.replace(b"2024-01", b"2024-02"),
                        self.raw.replace(b"average_unc", b"trend_unc"),
                        self.raw.replace(b"micromol mol-1", b"kg"),
                        self.raw.replace(b"422.2", b""),
                        self.raw + b"2024-01-01T00:00:00Z,422.2,0.14\n"):
            with self.subTest(mutated=mutated), self.assertRaises(ValueError):
                list(parse(mutated))
