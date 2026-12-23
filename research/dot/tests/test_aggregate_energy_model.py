import sys
import unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1] / "scripts"))
from aggregate_energy_model import Scenario, balance_mwh, pair_context

class AggregateTests(unittest.TestCase):
    def test_import_export_sign_and_hour(self):
        self.assertEqual(balance_mwh(50,60,-10), 0)
        self.assertEqual(balance_mwh(80,60,10,0.5), 5)

    def test_missing_is_not_zero(self):
        self.assertIsNone(balance_mwh(20,None,20))

    def test_scenario_unit_conversion(self):
        d = Scenario(1.2,1.2,0.5,10).solve()
        self.assertEqual(d["statistic_kind"], "scenario")
        self.assertAlmostEqual(d["compute_twh"],0.5)
        self.assertAlmostEqual(d["flop"],1.8e16)

    def test_guards(self):
        for args in [(1,.9,.5,10), (1,1.2,1.1,10), (-1,1.2,.1,10), (1,1.3,1,float("inf"))]:
            with self.assertRaises(ValueError):
                Scenario(*args).solve()
        with self.assertRaises(ValueError):
            balance_mwh(0,0,0,0)

    def test_exact_context_and_null(self):
        common = dict(geography_scheme="ISO3", geography_id="IRL", scope_id="test", year=2024)
        ict = dict(common, unit="pct", value=None, release="trade-v1")
        demand = dict(common, unit="TWh", value=7, release="demand-v1")
        self.assertIsNone(pair_context(ict,demand)["ict_pct"])
        for override in [dict(year=2025),dict(geography_scheme="region"),dict(scope_id="other"),dict(unit="MW")]:
            self.assertIsNone(pair_context(ict,demand | override))
