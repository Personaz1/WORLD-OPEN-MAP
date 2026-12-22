import hashlib
import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from pilot_bundle import FORMAT, LAYERS, verify_bundle


class BundleTests(unittest.TestCase):
    def setUp(self):
        self.tmp = TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name)
        self.snapshot = 'a' * 22
        self.base = self.root / 'snapshots' / self.snapshot
        self.base.mkdir(parents=True)
        self.manifest = {'format': FORMAT, 'snapshot': self.snapshot,
                         'not_public_install': True, 'layers': {}}
        for name, ext in LAYERS.items():
            data = {'type': 'FeatureCollection', 'features': []} if ext == 'geojson' else {'records': []}
            self.manifest['layers'][name] = self.artifact(name + '.' + ext, data, 0)
        self.manifest['crosswalk'] = self.artifact('crosswalk.json', {}, 0)
        self.save()

    def artifact(self, name, data, count):
        body = json.dumps(data).encode()
        path = self.base / name
        path.write_bytes(body)
        return {'path': str(path.relative_to(self.root)), 'sha256': hashlib.sha256(body).hexdigest(),
                'bytes': len(body), 'records': count}

    def save(self):
        (self.root / 'manifest.json').write_text(json.dumps(self.manifest))

    def test_valid(self):
        self.assertEqual(len(verify_bundle(self.root)['counts']), 5)
        self.assertFalse(verify_bundle(self.root)['public_release_authorized'])

    def test_corruption(self):
        (self.base / 'energy.json').write_text('{}')
        with self.assertRaises(ValueError):
            verify_bundle(self.root)

    def test_count(self):
        self.manifest['layers']['energy']['records'] = 1
        self.save()
        with self.assertRaises(ValueError):
            verify_bundle(self.root)

    def test_path_escape(self):
        self.manifest['layers']['energy']['path'] = '../secret.json'
        self.save()
        with self.assertRaises(ValueError):
            verify_bundle(self.root)

    def test_public_manifest_rejected(self):
        self.manifest['not_public_install'] = False
        self.save()
        with self.assertRaises(ValueError):
            verify_bundle(self.root)

    def test_wrong_shape(self):
        self.manifest['layers']['boundaries'] = self.artifact('boundaries.geojson', {'features': []}, 0)
        self.save()
        with self.assertRaises(ValueError):
            verify_bundle(self.root)

    def test_crosswalk_checksum(self):
        (self.base / 'crosswalk.json').write_text('{"changed":true}')
        with self.assertRaises(ValueError):
            verify_bundle(self.root)

    def test_missing_layer(self):
        del self.manifest['layers']['history']
        self.save()
        with self.assertRaises(ValueError):
            verify_bundle(self.root)


if __name__ == '__main__':
    unittest.main()
