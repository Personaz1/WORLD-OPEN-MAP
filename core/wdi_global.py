"""Read Dot Issue #4 global export; retain publisher categories and v1 row semantics."""
import hashlib
import json
from pathlib import Path
from wdi_series import HEX, read_json, validate, timeline

GROUPS = {'publisher_economy': 'annual-series.json', 'publisher_aggregate': 'aggregates.json',
          'unclassified': 'unclassified.json'}
FILES = set(GROUPS.values()) | {'publisher-roster.json', 'coverage.json'}


def load_global(directory):
    root = Path(directory).resolve(strict=True)
    _, pointer = read_json(root / 'latest.json', 16384)
    vintage, run = pointer['vintage'], pointer['run']
    if not all(isinstance(x, str) and HEX.fullmatch(x) for x in (vintage, run)):
        raise ValueError('invalid global revision ID')
    base = f'vintages/{vintage}/'
    if pointer['annual_series'] != base + GROUPS['publisher_economy']:
        raise ValueError('unexpected global series path')

    def checked(relative, expected_hash, size=None):
        path = (root / relative).resolve(strict=True)
        if not path.is_relative_to(root):
            raise ValueError('artifact escapes export root')
        raw, value = read_json(path)
        if hashlib.sha256(raw).hexdigest() != expected_hash or (size is not None and len(raw) != size):
            raise ValueError('artifact integrity failure')
        return value

    p = checked(base + f'runs/{run}/provenance.json', run)
    if p.get('schema') != 'civilization_os_wdi_annual_provenance_v1' or set(p['files']) != FILES:
        raise ValueError('unsupported global manifest')
    descriptor = {name: meta['sha256'] for name, meta in p['files'].items()}
    canonical = (json.dumps(descriptor, ensure_ascii=False, allow_nan=False, indent=2, sort_keys=True) + '\n').encode()
    if hashlib.sha256(canonical).hexdigest() != vintage or p['normalized_sha256'] != descriptor['annual-series.json']:
        raise ValueError('inconsistent bundle identity')
    docs = {name: checked(base + name, descriptor[name], p['files'][name]['bytes']) for name in FILES}
    roster = docs['publisher-roster.json']
    if roster.get('scope_source_id') != '2':
        raise ValueError('wrong roster scope')
    entries = roster['entries']
    if any(entry.get('kind') not in GROUPS or entry.get('publisher_code') != code for code, entry in entries.items()):
        raise ValueError('invalid roster classification')
    outputs = {}
    total = 0
    for group, filename in GROUPS.items():
        codes = sorted(code for code, entry in entries.items() if entry['kind'] == group)
        series = docs[filename]
        if not codes:
            if series.get('rows') != [] or series.get('requested_without_response') != {}:
                raise ValueError('unexpected observations in empty group')
            continue
        counts = p['coverage_group_totals'][group]
        adapted = {**p, 'request': {**p['request'], 'economies': codes}, 'api_total': counts['observations']}
        parsed = validate(series, adapted)
        total += counts['observations']
        outputs[group] = parsed
    if total != p['worldbank_total_observations']:
        raise ValueError('inconsistent global observation count')
    return outputs, entries, p


if __name__ == '__main__':
    import argparse
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('directory')
    parser.add_argument('economy')
    parser.add_argument('--group', choices=GROUPS, default='publisher_economy')
    args = parser.parse_args()
    groups, roster, _ = load_global(args.directory)
    print(json.dumps(timeline(groups[args.group], args.economy), indent=2, allow_nan=False))
