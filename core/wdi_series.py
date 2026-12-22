"""Read a private, versioned Dot WDI population export; no network or publication."""
import hashlib
import json
from pathlib import Path
import re

SCHEMA = 'civilization_os_wdi_annual_series_v1'
MAX_BYTES = 64 * 1024 * 1024
CODE = re.compile(r'[A-Z]{3}')
HEX = re.compile(r'[0-9a-f]{64}')


def read_json(path, limit=MAX_BYTES):
    with path.open('rb') as stream:
        raw = stream.read(limit + 1)
    if len(raw) > limit:
        raise ValueError('file exceeds byte limit')
    return raw, json.loads(raw, parse_constant=lambda x: (_ for _ in ()).throw(ValueError(x)))


def load_export(directory):
    root = Path(directory).resolve(strict=True)
    _, latest = read_json(root / 'latest.json', 16384)
    vintage, run = latest['vintage'], latest['retrieval']
    if not all(isinstance(x, str) and HEX.fullmatch(x) for x in (vintage, run)):
        raise ValueError('invalid revision ID')
    expected = f'vintages/{vintage}/annual-series.json'
    if latest['path'] != expected:
        raise ValueError('unexpected series path')
    def checked(relative, digest, limit=MAX_BYTES):
        path = (root / relative).resolve(strict=True)
        if not path.is_relative_to(root):
            raise ValueError('artifact escapes export root')
        raw, value = read_json(path, limit)
        if hashlib.sha256(raw).hexdigest() != digest:
            raise ValueError('artifact checksum mismatch')
        return value
    series = checked(expected, vintage)
    provenance = checked(f'vintages/{vintage}/runs/{run}.json', run, 2 * 1024 * 1024)
    if provenance.get('normalized_sha256') != vintage:
        raise ValueError('provenance does not identify series')
    return validate(series, provenance)


def validate(series, provenance):
    for doc in (series, provenance):
        if doc.get('indicator_id') != 'SP.POP.TOTL' or doc.get('source_id') != '2':
            raise ValueError('unexpected indicator or source')
    if series.get('schema') != SCHEMA or series.get('last_updated_as_reported') != provenance.get('last_updated_as_reported'):
        raise ValueError('unsupported schema or inconsistent vintage')
    request = provenance['request']
    codes, first, last = request['economies'], request['first_year'], request['last_year']
    if not isinstance(codes, list) or not codes or any(not isinstance(c, str) or not CODE.fullmatch(c) for c in codes) or len(set(codes)) != len(codes):
        raise ValueError('invalid economy roster')
    if type(first) is not int or type(last) is not int or not 1900 <= first <= last <= 2100:
        raise ValueError('invalid year range')
    rows = series['rows']
    if not isinstance(rows, list) or provenance.get('api_total') != len(rows):
        raise ValueError('unexpected observation count')
    index = {code: {} for code in codes}
    for row in rows:
        code, year, value = row['economy_id'], row['year'], row['value']
        if code not in index or type(year) is not int or not first <= year <= last or year in index[code]:
            raise ValueError('invalid or duplicate observation key')
        if row.get('source_id') != '2' or row.get('indicator_id') != 'SP.POP.TOTL' or row.get('normalized_unit') != 'persons':
            raise ValueError('invalid observation semantics')
        if value is not None and (type(value) not in (int, float) or not 0 <= value <= 2**53-1 or int(value) != value):
            raise ValueError('invalid population value')
        if row.get('availability') != ('reported_null' if value is None else 'present'):
            raise ValueError('inconsistent availability')
        kind = 'not_available' if value is None else 'forecast_flagged_by_provider' if row.get('api_obs_status') == 'F' else 'midyear_de_facto_estimate'
        if row.get('observation_kind') != kind:
            raise ValueError('inconsistent observation kind')
        index[code][year] = row
    gaps = {code: [year for year in range(first, last+1) if year not in index[code]] for code in codes}
    if gaps != series.get('requested_without_response'):
        raise ValueError('inconsistent omitted-year metadata')
    return index, (first, last), provenance


def timeline(export, code):
    index, (first, last), _ = export
    if code not in index:
        raise KeyError(code)
    return [index[code].get(year, {'year': year, 'value': None, 'availability': 'not_returned'}) for year in range(first, last+1)]


if __name__ == '__main__':
    import argparse
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('directory')
    parser.add_argument('economy')
    args = parser.parse_args()
    print(json.dumps(timeline(load_export(args.directory), args.economy), indent=2, allow_nan=False))
