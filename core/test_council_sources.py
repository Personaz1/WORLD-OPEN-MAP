"""Offline synthetic fixtures exercise the real admission and transport boundaries."""
import hashlib
import json
import unittest
from datetime import datetime, timezone, timedelta
from unittest.mock import Mock, patch

import council_sources as wdi
from ingestion import AdmissionDenied


def sample(year, value, **kw):
    return dict(dict(indicator={"id": "SH.DYN.MORT"}, countryiso3code="ESP",
                     date=str(year), value=value, obs_status=""), **kw)


def response(*rows):
    return json.dumps([dict(page=1, pages=1, total=len(rows), sourceid=None), rows]).encode()


class CouncilSourcesTests(unittest.TestCase):
    def setUp(self):
        def replace(key, **kwargs):
            context = patch.object(wdi, key, **kwargs)
            self.addCleanup(context.stop)
            return context.start()
        self.http = replace("HTTPSConnection")
        self.reply = self.http.return_value.getresponse.return_value
        self.reply.status = 200
        self.reply.getheader.return_value = "identity"
        self.reserve = Mock()
        checked = datetime.now(timezone.utc) - timedelta(hours=1)
        replace("CHECKED_AT", new=checked.isoformat())

    def lookup(self, raw):
        self.reply.read.return_value = raw
        return wdi.search("ESP", "SH.DYN.MORT", reserve=self.reserve)

    def test_scoped_request_and_stable_fingerprints(self):
        raw = response(sample(2018, 0), sample(2021, None), sample(2023, 5.2))
        rows = self.lookup(raw)
        self.reserve.assert_called_once_with()
        self.http.assert_called_once_with("api.worldbank.org", timeout=10)
        verb, path = self.http.return_value.request.call_args.args
        self.assertEqual((verb, path), ("GET", "/v2/country/ESP/indicator/SH.DYN.MORT?"
                                        "source=2&format=json&mrnev=3&per_page=3"))
        self.reply.read.assert_called_once_with(wdi.LIMIT + 1)
        self.assertEqual([(r["year"], r["value"]) for r in rows], [(2023, 5.2), (2018, 0)])
        self.assertEqual(rows[0]["raw_sha256"], hashlib.sha256(raw).hexdigest())
        self.assertTrue(datetime.fromisoformat(rows[0]["retrieved_at"]).tzinfo)
        again = self.lookup(response(sample(2023, 5.2)))[0]
        self.assertEqual(rows[0]["id"], again["id"])
        self.assertNotEqual(rows[0]["id"], self.lookup(response(sample(2023, 5.3)))[0]["id"])

    def test_no_data_and_forecast(self):
        self.assertEqual(self.lookup(response()), [])
        self.assertEqual(self.lookup(response(sample(2024, 1, obs_status="F"))), [])

    def test_bad_rows_and_wrong_scope(self):
        for raw in [response(sample(2023, True)), response(sample(2023, float("inf"))),
                    response(sample(2023, 2, countryiso3code="FRA")),
                    response(sample(2023, 2, indicator={"id": "OTHER"})),
                    response(sample(2023, 2), sample(2023, 9)),
                    response(sample(2023, 2, date="2023-01")),
                    response(sample(2023, 2)).replace(b"null", b'"9"'),
                    b'[{"message":"unknown"}]', b" " * (wdi.LIMIT + 1)]:
            with self.subTest(raw=raw[:90]), self.assertRaises(ValueError):
                self.lookup(raw)

    def test_private_redirect_and_quota(self):
        self.reply.status = 302
        with self.assertRaises(OSError):
            self.lookup(b"")
        self.reply.read.assert_not_called()
        self.http.return_value.close.assert_called_once()
        self.reserve.side_effect = RuntimeError("quota")
        with self.assertRaisesRegex(RuntimeError, "quota"):
            self.lookup(b"")
        self.http.assert_called_once()

    def test_reject_before_quota(self):
        for code, topic in [("WLD", "SH.DYN.MORT"), ("ESP?", "SH.DYN.MORT"), ("ESP", "all")]:
            with self.assertRaises(ValueError):
                wdi.search(code, topic, reserve=self.reserve)
        with patch.object(wdi, "CHECKED_AT", "2000-01-01T00:00:00Z"):
            with self.assertRaises(AdmissionDenied):
                self.lookup(b"")
        self.reserve.assert_not_called()
        self.http.assert_not_called()
