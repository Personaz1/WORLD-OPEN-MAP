import copy
import json
import unittest

from check import HERE, Page, compile_trial, project


class ECBTest(unittest.TestCase):
    def setUp(self):
        self.data = json.loads((HERE / "receipt.json").read_bytes())

    def test_pinned_reproduction_and_cutoffs(self):
        actual = compile_trial(self.data["projected"], self.data["receipts"])
        self.assertEqual(actual["contexts"], self.data["contexts"])
        self.assertTrue(actual["same_publisher_agreement"])
        self.assertEqual(actual["percentage_point_change"], "-0.25")
        self.assertEqual(actual["contexts"]["decision_captured"]["kinds"], ["official_document"])

    def test_provenance(self):
        receipts = self.data["receipts"]
        r = compile_trial(self.data["projected"], receipts)
        for record in r["reference_context"]["evidence"]:
            key = record["source_id"].rsplit(":", 1)[1]
            self.assertEqual(record["raw_sha256"], receipts[key]["sha256"])
            self.assertEqual(record["retrieved_at"], receipts[key]["retrieved_at"])
            self.assertIsNone(record["published_at"])  # no midnight manufactured

    def test_valid_disagreement_is_not_silently_removed(self):
        changed = copy.deepcopy(self.data["projected"])
        changed["announced_percent"] = "3.51"
        result = compile_trial(changed, self.data["receipts"])
        self.assertFalse(result["same_publisher_agreement"])
        self.assertEqual(len(result["reference_context"]["evidence"]), 2)

    def test_unrelated_or_malformed_artifact_is_rejected(self):
        malformed = Page(b"<html><p>ECB</p></html>")
        with self.assertRaises(ValueError):
            project(malformed, malformed)
        self.data["receipts"]["table"]["url"] = self.data["receipts"]["decision"]["url"]
        with self.assertRaisesRegex(ValueError, "unexpected receipt"):
            compile_trial(self.data["projected"], self.data["receipts"])


if __name__ == "__main__":
    unittest.main()
