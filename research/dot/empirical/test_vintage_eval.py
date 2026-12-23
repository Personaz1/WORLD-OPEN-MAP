import unittest
from pathlib import Path
import vintage_eval as v

class VintageTests(unittest.TestCase):
    def test_public_replay(self):
        r=v.evaluate(Path(__file__).with_name("vintages"))
        a=r["next_fixed_snapshot"];b=r["mature_fixed_snapshot"]
        self.assertEqual((a["n_pair_scored"],b["n_pair_scored"]),(2,2))
        self.assertNotEqual(a["folds"][0]["observed_growth_pct"],b["folds"][0]["observed_growth_pct"])
        self.assertEqual(a["folds"][0]["carry_last_growth_pct"],b["folds"][0]["carry_last_growth_pct"])
    def test_no_future_value_or_vintage(self):
        s={"2021-02-01":{"2021-01-01":1.0}}
        with self.assertRaisesRegex(ValueError,"invalid origin"):
           v.one_fold(s,*v.FOLDS[0][:4],"2021-01-01")
        with self.assertRaisesRegex(ValueError,"target present"):
           v.one_fold(s,*v.FOLDS[0])
    def test_missing_and_quarter_unit_scale(self):
        a,b="2020-04-01","2020-07-01"
        self.assertIsNone(v.growth({a:5},a,b))
        self.assertIsNone(v.growth({a:0,b:6},a,b))
        self.assertAlmostEqual(v.growth({a:5,b:6},a,b),v.growth({a:10,b:12},a,b))
        self.assertIsNone(v.summarize([])["mae_percentage_points"]["zero_growth_pct"])
    def test_interval_score(self):
        self.assertEqual(v.interval_score(1,1,2,.8),1)
        self.assertAlmostEqual(v.interval_score(3,1,2,.8),11)
        with self.assertRaises(ValueError):v.interval_score(1,2,1,.8)
