import json
import tempfile
import unittest
from pathlib import Path
from adapter_registry import discover

class RegistryTests(unittest.TestCase):
    def fixture(self, root, sid="sample", **kw):
        p=Path(root)/sid
        p.mkdir()
        m=dict(version=1,source_id=sid,url="https://example.org/data",
               publisher="Synthetic fixture",terms_url="https://example.org/terms",
               entrypoint="adapter.py:parse")
        m.update(kw)
        (p/"manifest.json").write_text(json.dumps(m))
        (p/"adapter.py").write_text("raise RuntimeError('discovery must not execute code')")
        return p

    def test_discovery_without_execution(self):
        with tempfile.TemporaryDirectory() as root:
            self.fixture(root)
            self.fixture(root,"second")
            self.assertEqual(list(discover(root)),["sample","second"])

    def test_reject_invalid_manifest(self):
        for kw in (dict(version=True),dict(url="http://example.org"),dict(entrypoint="../evil.py:parse")):
            with tempfile.TemporaryDirectory() as root:
                self.fixture(root,**kw)
                with self.assertRaises(ValueError):
                    discover(root)
