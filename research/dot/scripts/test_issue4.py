"""Offline regression verifies Issue #4 projections and a synthetic v1 atlas."""
import gzip,json,tempfile,unittest,urllib.parse
from pathlib import Path
import fetch_global_demography as w
import fetch_pleiades_sample as p
import verify_private_atlas as a
from ingest_pilot import encode

def indicator_row(country,year,value,alias,flag=""):
    return {"indicator":{"id":w.SERIES},"date":str(year),"countryiso3code":country,"value":value,
            "country":{"id":alias,"value":"synthetic"},"unit":"","obs_status":flag,"decimal":0}

def mock_wdi(mode=None):
    main=[{"id":"AAA","iso2Code":"AA","name":"Economy","region":{"id":"E1","value":"Region A"}},
          {"id":"AGG","iso2Code":"A1","name":"Aggregate","region":{"id":"NA","value":"Aggregates"}},
          {"id":"OTH","iso2Code":"OT","name":"Outside WDI","region":{"id":"E1","value":"Region A"}}]
    selected={"page":1,"pages":1,"per_page":300,"total":2,"source":[{"id":"2","concept":[{"id":"country","variable":[{"id":"AAA","value":"Economy"},{"id":"AGG","value":"Aggregate"}]}]}]}
    def c(call):
        u=urllib.parse.urlsplit(call)
        if u.path=="/v2/country":return json.dumps([{"page":1,"pages":1,"total":3,"per_page":300},main]).encode()
        if u.path=="/v2/sources/2/country":return json.dumps(selected).encode()
        if u.path=="/v2/indicator/SP.POP.TOTL":return json.dumps([{},[{"id":w.SERIES,"source":{"id":"2"}}]]).encode()
        m={"page":1,"pages":1,"total":3,"per_page":1000,"lastupdated":"2026-01-02","sourceid":"2"}
        rr=[indicator_row("AAA",1960,0,"AA"),indicator_row("AAA",1961,None,"AA"),
            indicator_row("",1961,100,"A1","F")]
        if mode=="duplicate":rr[1]=rr[0]
        if mode=="alien":rr[2]["countryiso3code"]="ZZZ"
        if mode=="short":rr=rr[:-1]
        return json.dumps([m,rr]).encode()
    return c

class DemographyTests(unittest.TestCase):
    def test_publisher_classes_known_without_iso_guess(self):
        files,m,_=w.snapshot(mock_wdi(),1960,1962)
        r=json.loads(files["publisher-roster.json"])
        self.assertEqual(["OTH"],r["country_endpoint_codes_outside_source_2"])
        self.assertEqual("publisher_aggregate",r["entries"]["AGG"]["kind"])
        self.assertEqual("publisher_economy",r["entries"]["AAA"]["kind"])
        self.assertEqual(1,m["row_identity_methods"]["unique_publisher_roster_alias"])
        self.assertEqual("AGG",r["identity_mapping_overrides"]["AGG"]["publisher_code"])
    def test_v1_population_and_null_vs_missing(self):
        files,m,_=w.snapshot(mock_wdi(),1960,1962)
        a=json.loads(files["annual-series.json"]); ag=json.loads(files["aggregates.json"])
        self.assertEqual("civilization_os_wdi_annual_series_v1",a["schema"])
        self.assertEqual([0,None],[r["value"] for r in a["rows"]])
        self.assertEqual({"AAA":[1962]},a["requested_without_response"])
        self.assertEqual("forecast_flagged_by_provider",ag["rows"][0]["observation_kind"])
        self.assertEqual([1960,1962],ag["requested_without_response"]["AGG"])
        self.assertEqual(3,m["worldbank_total_observations"])
    def test_refuse_incomplete_duplicate_or_unregistered(self):
        for fault in ("duplicate","alien","short"):
            with self.subTest(fault=fault),self.assertRaises(ValueError):w.snapshot(mock_wdi(fault),1960,1962)
    def test_ambiguous_raw_alias_gets_no_assignment(self):
        with self.assertRaises(ValueError):
            w.resolve(indicator_row("",1960,None,"B1"),{"XAA":{},"XBB":{}},{"B1":["XAA","XBB"]})

