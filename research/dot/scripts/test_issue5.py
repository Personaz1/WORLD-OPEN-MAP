"""Research fixture tests; no network, no extraction of ZIP members into paths."""
import hashlib, json, stat, tempfile, unittest, zipfile
from pathlib import Path
import fetch_wdi_indicators as w
import read_pleiades_zip as z

def fakeplace(i,point=None,bbox=None):
    return {"id":i,"@type":"Place","uri":f"https://pleiades.stoa.org/places/{i}","title":"Synthetic place",
            "rights":"Creative Commons Attribution 3.0","reprPoint":point,"bbox":bbox,
            "creators":[{"name":"Place credit"}],"contributors":[{"name":"","uri":"https://pleiades.stoa.org/author/admin"}],
            "locations":[{"id":"test-location","start":-300,"end":120,
                          "creators":[{"name":"Scoped credit"}],"geometry":None,"accuracy_value":15,
                          "attestations":[{"timePeriodURI":"https://pleiades.stoa.org/vocabularies/time-periods/roman"}]}]}

def member(i):return "release/data/json/"+"/".join(i[:4])+"/"+i+".json"

class ZipTests(unittest.TestCase):
    def setUp(self):
        self.temp=tempfile.TemporaryDirectory();self.p=Path(self.temp.name)/"archive.zip"
    def tearDown(self):self.temp.cleanup()
    def archive(self,parts):
        with zipfile.ZipFile(self.p,"w",compression=zipfile.ZIP_DEFLATED) as a:
            for n,b in parts:
                a.writestr(n,json.dumps(b) if isinstance(b,dict) else b)
        return hashlib.sha256(self.p.read_bytes()).hexdigest()
    def report(self,parts,**opts):
        ck=self.archive(parts);out=[];r=z.scan(self.p,ck,out.append,**opts)
        return r,out
    def test_scoped_credits_dates_uncertainty_and_unlocated(self):
        r,o=self.report([(member("1234"),fakeplace("1234",[6,8])),(member("1235"),fakeplace("1235")),
                         (member("1236"),fakeplace("1236",[40,42]))],target=[1,1,10,10])
        self.assertTrue(r["whole_input_scan_completed"]);self.assertFalse(r["region_completeness_claim"])
        self.assertEqual({"representative_point_candidate_not_exact":1,"unlocated":1,"outside_query":1},r["result_counts"])
        self.assertEqual(2,len(o))
        s=o[1]["data"];l=s["resource_lists"]["locations"][0]
        self.assertIsNone(s["modern_country_assignment"]);self.assertIsNone(s["representative_point_source"])
        self.assertEqual("Scoped credit",l["credits"]["creators"][0]["display_name"])
        self.assertEqual((-300,120,15),(l["source_start_year"],l["source_end_year"],l["accuracy_value_source"]))
        self.assertEqual("publisher_no_display_name",s["credits"]["contributors"][0]["status"])
    def test_bbox_candidate_only_and_dateline(self):
        r,o=self.report([(member("1234"),fakeplace("1234",None,[178,3,-178,7]))],target=[179,5,-179,6])
        self.assertEqual("bbox_candidate",o[0]["match_kind"])
        self.assertTrue(z.intersects([178,3,-178,7],[-179,6,-175,8]))
        self.assertFalse(z.intersects([178,3,-178,7],[20,5,21,6]))
    def test_reject_unsafe_paths_before_any_records(self):
        for name in ("../outside.json","C:/archive.json","/root/archive.json",r"data\json\record.json"):
            with self.subTest(name=name):
                h=self.archive([(member("1234"),fakeplace("1234")),(name,"ignored-ish")]);out=[]
                with self.assertRaises(ValueError):z.scan(self.p,h,out.append)
                self.assertEqual([],out)
    def test_reject_symlink_index_entry(self):
        m=zipfile.ZipInfo("attachment");m.create_system=3;m.external_attr=(stat.S_IFLNK|0o777)<<16
        h=self.archive([(member("1234"),fakeplace("1234")),(m,"target")])
        with self.assertRaisesRegex(ValueError,"link"):z.scan(self.p,h,lambda x:None)
    def test_checksum_mismatch(self):
        self.archive([(member("1234"),fakeplace("1234"))])
        with self.assertRaisesRegex(ValueError,"SHA-256 mismatch"):z.scan(self.p,"0"*64,lambda x:None)
    def test_member_and_total_expansion_caps(self):
        data=fakeplace("1234")
        r,o=self.report([(member("1234"),data)],limits={"member_bytes":15})
        self.assertEqual(["per_member_expansion_budget"],r["stops"]);self.assertFalse(r["whole_input_scan_completed"])
        cap=len(json.dumps(data).encode())+10
        r,o=self.report([(member("1234"),data),(member("1235"),fakeplace("1235"))],limits={"expanded_bytes":cap})
        self.assertEqual(["cumulative_expansion_budget"],r["stops"]);self.assertEqual(1,len(o))
    def test_partial_scan_never_claims_region_complete(self):
        r,o=self.report([(member("1234"),fakeplace("1234")),(member("1235"),fakeplace("1235"))],limits={"json_members":1})
        self.assertEqual(1,r["attempted_members"]);self.assertEqual(2,r["candidate_json_members"])
        self.assertFalse(r["whole_input_scan_completed"]);self.assertFalse(r["region_completeness_claim"])
    def test_invalid_records_are_charged_logged_and_not_promoted(self):
        r,o=self.report([(member("1234"),"{bad"),(member("1235"),fakeplace("1235")),(member("1236"),fakeplace("1237"))])
        self.assertEqual(2,r["corrupt_or_invalid_members"]);self.assertEqual(1,len(o))
        self.assertEqual(["1234","1236"],[m["place_id"] for m in r["member_errors"]])
        self.assertGreater(r["charged_expanded_bytes"],0);self.assertFalse(r["whole_input_scan_completed"])
    def test_central_budget_and_duplicate_alias(self):
        h=self.archive([(member("1234"),fakeplace("1234")),(member("1235"),fakeplace("1235"))])
        with self.assertRaisesRegex(ValueError,"central entry"):z.scan(self.p,h,lambda x:None,limits={"central_entries":1})
        h=self.archive([(member("1234"),fakeplace("1234")),("other/"+member("1234").split("/",1)[1],fakeplace("1234"))])
        with self.assertRaisesRegex(ValueError,"duplicate expected"):z.scan(self.p,h,lambda x:None)
    def test_central_lying_member_count_is_refused_before_index(self):
        self.archive([(member("1234"),fakeplace("1234")),(member("1235"),fakeplace("1235"))])
        b=bytearray(self.p.read_bytes());at=b.rfind(b"PK\x05\x06")
        b[at+8:at+12]=bytes((1,0,1,0));self.p.write_bytes(b)
        with self.assertRaisesRegex(ValueError,"count"):z.scan(self.p,hashlib.sha256(b).hexdigest(),lambda x:None)

