import sys
import unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1] / "scripts"))
from cbs_datacenter_annual import LABEL, workbook_rows

class CbsTests(unittest.TestCase):
    def setUp(self):
        self.years = [*range(2017, 2025), "2025*"]
        self.row = [LABEL, "Totaal", "GWh", *range(9)]
    def test_numeric_years_and_provisional(self):
        data = workbook_rows(self.years, self.row)
        self.assertEqual(len(data), 9)
        self.assertEqual(data[0]["year"], 2017)
        self.assertEqual(data[-1], {"year":2025,"value":8,"release_status":"provisional"})
    def test_schema_or_unit_drift(self):
        for years, row in [([*range(2017, 2026)], self.row),
                           (self.years, [*self.row[:2],"MWh",*self.row[3:]]),
                           (self.years, [*self.row[:-1], None])]:
            with self.assertRaises(ValueError):
                workbook_rows(years, row)
