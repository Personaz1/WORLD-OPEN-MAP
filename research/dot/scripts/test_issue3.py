"""Offline regression checks for Issue #3. No network or raw observational loads."""
import collections,json,unittest,urllib.parse
from pathlib import Path
import build_crosswalk as x
import fetch_annual_series as w

POINTS=[[[0,0],[1,0],[1,1],[0,0]]]
def feature(n,name,iso2,iso3,typ="Sovereign country",sov=None,note=None):
    return {"type":"Feature","geometry":{"type":"Polygon","coordinates":POINTS},
            "properties":{"NE_ID":n,"ADMIN":name,"TYPE":typ,"ISO_A2":iso2,"ISO_A3":iso3,
                          "SOVEREIGNT":sov or name,"NOTE_BRK":note}}
def wb(code,year,value,indicator=w.SERIES):
    return {"countryiso3code":code,"date":str(year),"value":value,"indicator":{"id":indicator},
            "country":{"value":code,"id":code[:2]},"unit":"","obs_status":"","decimal":0}
def rawfeatures(rr):return json.dumps({"features":rr}).encode()

class CrosswalkTests(unittest.TestCase):
    def setUp(self):
        self.features=[feature(1,"Spain","ES","ESP"),feature(2,"France","-99","-99","Country"),
            feature(3,"Norway","-99","-99"),feature(4,"Kosovo","-99","-99","Disputed"),
            feature(5,"Unknown A","XA","XAA"),feature(6,"Unknown B","XA","XAB"),
            feature(7,"Puerto Test","PT","PTT","Dependency","Example"),
            feature(8,"Norway Islands","SJ","SJM","Dependency","Norway")]
        self.e=[x.identify(r) for r in self.features];self.named=x.idx(self.e,"publisher_admin_name")
    def test_exact(self):
        s,t,_,ev=x.pick("energy","ESP",x.idx(self.e,"iso3"),self.named)
        self.assertEqual((s,t[0]["target_id"]),("exact","ne:1"));self.assertGreaterEqual(len(ev),3)
    def test_ambiguity_never_uses_name_tiebreak(self):
        self.assertEqual(x.pick("airports","XA",x.idx(self.e,"iso2"),self.named)[0],"ambiguous")
    def test_fra_nor_and_kosovo_held(self):
        for layer,key,examples in [
            ("energy","iso3",{"FRA":"scope_mismatch","NOR":"scope_mismatch","XKX":"unresolved"}),
            ("airports","iso2",{"FR":"scope_mismatch","NO":"scope_mismatch","XK":"unresolved"})]:
            for code,status in examples.items():
                s,t,_,_=x.pick(layer,code,x.idx(self.e,key),self.named)
                self.assertEqual(s,status);self.assertEqual(len(t),1)
    def test_overseas_blocks_parent_fallback_but_independent_target_allowed(self):
        t=x.idx(self.e,"iso2")
        self.assertEqual(x.pick("airports","GF",t,self.named)[0],"scope_mismatch")
        self.assertEqual(x.pick("airports","SJ",t,self.named)[0],"exact")
        self.assertEqual(x.pick("airports","SJ",t,self.named)[1][0]["target_id"],"ne:8")
    def test_kind_is_distinct_from_code(self):
        self.assertEqual(self.e[3]["target_kind"],"disputed_or_indeterminate_entity")
        self.assertEqual(self.e[6]["target_kind"],"territory_or_dependency")
        self.assertEqual(self.e[0]["target_kind"],"state_in_publisher_model")
    def test_before_after_counts_and_no_historical_assignment(self):
        a,b=x.compose({"energy":({"source_sha256":"aaaa"},[{"iso3":"ESP"},{"iso3":"NOR"},{"iso3":"XKX"}]),
                       "airports":({"source_sha256":"aaaa"},[{"properties":{"iso2":"XA"}},{"properties":{"iso2":"SJ"}}])},
                       {"overview":rawfeatures(self.features[:-1]),"reference":rawfeatures(self.features),
                        "map_units":rawfeatures(self.features)}, "2026-12-06T00:00:00+00:00")
        self.assertEqual((b["airports"]["baseline_110m_exact_records"],b["airports"]["after_50m_exact_records"]),(0,1))
        self.assertEqual(b["airports"]["status_records"]["ambiguous"],1)
        self.assertEqual(set(a["not_assigned"]),{"boundaries","earthquakes","history"})
        for r in a["mappings"]:
            self.assertEqual(r["target_id"] is not None,r["match_status"]=="exact")
            self.assertIsNone(r["valid_from"]); self.assertIsNone(r["valid_to"])

