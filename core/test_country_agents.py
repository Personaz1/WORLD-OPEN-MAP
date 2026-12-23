import json
from pathlib import Path
import tempfile
import unittest

from country_agents import Council
from evidence_context import canonical
from reference_series import ReferenceSeries
from workbench import compare


class CountryAgentTests(unittest.TestCase):
    def test_map_coverage_and_scoped_exchange(self):
        series = ReferenceSeries()
        with tempfile.TemporaryDirectory() as tmp:
            council = Council(series, Path(tmp) / "agents.sqlite3")
            path = Path(__file__).resolve().parents[1] / "data/ne110.countries.json"
            for feature in json.loads(path.read_bytes())["features"]:
                p = feature["properties"]
                code = p["ISO_A3"] if p["ISO_A3"] != "-99" else p["ADM0_A3"]
                self.assertIn("XKX" if code == "KOS" else code, council.agents)
            args = dict(code="ESP", focus="digital", year=2025)
            council.act(dict(args, action="material", title="Private note", url="https://example.org"))
            result = council.act(dict(args, action="cycle"))
            peer = result["history"][0]["peer"]
            self.assertNotEqual(peer, "ESP")
            self.assertEqual(result["facts"]["IT.NET.USER.ZS"]["year"], 2024)
            self.assertIn("advisor-ESP", result["prompt"])
            self.assertNotIn("Private note", canonical(council.history(peer, 2025)))
            self.assertEqual(council.history(peer, 2025)[0]["sender"], "ESP")
            self.assertEqual(council.agents["VAT"].facts(2025), {})

    def test_budget_and_cutoff(self):
        args = (ReferenceSeries(), ["ESP", "PRT"], "IT.NET.USER.ZS", 2000, 2025)
        result = compare(*args, max_bytes=8000)
        self.assertLessEqual(len(canonical(result).encode()), 8000)
        self.assertGreater(result["omitted"], 0)
        self.assertIn(2025, result["metadata"]["missing_years"]["ESP"])
        early = compare(*args, as_of="2024-01-01T00:00:00Z")
        self.assertNotIn("source", early["metadata"])
        self.assertEqual(early["evidence"], [])
