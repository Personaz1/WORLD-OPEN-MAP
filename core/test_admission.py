import unittest
from datetime import datetime, timezone
from admission import evaluate

NOW = datetime(2026, 12, 6, tzinfo=timezone.utc)


def fixture():
    row = dict(dataset_id='test-dataset', endpoint_id='test-endpoint', workload_id='test-workload', reviewer='test-reviewer')
    for key, result in [('access','data_validated'), ('cost','free_for_workload'), ('billing','no_charge_possible'), ('terms','ingestion_allowed'), ('redistribution','public_allowed'), ('attribution','requirements_satisfied')]:
        row[key] = dict(result=result, evidence_url='https://example.invalid/evidence', checked_at='2026-12-05T00:00:00Z')
    return row


class AdmissionTests(unittest.TestCase):
    def test_complete(self):
        self.assertTrue(evaluate(fixture(), now=NOW)['publication'])

    def test_candidate(self):
        self.assertFalse(evaluate({'verified': True}, now=NOW)['ingestion'])

    def test_block_publication_only(self):
        row = fixture()
        del row['redistribution']
        result = evaluate(row, now=NOW)
        self.assertTrue(result['ingestion'])
        self.assertFalse(result['publication'])

    def test_stale(self):
        row = fixture()
        row['access']['checked_at'] = '2026-10-01T00:00:00Z'
        self.assertFalse(evaluate(row, now=NOW)['ingestion'])

    def test_future(self):
        row = fixture()
        row['cost']['checked_at'] = '2027-01-01T00:00:00Z'
        self.assertFalse(evaluate(row, now=NOW)['ingestion'])

    def test_billing(self):
        row = fixture()
        row['billing']['result'] = 'unknown'
        self.assertFalse(evaluate(row, now=NOW)['ingestion'])

    def test_no_scope(self):
        row = fixture()
        del row['workload_id']
        self.assertFalse(evaluate(row, now=NOW)['ingestion'])

    def test_http_evidence(self):
        row = fixture()
        row['terms']['evidence_url'] = 'http://example.invalid'
        self.assertFalse(evaluate(row, now=NOW)['ingestion'])


if __name__ == '__main__':
    unittest.main()
