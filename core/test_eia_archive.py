import json
import unittest
from datetime import datetime, timedelta
from eia_archive import convert


def fixture(end=False):
    rows = []
    for h in range(24):
        period = (datetime(2024, 1, 1) + timedelta(hours=h+int(end))).strftime('%Y-%m-%dT%H')
        for metric, value in [('NG', '100'), ('D', '110'), ('TI', '-10')]:
            rows.append({'period': period, 'type': metric, 'value': value, 'value-units': 'megawatthours', 'respondent': 'US48'})
    return rows


def run(rows, convention='hour_start_utc', **patch):
    doc = {'response': {'frequency': 'hourly', 'total': str(len(rows)), 'data': rows, **patch}, 'request': {'api_key': 'synthetic-secret'}}
    return convert(json.dumps(doc).encode(), '2024-01-01', '2024-01-02', convention)


class ArchiveTest(unittest.TestCase):
    def test_day(self):
        result = run(fixture())
        self.assertEqual(result['days'][0]['totals'], {'generationMWh': 2400, 'demandMWh': 2640, 'netImportMWh': 240, 'residualMWh': 0})
        self.assertNotIn('synthetic-secret', json.dumps(result))
        self.assertFalse(result['source_verified'])

    def test_hour_end(self):
        self.assertEqual(run(fixture(True), 'hour_end_utc')['days'][0]['completeHours'], 24)

    def test_missing(self):
        r = run(fixture()[1:])['days'][0]
        self.assertEqual(r['completeHours'], 23)
        self.assertIsNone(r['totals'])

    def test_null(self):
        rows = fixture(); rows[0]['value'] = None
        self.assertIsNone(run(rows)['days'][0]['totals'])

    def test_no_data(self):
        self.assertEqual(run([])['days'][0]['completeHours'], 0)

    def test_bad_rows(self):
        for patch in [{'respondent': 'BA'}, {'type': 'DF'}, {'value-units': 'MW'}, {'value': 'NaN'}, {'period': '2024-01-02T00'}, {'value': True}]:
            rows = fixture(); rows[0].update(patch)
            with self.assertRaises(ValueError): run(rows)

    def test_duplicate(self):
        rows = fixture(); rows[1] = rows[0]
        with self.assertRaises(ValueError): run(rows)

    def test_truncated_page(self):
        with self.assertRaises(ValueError): run(fixture(), total='100')

    def test_wrong_frequency(self):
        with self.assertRaises(ValueError): run(fixture(), frequency='daily')

    def test_invalid_window(self):
        for a,b in [('2026-01-01','2026-01-02'),('2024-01-01','2024-03-01'),('2024-01-02','2024-01-01')]:
            with self.assertRaises(ValueError): convert(b'{}', a, b, 'hour_start_utc')


if __name__ == '__main__': unittest.main()
