import copy
import hashlib
import json
from pathlib import Path
import tempfile
import unittest
from wdi_series import load_export, timeline, validate, SCHEMA


def fixture():
    def row(year, value, flag=''):
        return dict(economy_id='ZZZ', year=year, value=value, source_id='2', indicator_id='SP.POP.TOTL', normalized_unit='persons', api_obs_status=flag, availability='reported_null' if value is None else 'present', observation_kind='not_available' if value is None else 'forecast_flagged_by_provider' if flag=='F' else 'midyear_de_facto_estimate')
    series = dict(schema=SCHEMA, indicator_id='SP.POP.TOTL', source_id='2', last_updated_as_reported='2026-01-01', rows=[row(2000,0),row(2001,None),row(2003,12,'F')], requested_without_response={'ZZZ':[2002]})
    provenance = dict(indicator_id='SP.POP.TOTL',source_id='2',last_updated_as_reported='2026-01-01',request=dict(economies=['ZZZ'],first_year=2000,last_year=2003),api_total=3)
    return series, provenance


class SeriesTest(unittest.TestCase):
    def test_timeline(self):
        rows = timeline(validate(*fixture()),'ZZZ')
        self.assertEqual([x['availability'] for x in rows],['present','reported_null','not_returned','present'])
        self.assertEqual(rows[0]['value'],0)
        self.assertEqual(rows[3]['observation_kind'],'forecast_flagged_by_provider')

    def test_invalid_rows(self):
        for field,value in [('value',True),('value',-1),('value',1.5),('year',1999),('economy_id','ABC'),('normalized_unit','thousands'),('availability','reported_null'),('observation_kind','observed')]:
            s,p=fixture();s['rows'][0][field]=value
            with self.subTest(field=field,value=value),self.assertRaises(ValueError):validate(s,p)

    def test_duplicate(self):
        s,p=fixture();s['rows'].append(copy.deepcopy(s['rows'][0]));p['api_total']=4
        with self.assertRaises(ValueError):validate(s,p)

    def test_gap_metadata(self):
        s,p=fixture();s['requested_without_response']['ZZZ']=[]
        with self.assertRaises(ValueError):validate(s,p)

    def test_revision(self):
        s,p=fixture();p['last_updated_as_reported']='2025-01-01'
        with self.assertRaises(ValueError):validate(s,p)

    def test_verified_export(self):
        with tempfile.TemporaryDirectory() as d:
            root=Path(d);s,p=fixture();raw=json.dumps(s).encode();v=hashlib.sha256(raw).hexdigest();p['normalized_sha256']=v
            meta=json.dumps(p).encode();run=hashlib.sha256(meta).hexdigest();path=f'vintages/{v}/annual-series.json';target=root/path
            (target.parent/'runs').mkdir(parents=True);target.write_bytes(raw);(target.parent/'runs'/f'{run}.json').write_bytes(meta)
            (root/'latest.json').write_text(json.dumps(dict(vintage=v,retrieval=run,path=path)))
            self.assertEqual(len(timeline(load_export(root),'ZZZ')),4)
            target.write_bytes(raw+b' ')
            with self.assertRaises(ValueError):load_export(root)


if __name__=='__main__':unittest.main()
