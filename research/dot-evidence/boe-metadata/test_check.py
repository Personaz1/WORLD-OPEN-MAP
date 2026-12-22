import json
import unittest

from check import HERE, parse, run


class BOETest(unittest.TestCase):
    def setUp(self):
        self.raw = (HERE / "fixture.xml").read_bytes()
        self.r = json.loads((HERE / "receipt.json").read_bytes())

    def test_exact_pinned_replay_and_temporal_separation(self):
        r = run(self.raw, self.r["api"])
        self.assertEqual(r, self.r["pinned_replay"])
        self.assertEqual(r["before_retrieval"], 0)
        self.assertEqual(r["at_retrieval"], 1)
        self.assertNotEqual(r["payload"]["act_date"], r["payload"]["gazette_publication_date"])
        self.assertNotEqual(r["payload"]["gazette_publication_date"], r["payload"]["entry_into_force_date_as_reported"])

    def test_wrong_identity(self):
        with self.assertRaisesRegex(ValueError, "identity"):
            parse(self.raw.replace(b"BOE-A-2015-10565", b"BOE-A-2015-10566"))

    def test_duplicate_and_invalid_date(self):
        with self.assertRaisesRegex(ValueError, "duplicate"):
            parse(self.raw.replace(b"</metadatos>", b"<titulo>duplicate</titulo></metadatos>"))
        with self.assertRaises(ValueError):
            parse(self.raw.replace(b"20151002", b"20150231"))

    def test_reject_dtd(self):
        with self.assertRaisesRegex(ValueError, "declarations"):
            parse(self.raw.replace(b"<response>", b"<!DOCTYPE response><response>"))

    def test_receipt_must_match(self):
        with self.assertRaisesRegex(ValueError, "do not match"):
            run(self.raw + b"\n", self.r["api"])
