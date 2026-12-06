#!/usr/bin/env python3
"""Convert legacy research claims to candidate records; never approve a source."""
import argparse
import hashlib
import json
from pathlib import Path


def canonical(row):
    return json.dumps(row, sort_keys=True, ensure_ascii=False, separators=(',', ':'), allow_nan=False).encode('utf-8')


def convert(rows):
    if not isinstance(rows, list):
        raise ValueError('expected a list of legacy records')
    seen = set()
    result = []
    for row in rows:
        if not isinstance(row, dict):
            raise ValueError('expected a legacy record object')
        sid = row['source_id']
        if not isinstance(sid, str) or not sid or sid in seen:
            raise ValueError(f'invalid or duplicate source ID: {sid}')
        seen.add(sid)
        cost = row.get('cost')
        auth = row.get('auth_required')
        verified = row.get('verified')
        result.append({
            'schema_version': '1.0.0', 'source_id': 'legacy:' + sid,
            'name': row['source_name'], 'publisher': row['publisher'],
            'category': row['domain'], 'official_url': row['url'],
            'documentation_url': None, 'description': row.get('indicator_definition'),
            'geographic_coverage': row.get('spatial_coverage'),
            'temporal_coverage': str(row['temporal_start']) if row.get('temporal_start') is not None else None,
            'update_frequency': row.get('temporal_frequency'), 'formats': [], 'endpoints': [],
            'access': {'cost_claim': cost if cost in ('free', 'freemium', 'paid') else 'unknown',
                       'auth_claim': 'required' if auth is True else 'none' if auth is False else 'unknown',
                       'quota_claim': None, 'terms_url': None},
            'license': {'claim': row.get('license'), 'evidence_url': None,
                        'redistribution_claim': 'unknown', 'attribution': None},
            'verification': {'legacy_verified': verified if isinstance(verified, bool) else None,
                             'last_checked_at': None, 'access_status': 'unchecked',
                             'evidence_url': None, 'reliability': 'unknown'},
            'connector_version': None, 'admission': 'candidate',
            'origin': {'kind': 'legacy', 'reference': 'data/sources.json#' + sid,
                       'record_sha256': hashlib.sha256(canonical(row)).hexdigest()},
        })
    return sorted(result, key=lambda row: row['source_id'])


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('input', type=Path)
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    if args.input.resolve() == args.output.resolve():
        parser.error('input and output must be distinct')
    try:
        records = convert(json.loads(args.input.read_text(encoding='utf-8')))
        with args.output.open('x', encoding='utf-8') as out:
            json.dump(records, out, ensure_ascii=False, indent=2, allow_nan=False)
            out.write('\n')
    except (OSError, ValueError, KeyError, TypeError) as exc:
        parser.exit(1, f'import failed: {exc}\n')
    print(f'{len(records)} candidate records written; none approved')


if __name__ == '__main__':
    main()