class IndicatorTests(unittest.TestCase):
    def test_ppp_base_assertion(self):
        k="NY.GDP.PCAP.PP.KD"
        p={"id":k,"source":{"id":"2"},"name":"GDP per capita, PPP (constant 2021 international $)"}
        self.assertEqual(2021,w.spec(k,p)["base_year"])
        with self.assertRaisesRegex(ValueError,"base drift"):
            w.spec(k,{**p,"name":p["name"].replace("2021","2017")})
    def test_zero_null_and_f_preserved(self):
        r={"indicator":{"id":"IT.NET.USER.ZS"},"countryiso3code":"ESP","date":"2000",
           "value":0,"unit":"","obs_status":"F","decimal":1}
        d=w.observation(r,["ESP"],1960,2026)
        self.assertEqual((0,"numeric","forecast_flagged_by_provider"),(d["value"],d["availability"],d["observation_kind"]))
        n=w.observation({**r,"value":None},["ESP"],1960,2026);self.assertEqual("explicit_null",n["availability"])
        self.assertEqual("",d["raw_unit"]);self.assertEqual("percent_of_in_scope_individuals",d["normalized_unit"])
    def test_percentage_anomaly_flagged_not_clipped(self):
        r={"indicator":{"id":"SP.URB.TOTL.IN.ZS"},"countryiso3code":"ESP","date":"2000","value":102}
        d=w.observation(r,["ESP"],1960,2026);self.assertEqual(102,d["value"]);self.assertIsNotNone(d["domain_warning"])
        with self.assertRaises(ValueError):w.observation(r,["FRA"],1960,2026)

if __name__=="__main__":unittest.main()
