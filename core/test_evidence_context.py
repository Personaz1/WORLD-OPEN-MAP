import unittest
from evidence_context import evidence, compile_context, canonical

class ContextTests(unittest.TestCase):
    def row(self, **kw):
        args = dict(kind="news_claim", source_id="fixture", url="https://example.org",
                    retrieved_at="2026-01-02T00:00:00Z", published_at=None,
                    payload={"text":"synthetic fixture"}, tags=["energy"], raw_sha256="a"*64)
        args.update(kw)
        return evidence(**args)
    def compile(self, rows, **kw):
        args = dict(question="energy?", tags=["energy"], as_of="2026-01-03T00:00:00Z", max_bytes=4096)
        args.update(kw)
        return compile_context(rows, **args)
    def test_dedup_and_cutoff(self):
        r=self.row()
        future=self.row(retrieved_at="2026-01-04T00:00:00Z")
        self.assertEqual(self.compile([r,r,future])["evidence"], [r])
    def test_budget(self):
        r=self.row(payload={"text":"x"*5000})
        result=self.compile([r],max_bytes=512)
        self.assertEqual(result["omitted"],1)
        self.assertLessEqual(len(canonical(result).encode()),512)
    def test_tampering(self):
        r=self.row()
        r["payload"]["text"]="changed"
        with self.assertRaises(ValueError): self.compile([r])
    def test_distinct_sources(self):
        self.assertEqual(len(self.compile([self.row(),self.row(source_id="other")])["evidence"]),2)
    def test_naive_timestamp(self):
        with self.assertRaises(ValueError): self.row(retrieved_at="2026-01-02")
    def test_strict_payloads(self):
        with self.assertRaises(ValueError):
            self.compile([self.row()], strict_payloads=True)
        valid = self.row(payload={"publisher":"fixture","claim":"Reported assertion","language":"en"})
        self.assertEqual(self.compile([valid], strict_payloads=True)["evidence"], [valid])
