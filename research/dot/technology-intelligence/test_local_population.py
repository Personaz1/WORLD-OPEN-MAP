from pathlib import Path
from unittest import TestCase
import json
from local_population import select
def raw(code):
    return Path(__file__).with_name("snapshots").joinpath("INE-"+code+".json").read_bytes()
class StockTests(TestCase):
    def test_exact_published_counts_and_delta(self):
        rows=[select(c,raw(c)) for c in ("DPOP814","DPOP466","DPOP424")]
        self.assertEqual([x["values"][2026] for x in rows],[103514,372249,2078737])
        self.assertEqual([x["delta"] for x in rows],[4981,6028,48700])
        self.assertTrue(all(x["net_migration"] is None for x in rows))
        self.assertEqual([x["geography_level"] for x in rows],["municipality","municipality","province"])
    def test_mismatch_and_null(self):
        with self.assertRaises(ValueError):
            select("DPOP466",raw("DPOP424"))
        d=json.loads(raw("DPOP814"));d["Data"][1]["Secreto"]=True
        t=select("DPOP814",json.dumps(d).encode())
        self.assertIsNone(t["values"][2026])
        self.assertIsNone(t["delta"])
