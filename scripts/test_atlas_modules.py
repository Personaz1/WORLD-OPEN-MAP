"""The local server must expose every module imported by the atlas."""
from pathlib import Path
import re
import unittest

from serve_atlas import ASSETS

ROOT = Path(__file__).resolve().parents[1]
IMPORT = re.compile(r'''(?:from\s*|import\s*(?:\(\s*)?)["'](\.[^"']+)["']''')


class AtlasModulesTest(unittest.TestCase):
    def test_imports_are_served(self):
        seen = set()
        todo = [ROOT / "atlas/atlas.js"]
        while todo:
            path = todo.pop().resolve()
            if path in seen:
                continue
            seen.add(path)
            self.assertTrue(path.is_file(), str(path))
            self.assertIn(path.relative_to(ROOT).as_posix(), ASSETS)
            todo.extend(path.parent / name for name in IMPORT.findall(path.read_text()))
