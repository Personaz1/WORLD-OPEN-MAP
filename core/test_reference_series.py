import tempfile
import unittest
from pathlib import Path

from evidence_context import compile_context
from reference_series import ReferenceSeries


class ReferenceSeriesTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.series = ReferenceSeries()

    def test_publisher_economies_and_all_indicators(self):
        ref = self.series
        self.assertEqual(len(ref.entities), 217)
        self.assertNotIn("WLD", ref.entities)
        self.assertEqual(len(ref.metrics), 10)
        self.assertEqual((ref.first, ref.last), (1960, 2025))
        rows = list(ref.records(["ESP"], ref.metrics, 2024, 2024))
        self.assertEqual(len(rows), 10)
        values = {r["payload"]["indicator"]: r["payload"]["value"] for r in rows}
        self.assertEqual(values["SP.POP.TOTL"], 48848840)
        self.assertEqual(values["NE.EXP.GNFS.CD"], 639462804274.219)
        self.assertEqual(values["NE.IMP.GNFS.CD"], 567649024933.594)
        self.assertEqual(values["SP.DYN.LE00.IN"], 83.8878048780488)
        self.assertEqual(values["NY.GDP.MKTP.KD"], 1428595035672.37)
        self.assertEqual(values["NY.GDP.MKTP.CD"], 1725671652742.19)
        for row in rows:
            meta = ref.metrics[row["payload"]["indicator"]]
            self.assertTrue(meta["attribution"])
            self.assertTrue(meta["license_url"].startswith("https://"))
            self.assertEqual(meta["sha256"], row["raw_sha256"])
            self.assertNotEqual(meta.get("source_sha256"), row["raw_sha256"])

    def test_preserve_zero_and_omit_missing(self):
        rows = self.series.records(["ABW"], ["IT.NET.USER.ZS"], 1990, 1990)
        self.assertEqual([r["payload"]["value"] for r in rows], [0])
        rows = self.series.records(["ESP"], ["IT.NET.USER.ZS"], 2024, 2025)
        self.assertEqual([r["payload"]["year"] for r in rows], [2024])

    def test_deterministic_cutoff_and_id(self):
        args = (["ESP"], ["SP.POP.TOTL"], 1960, 1961)
        rows = list(self.series.records(*args))
        self.assertEqual(rows, list(self.series.records(*args)))
        self.assertEqual(len({r["id"] for r in rows}), 2)
        query = dict(question="Population?", tags=["ESP"], max_bytes=4096, strict_payloads=True)
        early = compile_context(rows, as_of="2026-12-07T23:59:59Z", **query)
        self.assertEqual(early["evidence"], [])
        ready = compile_context(rows, as_of="2026-12-08T00:00:00Z", **query)
        self.assertCountEqual(ready["evidence"], rows)

    def test_reject_unknown_code_or_range(self):
        for entity, metric, start, end in [
            ("WLD", "SP.POP.TOTL", 1960, 2025), ("ESP", "unknown", 1960, 2025),
            ("ESP", "SP.POP.TOTL", 1959, 2025), ("ESP", "SP.POP.TOTL", 2024, 2023)
        ]:
            with self.assertRaises(ValueError):
                list(self.series.records([entity], [metric], start, end))

    def test_reject_changed_archive_before_serving(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            (root / "population-reference.json").write_text("{}")
            with self.assertRaisesRegex(ValueError, "unrecognized reference snapshot"):
                ReferenceSeries(root)
