"""Validate Dot's local research bundle; never authorize public publication."""
import hashlib
import json
from pathlib import Path
import re

FORMAT = 'civilization-os-research-static-v1'
LAYERS = {'boundaries': 'geojson', 'energy': 'json', 'airports': 'geojson',
          'earthquakes': 'geojson', 'history': 'geojson'}
MAX_FILE = 32 * 1024 * 1024


def _json(data):
    def reject(value):
        raise ValueError(f'nonfinite JSON constant: {value}')
    return json.loads(data, parse_constant=reject)


def _read(root, name, limit):
    path = root / name
    if not path.resolve().is_relative_to(root):
        raise ValueError('artifact escapes bundle root')
    with path.open('rb') as stream:
        data = stream.read(limit + 1)
    if len(data) > limit:
        raise ValueError('artifact too large')
    return data


def _checked(root, name, entry, limit):
    if entry.get('path') != name:
        raise ValueError('unexpected artifact path')
    data = _read(root, name, limit)
    if hashlib.sha256(data).hexdigest() != entry.get('sha256'):
        raise ValueError(f'checksum mismatch: {name}')
    return data


def verify_bundle(directory):
    root = Path(directory).resolve(strict=True)
    manifest = _json(_read(root, 'manifest.json', 1024 * 1024))
    if manifest.get('format') != FORMAT or manifest.get('not_public_install') is not True:
        raise ValueError('expected research-only v1 manifest')
    snapshot = manifest.get('snapshot', '')
    if not isinstance(snapshot, str) or not re.fullmatch(r'[a-f0-9]{22}', snapshot):
        raise ValueError('invalid snapshot identifier')
    layers = manifest.get('layers', {})
    if set(layers) != set(LAYERS):
        raise ValueError('unexpected layer set')
    counts = {}
    for key, extension in LAYERS.items():
        item = layers[key]
        body = _checked(root, f'snapshots/{snapshot}/{key}.{extension}', item, MAX_FILE)
        if type(item.get('bytes')) is not int or item['bytes'] != len(body):
            raise ValueError(f'byte count mismatch: {key}')
        parsed = _json(body)
        if extension == 'geojson' and parsed.get('type') != 'FeatureCollection':
            raise ValueError(f'invalid feature collection: {key}')
        records = parsed.get('features' if extension == 'geojson' else 'records')
        if not isinstance(records, list) or type(item.get('records')) is not int or len(records) != item['records']:
            raise ValueError(f'record count mismatch: {key}')
        counts[key] = len(records)
    crosswalk = _json(_checked(root, f'snapshots/{snapshot}/crosswalk.json', manifest['crosswalk'], MAX_FILE))
    if not isinstance(crosswalk, dict):
        raise ValueError('invalid crosswalk')
    return {'snapshot': snapshot, 'counts': counts, 'public_release_authorized': False}


if __name__ == '__main__':
    import argparse
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('directory')
    args = parser.parse_args()
    print(json.dumps(verify_bundle(args.directory), indent=2))
