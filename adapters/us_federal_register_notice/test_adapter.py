import json
from hashlib import sha256
from pathlib import Path
import unittest
from adapter import parse

class NoticeTest(unittest.TestCase):
    raw = (Path(__file__).resolve().parent / "fixture.json").read_bytes()

    def test_exact_capture_and_dates(self):
        self.assertEqual(sha256(self.raw).hexdigest(), "0941e86def8894a5b877f3b07cd88d74defcab1bdfb0b0ca1a056959eaee4345")
        row, = parse(self.raw)
        self.assertEqual(row["kind"], "official_document")
        self.assertIsNone(row["published_at"])
        self.assertEqual(row["payload"]["published_date"], "2024-03-29")
        self.assertNotIn("effective_date", row["payload"])

    def test_rejects_unreviewed_content(self):
        for raw in (self.raw.replace(b"2024-06469", b"2024-06470", 1),
                    self.raw.replace(b'"Notice"', b'"Rule"'),
                    self.raw.replace(b"2024-03-29", b"2024-03-28", 1),
                    self.raw.replace(b"www.govinfo.gov", b"example.org"),
                    b'{"type":"Notice",' + self.raw[1:],
                    json.dumps({**json.loads(self.raw), "body": "unreviewed"}).encode()):
            with self.subTest(raw=raw), self.assertRaises(ValueError):
                list(parse(raw))
