from hashlib import sha256
from pathlib import Path
import unittest
from adapter import parse

class ReleaseTest(unittest.TestCase):
    raw = (Path(__file__).resolve().parent / "fixture.json").read_bytes()

    def test_exact_capture_and_attribution(self):
        self.assertEqual(sha256(self.raw).hexdigest(),
                         "e2c19f4879abbd978cabe90debe732b5c8fffff3fd162cde5cec5a47ab6794ef")
        row, = parse(self.raw)
        self.assertEqual(row["kind"], "news_claim")
        self.assertEqual(row["published_at"], "2025-01-10T16:01:30Z")
        self.assertEqual(row["payload"]["claim_status"], "reported_by_publisher")
        self.assertEqual(row["payload"]["publisher"], "NASA")
        self.assertNotIn("value", row["payload"])

    def test_rejects_unreviewed_content(self):
        for raw in (self.raw.replace(b"799137", b"799138"),
                    self.raw.replace(b'"publish"', b'"draft"'),
                    self.raw.replace(b"16:01:30", b"16:01:31"),
                    self.raw.replace(b"www.nasa.gov", b"example.org"),
                    self.raw.replace(b"Warmest", b"Coldest"),
                    b'{"id":799137,' + self.raw[1:]):
            with self.subTest(raw=raw), self.assertRaises(ValueError):
                list(parse(raw))