class AnnualSeriesTests(unittest.TestCase):
    def mocked(self,change=None):
        def client(u):
            parsed=urllib.parse.urlsplit(u);q=urllib.parse.parse_qs(parsed.query)
            if parsed.path.startswith("/v2/indicator/"):
                return json.dumps([{"page":1},[{"id":w.SERIES,"source":{"id":"2"},"sourceNote":"midyear estimate"}]]).encode()
            n=int(q["page"][0]); rows=[[wb("ESP",2020,0),wb("ESP",2021,None)],[wb("ESP",2022,2)]][n-1]
            m={"page":n,"pages":2,"total":3,"per_page":2,"sourceid":"2","lastupdated":"2026-12-01"}
            if change=="repeat" and n==2: rows=[wb("ESP",2020,0)]
            if change=="update" and n==2:m["lastupdated"]="2026-12-02"
            if change=="short" and n==2:rows=[]
            if change=="foreign" and n==2:rows=[wb("FRA",2022,2)]
            if change=="invalid" and n==2:rows=[wb("ESP",2022,1.5)]
            return json.dumps([m,rows]).encode()
        return client
    def test_full_pages_preserve_null_zero_and_not_returned(self):
        _,data,manifest=w.download(["ESP"],2020,2023,2,self.mocked())
        z=json.loads(data)
        self.assertEqual([0,None,2],[r["value"] for r in z["rows"]])
        self.assertEqual(["present","reported_null","present"],[r["availability"] for r in z["rows"]])
        self.assertEqual({"ESP":[2023]},z["requested_without_response"])
        self.assertEqual(2,len(manifest["http_pages"]))
        self.assertEqual([2021],manifest["coverage"]["ESP"]["reported_null_years"])
        self.assertEqual(1,manifest["coverage"]["ESP"]["actual_zero_rows"])
        self.assertEqual(w.digest(data),manifest["normalized_sha256"])
    def test_bad_pages_abort(self):
        for n in ("repeat","update","short","foreign","invalid"):
            with self.subTest(n=n),self.assertRaises(ValueError):w.download(["ESP"],2020,2023,2,self.mocked(n))
    def test_missing_value_key_not_explicit_null(self):
        p=wb("ESP",2020,None);p.pop("value")
        with self.assertRaises(ValueError):w.normalize(p,["ESP"],2020,2021)
    def test_provider_forecast_flag_is_not_plain_estimate(self):
        p=wb("ESP",2020,5);p["obs_status"]="F"
        z=w.normalize(p,["ESP"],2020,2021)
        self.assertEqual(z["observation_kind"],"forecast_flagged_by_provider")
        self.assertIsNone(z["projection_scenario"])
    def test_error_envelope_rejected(self):
        with self.assertRaises(ValueError):w.page(b'[{"message":[{"key":"Invalid value"}]}]')

class ArtifactTests(unittest.TestCase):
    def test_committed_crosswalk_checksum_and_totals(self):
        d=Path(__file__).resolve().parents[1]
        r=json.loads((d/"verification/crosswalk-results.json").read_bytes())
        b=(d/"standards/crosswalk.json").read_bytes(); a=json.loads(b)
        import hashlib
        self.assertEqual(hashlib.sha256(b).hexdigest(),r["crosswalk_sha256"])
        self.assertEqual(len(a["mappings"]),r["mapping_rows"])
        for layer, expected in (("energy",(194,164,191)),("airports",(4224,3923,4094))):
            m=r["metrics"][layer]
            cs=collections.Counter()
            for row in a["mappings"]:
                if row["layer"]==layer:cs[row["match_status"]]+=row["source_record_count"]
            self.assertEqual(expected,(m["total_records"],m["baseline_110m_exact_records"],m["after_50m_exact_records"]))
            self.assertEqual(m["total_records"],sum(cs.values()))
            self.assertEqual(m["after_50m_exact_records"],cs["exact"])

if __name__=="__main__":unittest.main()
