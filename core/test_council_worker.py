"""Offline checks for resumable actions, manual overrides and provider caps."""
import json
from pathlib import Path
import tempfile
import unittest

from country_agents import Council
from reference_series import ReferenceSeries
from council_worker import Automation, Paused
from council_clients import configuration, retry_seconds


class WorkerTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        self.council = Council(ReferenceSeries(), self.root / "agents.sqlite3")
        self.worker = Automation(self.council, True)

    def test_restart_after_rate_limit(self):
        a = self.worker
        code, generation = a._claim()
        self.assertEqual(code, "ESP")
        self.assertIsNone(a._claim())
        a._checkpoint(code, generation, "plan", lambda: {"topic": "school"})
        a._finish(code, generation, retry_at=1)
        restarted = Automation(self.council)
        restarted.control(dict(action="pause", code=code))
        self.assertIsNone(restarted._claim())
        with self.assertRaises(Paused):
            restarted.clients.reserve("worldbank")
        restarted.control(dict(action="resume", code=code))
        job = restarted._claim()
        self.assertEqual(job[0], code)
        self.assertEqual(restarted._checkpoint(*job, "plan", lambda: self.fail("duplicate")),
                         {"topic": "school"})
        report = dict(code=code, peer="PRT", indicator="school", observations=[], peer_observations=[])
        restarted._finish(*job, report=report)
        self.assertEqual(restarted.reports("PRT")[0]["code"], code)
        self.assertEqual(restarted.reports("FRA"), [])
        self.assertEqual(restarted.status("ESP")["completed"], 1)
        restarted.control(dict(action="enqueue", code="ITA"))
        self.assertEqual(restarted._claim()[0], "ITA")

    def test_limits_fail_closed(self):
        path = self.root / "limits.json"
        path.write_text(json.dumps({"provider": "openrouter", "limits":{"openrouter":{"rpd": 12}}}))
        self.assertEqual(configuration(self.root)[2]["openrouter"]["rpd"], 12)
        for config in ({"provider": "paid"}, {"limits": {"openrouter": {"rpd": 500}}}):
            path.write_text(json.dumps(config))
            with self.assertRaises(ValueError):
                configuration(self.root)
        self.assertGreaterEqual(retry_seconds({"Retry-After": "600"}), 600)
