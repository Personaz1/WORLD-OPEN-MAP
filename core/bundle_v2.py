"""Private v1 -> v2 snapshot migration; no upstream or publication permissions."""
import argparse
import gzip
import hashlib
import io
import json
from pathlib import Path
import re
import shutil

V1 = 'civilization-os-research-static-v1'
V2 = 'civilization-os-research-static-v2'
LAYERS = {'boundaries': 'geojson', 'energy': 'json', 'airports': 'geojson',
          'earthquakes': 'geojson', 'history': 'geojson'}
MAX_BYTES = 32 * 1024 * 1024
HEX = re.compile(r'[0-9a-f]{64}')


def digest(data):
    return hashlib.sha256(data).hexdigest()


def canonical(value):
    return json.dumps(value, sort_keys=True, separators=(',', ':'),
                      ensure_ascii=False, allow_nan=False).encode('utf-8')


def parse(data):
    def pairs(items):
        result = {}
        for key, value in items:
            if key in result:
                raise ValueError('duplicate JSON key')
            result[key] = value
        return result
    def reject(value):
        raise ValueError('nonfinite JSON value: ' + value)
    return json.loads(data, object_pairs_hook=pairs, parse_constant=reject)


def read(root, relative, limit=MAX_BYTES):
    path = (root / relative).resolve(strict=True)
    if not path.is_relative_to(root) or not path.is_file():
        raise ValueError('invalid artifact path')
    with path.open('rb') as stream:
        data = stream.read(limit + 1)
    if len(data) > limit:
        raise ValueError('artifact exceeds byte limit')
    return data


def descriptor(layers, crosswalk_sha256):
    return {'format': V2, 'layers': {
        name: {'media_type': 'application/geo+json' if ext == 'geojson' else 'application/json',
               'plain_sha256': layers[name]['sha256'],
               'gzip_sha256': layers[name]['gzip_sha256']}
        for name, ext in LAYERS.items()}, 'crosswalk_sha256': crosswalk_sha256}


def inspect(directory):
    root = Path(directory).resolve(strict=True)
    manifest = parse(read(root, 'manifest.json', 1024 * 1024))
    if manifest.get('not_public_install') is not True or manifest.get('format') not in (V1, V2):
        raise ValueError('expected private research bundle')
    snapshot, version = manifest['snapshot'], manifest['format']
    length = 22 if version == V1 else 64
    if not isinstance(snapshot, str) or not re.fullmatch(r'[0-9a-f]{%d}' % length, snapshot):
        raise ValueError('invalid snapshot identity')
    layers = manifest['layers']
    if set(layers) != set(LAYERS):
        raise ValueError('unexpected layer set')
    prefix = f'snapshots/{snapshot}/'
    artifacts = {}
    def checked(entry, field, expected, hash_field, size_field=None):
        if entry.get(field) != prefix + expected:
            raise ValueError('unexpected artifact path')
        sha = entry.get(hash_field)
        if not isinstance(sha, str) or not HEX.fullmatch(sha):
            raise ValueError('invalid artifact digest')
        body = read(root, prefix + expected)
        if digest(body) != sha:
            raise ValueError('artifact digest mismatch: ' + expected)
        if size_field and (type(entry.get(size_field)) is not int or entry[size_field] != len(body)):
            raise ValueError('artifact size mismatch: ' + expected)
        artifacts[expected] = body
        return body
    for name, ext in LAYERS.items():
        item = layers[name]
        filename = f'{name}.{ext}'
        plain = checked(item, 'path', filename, 'sha256', 'bytes')
        compressed = checked(item, 'gzip_path', filename + '.gz', 'gzip_sha256', 'gzip_bytes')
        with gzip.GzipFile(fileobj=io.BytesIO(compressed)) as stream:
            expanded = stream.read(MAX_BYTES + 1)
        if expanded != plain:
            raise ValueError('gzip/plain mismatch: ' + filename)
        doc = parse(plain)
        if ext == 'geojson' and doc.get('type') != 'FeatureCollection':
            raise ValueError('invalid feature collection')
        rows = doc.get('features' if ext == 'geojson' else 'records')
        if not isinstance(rows, list) or type(item.get('records')) is not int or len(rows) != item['records']:
            raise ValueError('invalid record count')
    crosswalk = manifest['crosswalk']
    if not isinstance(parse(checked(crosswalk, 'path', 'crosswalk.json', 'sha256')), dict):
        raise ValueError('invalid crosswalk')
    desc = descriptor(layers, crosswalk['sha256'])
    v2id = digest(canonical(desc))
    if version == V1:
        # Dot v1 hashes the canonical layer digest map followed by a newline.
        expected = digest(canonical({k: v['sha256'] for k, v in layers.items()}) + b'\n')[:22]
    else:
        expected = v2id
        if manifest.get('content_descriptor') != desc:
            raise ValueError('content descriptor mismatch')
    if expected != snapshot:
        raise ValueError('snapshot identity mismatch')
    return manifest, artifacts, desc, v2id


def migrate(source, destination):
    manifest, artifacts, desc, identity = inspect(source)
    if manifest['format'] != V1:
        raise ValueError('migration requires v1 input')
    destination = Path(destination).resolve()
    root = Path(source).resolve()
    if destination == root or destination.is_relative_to(root):
        raise ValueError('destination must be outside source bundle')
    # Exclusive directory creation; never replace an existing bundle.
    destination.mkdir(parents=False, exist_ok=False, mode=0o700)
    try:
        prefix = f'snapshots/{identity}/'
        target = destination / prefix
        target.mkdir(parents=True)
        for filename, body in artifacts.items():
            with (target / filename).open('xb') as stream:
                stream.write(body)
        manifest['format'] = V2
        manifest['snapshot'] = identity
        manifest['content_descriptor'] = desc
        for name, ext in LAYERS.items():
            manifest['layers'][name]['path'] = prefix + f'{name}.{ext}'
            manifest['layers'][name]['gzip_path'] = prefix + f'{name}.{ext}.gz'
        manifest['crosswalk']['path'] = prefix + 'crosswalk.json'
        # Manifest is the last file published in this new private directory.
        staging = destination / '.manifest.tmp'
        staging.write_bytes(canonical(manifest) + b'\n')
        staging.rename(destination / 'manifest.json')
        inspect(destination)
    except BaseException:
        shutil.rmtree(destination)
        raise
    return identity


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest='command', required=True)
    verify = sub.add_parser('verify'); verify.add_argument('bundle')
    convert = sub.add_parser('migrate'); convert.add_argument('source'); convert.add_argument('destination')
    args = parser.parse_args()
    if args.command == 'verify':
        manifest, _, _, identity = inspect(args.bundle)
        print(json.dumps({'format': manifest['format'], 'snapshot': manifest['snapshot'],
                          'content_v2_id': identity, 'public_release_authorized': False}))
    else:
        print(migrate(args.source, args.destination))
