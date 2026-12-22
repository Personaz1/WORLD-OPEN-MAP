import json
from datetime import datetime, timezone
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import Mock
from ingestion import AdmissionDenied, RawStore, Scope, ingest
from test_admission import fixture

NOW = datetime(2026, 12, 6, tzinfo=timezone.utc)
SCOPE = Scope('test-dataset', 'test-endpoint', 'test-workload')


class IngestionTests(unittest.TestCase):
    def setUp(self):
        self.tmp = TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.store = RawStore(self.tmp.name)
        self.fetch = Mock(return_value=b'{"value":0}')
        self.review = fixture()

    def run_ingest(self):
        return ingest(SCOPE, self.review, self.fetch, json.loads, self.store, max_bytes=32, now=NOW)

    def test_roundtrip(self):
        result = self.run_ingest()
        self.fetch.assert_called_once_with(32)
        self.assertEqual(self.store.get(result['sha256']), b'{"value":0}')

    def test_deduplicate(self):
        self.assertEqual(self.run_ingest()['sha256'], self.run_ingest()['sha256'])
        self.assertEqual(len(list(Path(self.tmp.name).glob('*/*'))), 1)

    def test_block_before_transport(self):
        del self.review['cost']
        with self.assertRaises(AdmissionDenied):
            self.run_ingest()
        self.fetch.assert_not_called()

    def test_scope_mismatch(self):
        self.review['endpoint_id'] = 'another'
        with self.assertRaises(AdmissionDenied):
            self.run_ingest()
        self.fetch.assert_not_called()

    def test_oversized(self):
        self.fetch.return_value = b'x'*33
        with self.assertRaises(ValueError):
            self.run_ingest()
        self.assertEqual(list(Path(self.tmp.name).glob('*/*')), [])

    def test_invalid_data(self):
        self.fetch.return_value = b'not-json'
        with self.assertRaises(ValueError):
            self.run_ingest()
        self.assertEqual(list(Path(self.tmp.name).glob('*/*')), [])

    def test_publication_separate(self):
        del self.review['redistribution']
        self.assertFalse(self.run_ingest()['publication_review_passed'])

    def test_integrity(self):
        digest = self.run_ingest()['sha256']
        (Path(self.tmp.name)/digest[:2]/digest).write_bytes(b'changed')
        with self.assertRaises(IOError):
            self.store.get(digest)
        with self.assertRaises(IOError):
            self.run_ingest()

    def test_path_traversal(self):
        with self.assertRaises(ValueError):
            self.store.get('../secret')


if __name__ == '__main__':
    unittest.main()
