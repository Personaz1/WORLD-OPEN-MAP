import unittest
from adapter_sdk import adapt_snapshot
from evidence_context import compile_context
from hashlib import sha256
import json

def parser(raw):
    for value in json.loads(raw):
        yield dict(kind="observation", payload=dict(entity_namespace="fixture", entity="A",
                   indicator="sample", unit="count", definition="Synthetic example",
                   year=2024, value=value), tags=["fixture"], published_at=None)

class AdapterSDKTests(unittest.TestCase):
    def adapt(self, raw=b"[0,2]", **kw):
        args=dict(source_id="fixture",url="https://example.org/data",
                  retrieved_at="2026-01-01T00:00:00Z",parser=parser)
        args.update(kw)
        return adapt_snapshot(raw, **args)

    def test_end_to_end(self):
        rows=self.adapt()
        self.assertEqual(rows[0]["raw_sha256"], sha256(b"[0,2]").hexdigest())
        self.assertEqual(rows,self.adapt())
        out=compile_context(rows,question="fixture?",tags=["fixture"],
                            as_of="2026-01-02T00:00:00Z",max_bytes=4096,strict_payloads=True)
        self.assertEqual(len(out["evidence"]),2)

    def test_limits_and_invalid_payload(self):
        for kw in (dict(max_records=1),dict(max_bytes=1),dict(max_records=True)):
            with self.assertRaises(ValueError):
                self.adapt(**kw)
        with self.assertRaises(ValueError):
            self.adapt(b"[true]")

    def test_parser_cannot_supply_provenance_fields(self):
        def bad(raw):
            yield dict(next(parser(raw)),raw_sha256="a"*64)
        with self.assertRaises(ValueError):
            self.adapt(parser=bad)