def fake_place():
    return {"id":"1234","@type":"Place","uri":"https://pleiades.stoa.org/places/1234",
            "title":"Synthetic place","rights":"Creative Commons Attribution 3.0",
            "creators":[{"name":"Place credit","username":"not_for_export"}],
            "contributors":[{"name":"","uri":"https://pleiades.stoa.org/author/admin"}],
            "reprPoint":None,"bbox":None,
            "locations":[{"id":"location","creators":[{"name":"Location credit"}],"geometry":None,"start":-500,"end":10,
                          "attestations":[{"timePeriodURI":"https://pleiades.stoa.org/vocabularies/time-periods/roman"}]}]}

class PleiadesTests(unittest.TestCase):
    def test_scoped_credits_integer_bounds_and_unlocated(self):
        s=p.project(fake_place(),"1234")
        self.assertIsNone(s["modern_country_assignment"]);self.assertIsNone(s["representative_point_source"])
        self.assertEqual("Place credit",s["credits"]["creators"][0]["display_name"])
        self.assertEqual("publisher_no_display_name",s["credits"]["contributors"][0]["status"])
        self.assertEqual("https://pleiades.stoa.org/author/admin",s["credits"]["contributors"][0]["source_author_uri"])
        row=s["resource_lists"]["locations"][0]
        self.assertEqual("Location credit",row["credits"]["creators"][0]["display_name"])
        self.assertEqual((-500,10),(row["source_start_year"],row["source_end_year"]))
        self.assertNotIn("not_for_export",json.dumps(s))
        self.assertFalse(s["representative_point_is_exact_location"])
    def test_refuse_unreviewed_licence_id_or_invalid_point(self):
        for field,value in (("rights","Unknown"),("id","1235"),("reprPoint",[15,95])):
            item=fake_place();item[field]=value
            with self.subTest(field=field),self.assertRaises(ValueError):p.project(item,"1234")
    def test_gzip_bounded_and_stable_id_path(self):
        self.assertEqual("1/1/8/7/118731.json",p.record_path("118731"))
        b=gzip.compress(b"0123456789")
        self.assertEqual((b"0123456789","gzip"),p.expand(b,"gzip",10))
        with self.assertRaises(ValueError):p.expand(b,"gzip",9)
        with self.assertRaises(ValueError):p.record_path("../1234")

class AtlasTests(unittest.TestCase):
    def setUp(self):
        self.temp=tempfile.TemporaryDirectory();self.root=Path(self.temp.name)
        rr={k:encode({"records":[1]} if k=="energy" else {"features":[1]}) for k in a.KINDS}
        key=a.sha(encode({k:a.sha(b) for k,b in rr.items()}))[:22]
        self.path=self.root/"snapshots"/key;self.path.mkdir(parents=True)
        layers={}
        for k,b in rr.items():
            n=k+"."+a.KINDS[k];z=gzip.compress(b,mtime=0)
            (self.path/n).write_bytes(b);(self.path/(n+".gz")).write_bytes(z)
            layers[k]={"path":f"snapshots/{key}/{n}","gzip_path":f"snapshots/{key}/{n}.gz","bytes":len(b),"gzip_bytes":len(z),
                       "records":1,"sha256":a.sha(b),"gzip_sha256":a.sha(z),"source_url":"https://example.test/data","license_url":"https://example.test/terms"}
        c=b"{}\n"; (self.path/"crosswalk.json").write_bytes(c)
        self.m={"format":a.FORMAT,"snapshot":key,"not_public_install":True,"layers":layers,
                "crosswalk":{"path":f"snapshots/{key}/crosswalk.json","sha256":a.sha(c)}}
        (self.root/"manifest.json").write_bytes(encode(self.m))
    def tearDown(self):self.temp.cleanup()
    def test_v1_pass(self):
        r=a.verify(self.root);self.assertEqual(5,len(r["layers"]))
    def test_modified_crosswalk_rejected_despite_same_v1_id(self):
        (self.path/"crosswalk.json").write_bytes(b'{"tampered":true}\n')
        with self.assertRaises(ValueError):a.verify(self.root)
    def test_traversal_and_forged_hash(self):
        with self.assertRaises(ValueError):a.under(self.root,"../outside")
        (self.path/"energy.json.gz").write_bytes(b"bad")
        with self.assertRaises(ValueError):a.verify(self.root)

if __name__=="__main__":unittest.main()
