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
