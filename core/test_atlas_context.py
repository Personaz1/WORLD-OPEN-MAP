import json
import unittest
from atlas_context import atlas_records
from evidence_context import compile_context

class AtlasTests(unittest.TestCase):
    def test_cache(self):
        raw=json.dumps(dict(meta=dict(fetched_at="2026-01-01T00:00:00Z"),
            indicators=dict(pop=dict(code="SP.POP.TOTL",family="People",unit="people",description="population",what_it_misses="estimate")),
            values=dict(pop=dict(ESP=dict(year=2024,value=0))))).encode()
        rows=list(atlas_records(raw,country="ESP",cache_available_at="2026-01-02T00:00:00Z"))
        self.assertEqual(rows[0]["payload"]["value"],0)
        self.assertIsNone(rows[0]["payload"]["original_response_hash"])
        self.assertEqual(list(atlas_records(raw,country="FRA",cache_available_at="2026-01-02T00:00:00Z")),[])
        self.assertEqual(compile_context(rows,question="test",tags=["ESP"],as_of="2026-01-01T00:00:00Z",max_bytes=4096)["evidence"],[])

    def test_real_cache_cannot_be_backdated(self):
        from pathlib import Path
        raw = (Path(__file__).resolve().parents[1] / "data" / "wb.json").read_bytes()
        with self.assertRaisesRegex(ValueError, "precedes its declared fetch time"):
            compile_context(
                atlas_records(raw, country="ESP", cache_available_at="2026-01-01T00:00:00Z"),
                question="test", tags=["ESP"], as_of="2026-02-01T00:00:00Z", max_bytes=16000)

    def test_compare_as_instants_not_strings(self):
        raw = json.dumps(dict(meta=dict(fetched_at="2026-01-01T00:00:00Z"),
                              indicators={}, values={})).encode()
        self.assertEqual(list(atlas_records(
            raw, country="ESP", cache_available_at="2025-12-31T19:00:00-05:00")), [])
        with self.assertRaisesRegex(ValueError, "precedes"):
            list(atlas_records(raw, country="ESP", cache_available_at="2026-01-01T01:00:00+02:00"))

    def test_reject_naive_cache_timestamps(self):
        for fetched_at, available_at in [
            ("2026-01-01", "2026-01-02T00:00:00Z"),
            ("2026-01-01T00:00:00Z", "2026-01-02"),
        ]:
            with self.subTest(fetched_at=fetched_at, available_at=available_at):
                raw = json.dumps(dict(meta=dict(fetched_at=fetched_at),
                                      indicators={}, values={})).encode()
                with self.assertRaisesRegex(ValueError, "timezone required"):
                    list(atlas_records(raw, country="ESP", cache_available_at=available_at))
