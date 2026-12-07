"""Normalize the pinned Ember annual electricity CSV, retaining missing observations."""
import argparse
import csv
import hashlib
import io
import json
import math
from pathlib import Path
import re

RAW_SHA = '130295933e12e7918c64a998b71aef07e7c139d470b1c0f520a937a1767b3f81'
SOURCE = 'https://files.ember-energy.org/public-downloads/generation/outputs/release_generation_yearly_global.csv'
METRICS = ['Total generation', 'Demand', 'Net imports', 'Coal', 'Gas', 'Other fossil', 'Nuclear', 'Hydro', 'Wind', 'Solar', 'Bioenergy', 'Other renewables']


EXTRA = ['Capacity (GW)', 'Emissions (MtCO2e)', 'Emissions intensity (gCO2e/kWh)']


def normalize(path):
    with Path(path).open('rb') as f:
        raw = f.read(20 * 1024 * 1024 + 1)
    if len(raw) != 16149413 or hashlib.sha256(raw).hexdigest() != RAW_SHA:
        raise ValueError('unexpected source bytes')
    areas, keys, seen = {}, {}, set()
    count = 0
    for row in csv.DictReader(io.StringIO(raw.decode('utf-8-sig'))):
        count += 1
        name, code, kind, metric = (row[k] for k in ('Area','ISO 3 code','Area type','Electricity source'))
        year = int(row['Year'])
        if kind == 'Country or economy' and re.fullmatch('[A-Z]{3}', code):
            key = 'economy:' + code
        elif kind == 'Region' and not code and name:
            key = 'region:' + name
        else:
            raise ValueError('unexpected geography')
        if not 1985 <= year <= 2025 or (key,year,metric) in seen:
            raise ValueError('invalid or duplicate key')
        seen.add((key,year,metric))
        area = areas.setdefault(key, dict(id=key, name=name, code=code or None, kind=kind))
        if (area['name'],area['kind']) != (name,kind):
            raise ValueError('conflicting geography')
        if metric not in METRICS:
            continue
        if row['Is aggregated source'] != ('True' if metric in METRICS[:2] else 'False'):
            raise ValueError('unexpected source class')
        text = row['Generation (TWh)']
        value = float(text) if text else None
        if value is not None and (not math.isfinite(value) or (metric != 'Net imports' and value < 0)):
            raise ValueError('invalid numerical value')
        values = keys.setdefault((key,year), {})
        values[metric] = value
        if metric == 'Total generation':
            for field in EXTRA:
                v = float(row[field]) if row[field] else None
                if v is not None and (not math.isfinite(v) or v < 0):
                    raise ValueError('invalid total-generation metric')
                values[field] = v
    if count != 104169 or len(areas) != 224 or len(keys) != 6307:
        raise ValueError('unexpected coverage')
    records = []
    numeric = 0
    for (key,year), values in sorted(keys.items()):
        if values.get(METRICS[0]) is None or values.get(METRICS[1]) is None:
            raise ValueError('missing total or demand in pinned source')
        nums = [values.get(m) for m in METRICS + EXTRA]
        numeric += sum(v is not None for v in nums)
        records.append([key,year,*nums])
    if numeric != 90921:
        raise ValueError('unexpected numerical coverage')
    return dict(schema='civilization_os_ember_yearly_v2', first=1985,last=2025,unit='TWh',
        metrics=METRICS + EXTRA, metric_units=["TWh"]*12 + ["GW","MtCO2e","gCO2e/kWh"], source_url=SOURCE, source_sha256=RAW_SHA, retrieved_date='2026-12-07',
        source_http_last_modified='Tue, 01 Dec 2026 19:21:39 GMT',
        attribution='Ember, Yearly Electricity Data', license_url='https://creativecommons.org/licenses/by/4.0/',
        methodology_url='https://ember-energy.org/data/yearly-electricity-data/',
        notes='Selected generation, demand and mix metrics in TWh; published total-generation capacity, emissions and intensity retain their own units. No utilization inferred from capacity snapshots. Publisher demand and signed net imports kept separate from generation; not final end-use consumption or physical bilateral flows. Nine source categories are not added to published totals. Null means missing or unavailable; never zero-filled. Publisher regions overlap. Source may include estimates and revisions, not independent meter readings.',
        source_rows=count, row_count=len(records), observation_count=numeric,
        areas=[areas[k] for k in sorted(areas)], rows=records)


if __name__ == '__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('source')
    p.add_argument('output')
    a=p.parse_args()
    d=normalize(a.source)
    b=(json.dumps(d,ensure_ascii=True,allow_nan=False,separators=(',',':'))+'\n').encode()
    Path(a.output).write_bytes(b)
    print('rows',d['row_count'],'numeric',d['observation_count'],'bytes',len(b),'sha256',hashlib.sha256(b).hexdigest())
