import hashlib
import json
from pathlib import Path
import unittest

class CesiumAssetsTest(unittest.TestCase):
    def test_pinned_distribution(self):
        root=Path(__file__).resolve().parents[1]
        m=json.loads((root/'vendor/cesium-assets.json').read_text())
        self.assertEqual(m['version'],'1.148.1')
        self.assertEqual(len(m['assets']),343)
        self.assertTrue((root/'vendor/cesium/LICENSE.md').is_file())
        for name,pin in m['assets'].items():
            self.assertTrue(name.startswith('vendor/cesium/'))
            p=root/name
            self.assertFalse(p.is_symlink())
            b=p.read_bytes()
            self.assertEqual(len(b),pin['bytes'],name)
            self.assertEqual(hashlib.sha256(b).hexdigest(),pin['sha256'],name)
