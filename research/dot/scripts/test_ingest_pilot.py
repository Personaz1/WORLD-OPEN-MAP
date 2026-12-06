"""Deterministic I/O and data rules; no live calls in this test suite."""
import json
from pathlib import Path
import tempfile
import unittest
import urllib.error
from ingest_pilot import load_one, mapping, energy, earthquakes, boundaries

def sample_event(marker="a", mode="earthquake"):
    return {"type":"Feature","id":marker,"geometry":{"type":"Point","coordinates":[10,20,7]},
            "properties":{"type":mode,"mag":0,"time":1700000000000,"updated":1700000004000,"status":"reviewed"}}

def payload(*features):
    return json.dumps({"type":"FeatureCollection","features":features}).encode()

class ConnectorTests(unittest.TestCase):
    def setUp(self):
        self.temp=tempfile.TemporaryDirectory()
        self.cache=Path(self.temp.name)
        self.calls=[]
        self.raw=payload(sample_event())
    def tearDown(self):
        self.temp.cleanup()
    def client(self,status=200,raw=None):
        def fake(url,headers,ceiling):
            self.calls.append((url,headers,ceiling))
            return status,(self.raw if raw is None else raw),{"ETag":'W/"abc"',"Last-Modified":"Sun, 06 Dec 2026 15:00:00 GMT"}
        return fake
    def load(self,mode="normal",now=1000,client=None):
        return load_one("earthquakes",self.cache,mode,client or self.client(),now=now)
    def test_cold_then_warm_zero_network(self):
        a,b=self.load(),self.load(now=1100)
        self.assertEqual(["downloaded","ttl_hit"],[a["cache_status"],b["cache_status"]])
        self.assertEqual(1,len(self.calls))
        self.assertEqual(0,b["source_bytes_received"])
    def test_304_keeps_object_and_renews_freshness(self):
        a=self.load()
        b=self.load("revalidate",1100,self.client(304,b""))
        self.assertEqual("revalidated_304",b["cache_status"])
        self.assertEqual('W/"abc"',self.calls[-1][1]["If-None-Match"])
        self.assertIn("If-Modified-Since",self.calls[-1][1])
        self.assertEqual(a["manifest"]["normalized_sha256"],b["manifest"]["normalized_sha256"])
        self.assertEqual(1000,b["manifest"]["created_at_epoch"])
        self.assertEqual(1100,b["manifest"]["validated_at_epoch"])
    def test_hash_200_unchanged(self):
        self.load()
        r=self.load("revalidate",1500)
        self.assertEqual("unchanged_hash_200",r["cache_status"])
        self.assertGreater(r["source_bytes_received"],0)
    def test_update_new_hash_and_keep_older_object(self):
        a=self.load()
        b=self.load("revalidate",1100,self.client(raw=payload(sample_event("b"))))
        self.assertNotEqual(a["manifest"]["normalized_sha256"],b["manifest"]["normalized_sha256"])
        self.assertEqual(2,len(list((self.cache/"objects").glob("*.json"))))
    def test_503_stale_and_retry_later(self):
        a=self.load()
        def down(*_):
            raise urllib.error.HTTPError("https://example.invalid",503,"offline test",None,None)
        b=self.load("revalidate",1500,down)
        self.assertFalse(b["fresh_at_check"])
        self.assertEqual("stale_if_error",b["cache_status"])
        self.assertEqual(a["manifest"],b["manifest"])
    def test_corrupt_payload_does_not_replace_last_good(self):
        a=self.load()
        b=self.load("revalidate",1500,self.client(raw=b"<html/>"))
        self.assertEqual(a["manifest"],b["manifest"])
        self.assertEqual("stale_if_error",b["cache_status"])
    def test_cold_invalid_is_not_success(self):
        with self.assertRaises(RuntimeError):
            self.load(client=self.client(raw=b"{}"))
    def test_offline_never_calls_network(self):
        self.load()
        b=self.load("offline",2000,lambda *_: self.fail("network on offline"))
        self.assertFalse(b["network_attempted"])
        self.assertEqual("offline_hit",b["cache_status"])
    def test_corrupt_cached_object_is_not_offline_success(self):
        a=self.load()
        (self.cache/"objects"/(a["manifest"]["normalized_sha256"]+".json")).write_bytes(b"bad")
        with self.assertRaises(RuntimeError):
            self.load("offline")
    def test_data_types_and_earthquakes_filter(self):
        result,_=earthquakes(payload(sample_event(),sample_event("blast","quarry blast")))
        self.assertEqual(1,len(result))
        self.assertEqual(0,result[0]["properties"]["magnitude"])
        self.assertEqual(7,result[0]["properties"]["depth_km"])
        self.assertEqual([10,20],result[0]["geometry"]["coordinates"])
    def test_energy_excludes_regions_and_component_subsets(self):
        raw=b"Area,ISO 3 code,Year,Area type,Electricity source,Generation (TWh)\nSpain,ESP,2024,Country or economy,Total generation,0\nEU,EEE,2024,Region,Total generation,10\nSpain,ESP,2024,Country or economy,Solar,10\n"
        rows,_=energy(raw)
        self.assertEqual([("ESP",0)],[(s["iso3"],s["value"]) for s in rows])
    def test_boundary_missing_code_stays_unknown(self):
        raw=payload({"geometry":{"type":"Polygon","coordinates":[[[0,0],[1,0],[1,1],[0,0]]]},"properties":{
            "NE_ID":1,"ADMIN":"test","ISO_A2":"-99","ISO_A3":"-99","ADM0_A3":"AAA"}})
        a,_=boundaries(raw)
        self.assertIsNone(a[0]["properties"]["iso2"])
        self.assertIsNone(a[0]["properties"]["iso3"])
    def test_join_does_not_pick_ambiguous_code_or_guess(self):
        b=[{"id":"ne:1","properties":{"iso2":"XA","iso3":"XAA"}},{"id":"ne:2","properties":{"iso2":"XA","iso3":"XAB"}}]
        a=[{"id":"air:1","properties":{"iso2":"XA"}}]
        e=[{"id":"energy:1","iso3":"XAA"},{"id":"energy:2","iso3":"XAC"}]
        out=mapping({"boundaries":{"features":b},"energy":{"records":e},"airports":{"features":a}})
        self.assertEqual(1,out["energy"]["matched"])
        self.assertEqual(1,out["energy"]["unmatched"])
        self.assertEqual(0,out["airports"]["matched"])
        self.assertEqual(["XA"],out["ambiguous_codes"]["iso2"])

if __name__=="__main__":
    unittest.main()
