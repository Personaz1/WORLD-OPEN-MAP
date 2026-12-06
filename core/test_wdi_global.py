import hashlib
import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from test_wdi_series import fixture
from wdi_global import load_global
from wdi_series import timeline


def encode(x):
    return (json.dumps(x, ensure_ascii=False, allow_nan=False, indent=2, sort_keys=True)+'\n').encode()


def digest(x):
    return hashlib.sha256(x).hexdigest()


class GlobalTest(unittest.TestCase):
    def setUp(self):
        self.tmp = TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name)
        s, p = fixture()
        aggregate, _ = fixture()
        for row in aggregate['rows']:
            row['economy_id'] = 'WLD'
        aggregate['requested_without_response'] = {'WLD': [2002]}
        empty = {**s, 'rows': [], 'requested_without_response': {}}
        self.docs = {'annual-series.json': s, 'aggregates.json': aggregate, 'unclassified.json': empty,
                     'coverage.json': {}, 'publisher-roster.json': {'scope_source_id': '2', 'entries': {
                         'ZZZ': {'publisher_code':'ZZZ','kind':'publisher_economy'},
                         'WLD': {'publisher_code':'WLD','kind':'publisher_aggregate'}}}}
        self.p = {**p, 'schema':'civilization_os_wdi_annual_provenance_v1',
                  'worldbank_total_observations':6,'coverage_group_totals':{
                      'publisher_economy':{'observations':3}, 'publisher_aggregate':{'observations':3}, 'unclassified':{'observations':0}}}
        del self.p['request']['economies']
        del self.p['api_total']

    def write(self):
        files = {k:encode(v) for k,v in self.docs.items()}
        self.p['files'] = {k:{'sha256':digest(v),'bytes':len(v)} for k,v in files.items()}
        self.p['normalized_sha256'] = digest(files['annual-series.json'])
        vintage = digest(encode({k:digest(v) for k,v in files.items()}))
        base = self.root/'vintages'/vintage
        run = digest(encode(self.p))
        (base/'runs'/run).mkdir(parents=True,exist_ok=True)
        for k,v in files.items(): (base/k).write_bytes(v)
        (base/'runs'/run/'provenance.json').write_bytes(encode(self.p))
        (self.root/'latest.json').write_bytes(encode({'vintage':vintage,'run':run,'annual_series':f'vintages/{vintage}/annual-series.json'}))
        return base

    def test_categories(self):
        self.write(); groups, _, _ = load_global(self.root)
        self.assertEqual(list(groups['publisher_economy'][0]), ['ZZZ'])
        self.assertEqual(list(groups['publisher_aggregate'][0]), ['WLD'])
        self.assertEqual(timeline(groups['publisher_economy'],'ZZZ')[2]['availability'],'not_returned')

    def test_corruption(self):
        base = self.write(); (base/'aggregates.json').write_bytes(b'{}')
        with self.assertRaises(ValueError): load_global(self.root)

    def test_wrong_roster_category(self):
        self.docs['publisher-roster.json']['entries']['WLD']['kind']='publisher_economy'
        self.write()
        with self.assertRaises(ValueError): load_global(self.root)

    def test_total_mismatch(self):
        self.p['worldbank_total_observations']=7; self.write()
        with self.assertRaises(ValueError): load_global(self.root)

    def test_empty_group_not_silently_discarded(self):
        self.docs['unclassified.json']['rows']=[self.docs['annual-series.json']['rows'][0]]
        self.write()
        with self.assertRaises(ValueError): load_global(self.root)


if __name__ == '__main__': unittest.main()
