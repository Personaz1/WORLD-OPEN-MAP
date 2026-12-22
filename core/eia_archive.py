"""Offline candidate adapter for a saved EIA-930 US48 hourly API response."""
import argparse
import hashlib
import json
from datetime import datetime, timedelta, timezone
from pathlib import Path
import math
import re

LIMIT = 8 * 1024 * 1024
TYPES = {'NG': 'generationMWh', 'D': 'demandMWh', 'TI': 'netImportMWh'}
SOURCE = 'https://api.eia.gov/v2/electricity/rto/region-data/data/'


def parse_hour(s):
    if not isinstance(s, str) or not re.fullmatch(r'\d{4}-\d{2}-\d{2}T\d{2}', s):
        raise ValueError('invalid hourly period')
    return datetime.strptime(s, '%Y-%m-%dT%H').replace(tzinfo=timezone.utc)


def day(s):
    if not isinstance(s, str) or not re.fullmatch(r'\d{4}-\d{2}-\d{2}', s):
        raise ValueError('invalid day')
    return datetime.strptime(s, '%Y-%m-%d').replace(tzinfo=timezone.utc)


def value(v):
    if v is None:
        return None
    if isinstance(v, bool) or not isinstance(v, (str, int, float)):
        raise ValueError('invalid energy value')
    if isinstance(v, str) and not re.fullmatch(r'-?\d+(?:\.\d+)?', v):
        raise ValueError('invalid energy value')
    n = float(v)
    if not math.isfinite(n):
        raise ValueError('nonfinite energy value')
    return n


def unique(items):
    result = {}
    for k, v in items:
        if k in result:
            raise ValueError('duplicate JSON key')
        result[k] = v
    return result


def convert(raw, start, end, convention):
    """Return daily aggregates, never hourly values or credentials.

    The operator must independently verify UTC and hour-label convention.
    The API response shape is a candidate until checked against a real capture.
    """
    a, b = day(start), day(end)
    days = (b-a).days
    if not 1 <= days <= 31 or a.year < 2024 or b > day('2026-01-01'):
        raise ValueError('expected 1–31 historical UTC days in 2024–2025')
    if convention not in ('hour_start_utc', 'hour_end_utc'):
        raise ValueError('explicit UTC hour convention required')
    if len(raw) > LIMIT:
        raise ValueError('capture too large')
    doc = json.loads(raw, object_pairs_hook=unique)
    response = doc['response']
    rows = response['data']
    total = response['total']
    if isinstance(total, bool) or not re.fullmatch(r'\d+', str(total)) or not isinstance(rows, list) or int(total) != len(rows) or len(rows) > days*24*3:
        raise ValueError('incomplete page or invalid row count')
    if response.get('frequency') != 'hourly':
        raise ValueError('expected hourly frequency')
    slots = {}
    for row in rows:
        if row.get('respondent') != 'US48' or row.get('type') not in TYPES or row.get('value-units') != 'megawatthours':
            raise ValueError('unexpected region, metric or unit')
        t = parse_hour(row['period'])
        if convention == 'hour_end_utc':
            t -= timedelta(hours=1)
        if not a <= t < b:
            raise ValueError('out-of-window observation')
        slot = slots.setdefault(t, {})
        key = TYPES[row['type']]
        if key in slot:
            raise ValueError('duplicate hour and metric')
        n = value(row['value'])
        slot[key] = -n if n is not None and key == 'netImportMWh' else n
    output = []
    for i in range(days):
        d = a + timedelta(days=i)
        complete = []
        for h in range(24):
            s = slots.get(d + timedelta(hours=h), {})
            if all(s.get(k) is not None for k in TYPES.values()):
                complete.append(s)
        totals = {k: math.fsum(s[k] for s in complete) for k in TYPES.values()} if len(complete) == 24 else None
        if totals is not None:
            totals['residualMWh'] = totals['generationMWh'] + totals['netImportMWh'] - totals['demandMWh']
            if not all(math.isfinite(n) for n in totals.values()):
                raise ValueError('aggregate overflow')
        output.append({'day': d.date().isoformat(), 'completeHours': len(complete), 'expectedHours': 24, 'totals': totals})
    return {'schema': 'eia-us48-private-daily-candidate-v1', 'region': 'US48', 'unit': 'MWh', 'source': SOURCE, 'attribution': 'U.S. Energy Information Administration, Form EIA-930', 'source_sha256': hashlib.sha256(raw).hexdigest(), 'source_bytes': len(raw), 'start': start, 'end_exclusive': end, 'operator_asserted_period_convention': convention, 'source_verified': False, 'not_public_install': True, 'days': output}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('capture', type=Path)
    parser.add_argument('output', type=Path)
    parser.add_argument('--start', required=True)
    parser.add_argument('--end', required=True, help='exclusive UTC day')
    parser.add_argument('--convention', required=True, choices=['hour_start_utc', 'hour_end_utc'])
    args = parser.parse_args()
    with args.capture.open('rb') as f:
        raw = f.read(LIMIT+1)
    result = convert(raw, args.start, args.end, args.convention)
    with args.output.open('x', encoding='utf-8') as f:
        json.dump(result, f, indent=2, allow_nan=False)
        f.write('\n')


if __name__ == '__main__':
    main()
