import sqlite3
import unittest
from pathlib import Path


class CanonicalTests(unittest.TestCase):
    def setUp(self):
        self.db = sqlite3.connect(':memory:')
        self.db.executescript((Path(__file__).parent / 'canonical.sql').read_text())
        self.db.execute("INSERT INTO entity VALUES ('e1','state')")
        self.db.execute("INSERT INTO dataset VALUES ('d1','s1','Synthetic dataset')")
        self.db.execute("INSERT INTO dataset VALUES ('d2','s1','Other synthetic dataset')")
        self.db.execute("INSERT INTO indicator VALUES ('d1','i1','Synthetic indicator','count','v1')")
        self.db.execute("INSERT INTO snapshot VALUES ('s1','d1','2026-01-01T00:00:00Z','https://example.invalid/data',?)", ('a'*64,))
        self.db.execute("INSERT INTO snapshot VALUES ('s2','d2','2026-01-01T00:00:00Z','https://example.invalid/data',?)", ('b'*64,))

    def tearDown(self):
        self.db.close()

    def insert(self, **changes):
        row = dict(entity_id='e1', dataset_id='d1', indicator_id='i1', definition_version='v1', period_start='2025-01-01', period_end='2026-01-01', revision='r1', snapshot_id='s1', published_at=None, value=0, missing_reason=None, method='observed')
        row.update(changes)
        self.db.execute('INSERT INTO observation VALUES ('+','.join('?' for _ in row)+')', tuple(row.values()))

    def test_zero(self):
        self.insert()
        self.assertEqual(self.db.execute('SELECT value FROM observation').fetchone()[0], 0)

    def test_missing(self):
        self.insert(value=None, missing_reason='not_reported')
        self.assertIsNone(self.db.execute('SELECT value FROM observation').fetchone()[0])

    def test_missing_without_reason(self):
        with self.assertRaises(sqlite3.IntegrityError):
            self.insert(value=None)

    def test_conflicting_reason(self):
        with self.assertRaises(sqlite3.IntegrityError):
            self.insert(missing_reason='not_reported')

    def test_cross_dataset_snapshot(self):
        with self.assertRaises(sqlite3.IntegrityError):
            self.insert(snapshot_id='s2')

    def test_invalid_period(self):
        with self.assertRaises(sqlite3.IntegrityError):
            self.insert(period_end='2024-01-01')

    def test_revision(self):
        self.insert()
        self.insert(revision='r2', value=1)
        self.assertEqual(self.db.execute('SELECT count(*) FROM observation').fetchone()[0], 2)

    def test_duplicate(self):
        self.insert()
        with self.assertRaises(sqlite3.IntegrityError):
            self.insert()

    def test_unknown_entity(self):
        with self.assertRaises(sqlite3.IntegrityError):
            self.insert(entity_id='unknown')


if __name__ == '__main__':
    unittest.main()
