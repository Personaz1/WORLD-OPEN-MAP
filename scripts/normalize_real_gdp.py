"""Normalize a pinned, saved WDI API page with the independently verified publisher roster.

No network request is performed. New vintages require review and a new archive pin.
"""
import argparse
import hashlib
import json
import math
from pathlib import Path

RAW_SHA = 'a6406661e5352298b183335bee9fa8cb71405d78e3aac748845ad1879265e9c2'
ROSTER_BLOB = '979c4ee832e2c0503f8e6d2769e1f6700e44c511'
SOURCE_URL = 'https://api.worldbank.org/v2/country/all/indicator/NY.GDP.MKTP.KD?format=json&source=2&date=1960:2025&per_page=20000&page=1'


def read_pinned(path, size, expected, git_blob=False):
    with Path(path).open('rb') as stream:
        raw = stream.read(size + 1)
    if len(raw) > size:
        raise ValueError('input too large')
    digest = hashlib.sha1(b'blob ' + str(len(raw)).encode() + b'\0' + raw).hexdigest() if git_blob else hashlib.sha256(raw).hexdigest()
    if digest != expected:
        raise ValueError('input digest mismatch')
    return json.loads(raw, parse_constant=lambda v: (_ for _ in ()).throw(ValueError(v)))


def normalize(raw_path, roster_path):
    meta, rows = read_pinned(raw_path, 8*1024*1024, RAW_SHA)
    roster = read_pinned(roster_path, 8*1024*1024, ROSTER_BLOB, True)['publisher_roster']['entries']
    if (meta['page'], meta['pages'], meta['total'], meta['sourceid'], meta['lastupdated']) != (1,1,17556,'2','2026-11-11') or len(rows) != 17556 or len(roster) != 266:
        raise ValueError('unexpected source envelope')
    aliases = {e['publisher_code_2']: c for c,e in roster.items()}
    if len(aliases) != len(roster):
        raise ValueError('ambiguous alias')
    output = {}
    seen = set()
    for row in rows:
        code = row['countryiso3code'] or aliases.get(row['country']['id'])
        year = int(row['date'])
        value, flag = row['value'], row['obs_status']
        if code not in roster or roster[code]['publisher_code_2'] != row['country']['id'] or row['indicator']['id'] != 'NY.GDP.MKTP.KD' or row['indicator']['value'] != 'GDP (constant 2015 US$)' or row['unit'] != '' or not 1960 <= year <= 2025 or (code,year) in seen:
            raise ValueError('invalid observation identity')
        if value is not None and (type(value) not in (int,float) or not math.isfinite(value) or value < 0):
            raise ValueError('invalid value')
        if flag != '':
            raise ValueError('unexpected observation flag in pinned vintage')
        seen.add((code,year))
        entry = output.setdefault(code, dict(code=code, code2=row['country']['id'], name=row['country']['value'], kind=roster[code]['kind'], values=[None]*66, obs_status=[None]*66))
        if entry['name'] != row['country']['value']:
            raise ValueError('inconsistent publisher label')
        entry['values'][year-1960] = value
        entry['obs_status'][year-1960] = flag
    if set(output) != set(roster) or any(None in e['obs_status'] for e in output.values()):
        raise ValueError('missing observation key')
    count=sum(v is not None for e in output.values() for v in e['values'])
    if count != 14561:
        raise ValueError('unexpected numerical coverage')
    return dict(schema='civilization_os_real_gdp_reference_v1', indicator_id='NY.GDP.MKTP.KD',
                unit='constant_2015_USD', first=1960, last=2025, source_id='2',
                source_url=SOURCE_URL, source_sha256=RAW_SHA, classification_git_blob=ROSTER_BLOB,
                classification_url='https://github.com/Personaz1/WORLD-OPEN-MAP/blob/8f27cd54c1abfc88f759e76dd22d65c414aea7ec/research/dot/verification/global-demography-results.json',
                retrieved_date='2026-12-07', last_updated_as_reported=meta['lastupdated'],
                attribution='The World Bank: World Development Indicators, GDP (constant 2015 US$), NY.GDP.MKTP.KD; country official statistics, national statistical organizations and central banks; OECD National Accounts; World Bank staff estimates.',
                indicator_url='https://data.worldbank.org/indicator/NY.GDP.MKTP.KD',
                license_url='https://creativecommons.org/licenses/by/4.0/',
                binding_terms_url='https://www.worldbank.org/ext/en/legal/terms-conditions/datasets',
                notes='Annual constant-price GDP in 2015 US dollars; not PPP, nominal GDP, welfare or a causal estimate. Explicit provider nulls and original obs_status strings preserved. Blank flag does not certify accuracy. All 266 publisher entries, including overlapping aggregates. Five blank countryiso3code aliases resolved by unique source-2 code2 roster; no geographic equivalence asserted.',
                row_count=len(seen), observation_count=count, series=[output[c] for c in sorted(output)])


if __name__ == '__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('raw_page')
    parser.add_argument('roster')
    parser.add_argument('output')
    args=parser.parse_args()
    doc=normalize(args.raw_page,args.roster)
    body=(json.dumps(doc,ensure_ascii=True,allow_nan=False,separators=(',',':'))+'\n').encode()
    Path(args.output).write_bytes(body)
    print('bytes',len(body),'sha256',hashlib.sha256(body).hexdigest(),'numeric',doc['observation_count'],'rows',doc['row_count'])
