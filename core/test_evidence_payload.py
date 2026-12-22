import unittest
from evidence_payload import validate_payload

class PayloadTests(unittest.TestCase):
    def observation(self, **kw):
        row = dict(entity_namespace="iso3", entity="ESP", indicator="population",
                   unit="people", definition="Population estimate", year=2024, value=0)
        row.update(kw)
        return row

    def test_zero_and_missing(self):
        self.assertEqual(validate_payload("observation", self.observation())["value"], 0)
        validate_payload("observation", self.observation(value=None, missing_reason="not reported"))
        for row in [self.observation(value=None), self.observation(value=0, missing_reason="unknown")]:
            with self.assertRaises(ValueError):
                validate_payload("observation", row)

    def test_invalid_observations(self):
        for kw in [dict(value=True), dict(value=float("nan")), dict(year=True), dict(unit=""), dict(value="12")]:
            with self.subTest(kw=kw), self.assertRaises(ValueError):
                validate_payload("observation", self.observation(**kw))

    def test_documents_and_claims(self):
        validate_payload("official_document", dict(publisher="fixture", document_id="1", title="Example", language="en"))
        validate_payload("news_claim", dict(publisher="fixture", claim="Reported assertion", language="en"))
        with self.assertRaises(ValueError):
            validate_payload("news_claim", dict(text="unattributed"))
        with self.assertRaises(ValueError):
            validate_payload("official_document", dict(title="unidentified"))
