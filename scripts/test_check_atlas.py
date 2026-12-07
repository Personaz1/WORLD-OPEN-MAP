from pathlib import Path
from types import SimpleNamespace
from unittest import TestCase
from tempfile import TemporaryDirectory
from contextlib import redirect_stdout, redirect_stderr
from io import StringIO
from check_atlas import REQUIRED, plan, execute


class CheckAtlasTest(TestCase):
    def setUp(self):
        tmp = TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        for name in REQUIRED:
            path = self.root / name
            path.parent.mkdir(parents=True, exist_ok=True)
            path.touch()

    def test_missing_suite_rejected(self):
        (self.root / 'atlas/test_grid_balance.mjs').unlink()
        with self.assertRaisesRegex(ValueError, 'test_grid_balance'):
            plan(self.root, 'python', 'node')

    def test_commands_include_new_module_tests_and_legacy(self):
        (self.root / 'atlas/test_new.mjs').touch()
        commands = dict(plan(self.root, 'python', 'node'))
        self.assertIn('atlas/test_new.mjs', commands['Node module tests'])
        self.assertEqual(commands['Legacy atlas tests'], ['node', 'atlas/test_logic.cjs'])
        self.assertEqual(commands['asset preflight'], ['python', 'scripts/serve_atlas.py', '--check'])
        self.assertIn('core', commands['Python core'])
        self.assertIn('scripts', commands['Python scripts'])
        self.assertIn('syntax: app.js', commands)

    def test_all_stages_attempted_and_failure_propagates(self):
        seen = []
        def fake(command, **kwargs):
            seen.append((command, kwargs))
            return SimpleNamespace(returncode=1 if command[0] == 'bad' else 0)
        with redirect_stdout(StringIO()), redirect_stderr(StringIO()):
            result = execute(self.root, [('bad', ['bad']), ('good', ['good'])], fake)
        self.assertEqual(result, 1)
        self.assertEqual(len(seen), 2)
        self.assertEqual(seen[0][1]['cwd'], self.root)
        self.assertFalse(seen[0][1]['check'])

    def test_execution_error_and_success(self):
        def missing(*args, **kwargs):
            raise FileNotFoundError('missing executable')
        with redirect_stdout(StringIO()), redirect_stderr(StringIO()):
            self.assertEqual(execute(self.root, [('missing', ['missing'])], missing), 1)
            self.assertEqual(execute(self.root, [('ok', ['ok'])], lambda *a, **k: SimpleNamespace(returncode=0)), 0)
