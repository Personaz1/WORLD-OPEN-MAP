"""Offline regression for the Issue #7 relations, no provider calls."""
import unittest
import world_systems as r

def ember(v=1):
    return {"value":v,"metric":"total_electricity_generation","unit":"TWh","iso3":"ESP","year":2024}
def wdi_pop(v=1000,flag=""):
    return {"value":v,"indicator_id":"SP.POP.TOTL","economy_id":"ESP","year":2024,"normalized_unit":"persons","api_obs_status":flag}
def pair(code,unit,v=70):
    return {"value":v,"indicator_id":code,"economy_id":"ESP","year":2024,"source_id":"2","normalized_unit":unit}
def urban(v):return pair("SP.URB.TOTL.IN.ZS","percent_of_total_population",v)
def internet(v):return pair("IT.NET.USER.ZS","percent_of_in_scope_individuals",v)
def flow_window(values):
    return {"schema_version":"2.0","endpoint":"cbpf","country":"es","unit":"GW","resolution":"PT15M","interval_minutes":15,
            "license":"CC BY 4.0, attribution: energy-charts.info",
            "attributes":{"sign_convention":"positive = import, negative = export"},
            "series":[{"id":"france"},{"id":"sum"}],
            "data":[{"timestamp":t,"values":{"france":v,"sum":100}} for t,v in values]}
def trade_row():
    return {"typeCode":"C","freqCode":"A","reporterCode":724,"partnerCode":251,"refYear":2023,
            "flowCode":"X","cmdCode":"TOTAL","partner2Code":0,"customsCode":"C00","motCode":0,
            "primaryValue":123456789,"isReported":False,"isAggregate":True}
START="2025-01-15T00:00Z";END="2025-01-15T00:30Z"

class RelationTests(unittest.TestCase):
    def test_twh_per_capita_and_true_zero(self):
        self.assertEqual(r.energy_per_person(ember(),wdi_pop(),2024,"ESP")["value"],1_000_000)
        self.assertEqual(r.energy_per_person(ember(0),wdi_pop(),2024,"ESP")["value"],0)
    def test_population_zero_null_and_scope_hold(self):
        self.assertEqual(r.energy_per_person(ember(),wdi_pop(0),2024,"ESP")["status"],"zero_denominator")
        self.assertIsNone(r.energy_per_person(ember(),wdi_pop(None),2024,"ESP")["value"])
        self.assertEqual(r.energy_per_person(ember(),wdi_pop(),2024,"FRA")["status"],"geography_on_hold")
    def test_no_year_or_counterparty_mix(self):
        with self.assertRaises(ValueError):r.energy_per_person(ember(),wdi_pop(),2025,"ESP")
        with self.assertRaises(ValueError):r.paired_urban_internet(urban(50),internet(40),2025,"ESP")
    def test_wdi_pair_null_absent_forecast_and_zero(self):
        self.assertEqual(r.paired_urban_internet(urban(0),internet(0),2024,"ESP")["internet_pct"],0)
        self.assertEqual(r.paired_urban_internet(urban(50),internet(None),2024,"ESP")["internet_status"],"explicit_null")
        self.assertEqual(r.paired_urban_internet(urban(50),None,2024,"ESP")["internet_status"],"not_returned")
        self.assertEqual(r.paired_urban_internet(urban(50),{**internet(10),"raw_observation_status":"F"},2024,"ESP")["internet_status"],"provider_forecast")
        with self.assertRaises(ValueError):r.paired_urban_internet(urban(110),internet(5),2024,"ESP")
    def test_off_grid_and_duplicate_rejected(self):
        for vals in ([("2025-01-15T00:13Z",1)],[("2025-01-15T00:00Z",1),("2025-01-15T01:00+01:00",1)]):
            with self.assertRaises(ValueError):r.electricity_window(flow_window(vals),"cbpf","france",START,END)
    def test_signed_flow_tz_exclusive_end_and_ignore_sum(self):
        a=flow_window([("2025-01-15T01:00+01:00",2),("2025-01-15T01:15+01:00",-4),("2025-01-15T01:30+01:00",12)])
        w=r.electricity_window(a,"cbpf","france",START,END)
        self.assertEqual((0.5,1.0,1),(w["window_gwh_neighbour_to_reporter"],w["window_gwh_reporter_to_neighbour"],w["excluded_outside_including_endpoint"]))
        with self.assertRaises(ValueError):r.electricity_window(a,"cbet","france",START,END)
        with self.assertRaises(ValueError):r.electricity_window(a,"cbpf","sum",START,END)
    def test_partial_no_inferred_zero(self):
        w=r.electricity_window(flow_window([("2025-01-15T00:00Z",3)]),"cbpf","france",START,END)
        self.assertIsNone(w["window_gwh_neighbour_to_reporter"])
        self.assertEqual((1,.75),(w["missing_intervals"],w["partial_observed_gwh_neighbour_to_reporter"]))
        d=r.electricity_window(flow_window([("2025-01-15T00:00Z",None),("2025-01-15T00:15Z",0)]),"cbpf","france",START,END)
        self.assertEqual((1,1,0),(d["null_intervals"],d["numeric_intervals"],d["partial_observed_gwh_neighbour_to_reporter"]))
        self.assertIsNone(d["window_gwh_neighbour_to_reporter"])
    def test_trade_edge_no_raw_amount_no_mirror_substitution(self):
        v=r.trade_response({"count":1,"data":[trade_row()],"error":""},724,251)
        self.assertEqual(v["direction"],[724,251]);self.assertFalse(v["raw_value_exported"]);self.assertNotIn("primaryValue",v)
        for shifted in ({"flowCode":"M"},{"refYear":2024},{"partnerCode":250}):
            with self.assertRaises(ValueError):r.trade_response({"count":1,"data":[{**trade_row(),**shifted}]},724,251)
    def test_trade_missing_count_and_aggregate_flags(self):
        self.assertEqual(r.trade_response({"count":0,"data":[]},251,724)["status"],"not_returned")
        q=r.trade_response({"count":1,"data":[{**trade_row(),"primaryValue":None}]},724,251)
        self.assertEqual(q["status"],"returned_explicit_null")
        self.assertFalse(q["source_reported_flag"]);self.assertTrue(q["source_aggregate_flag"])
    def test_scenario_conservation_and_invalid_inputs(self):
        q=r.accounting_scenario(100,100,10,5,5,10_000_000,-0.1,0.02)
        self.assertEqual((0,-12,12,9000),(q["baseline_balance_twh"],q["balance_twh"],q["accounting_gap_if_negative_twh"],q["generation_kwh_per_person"]))
        a=r.hypothetical_transfer(8,-12,5,0.9)
        self.assertEqual((5,4.5,0.5,3,-7.5),(a["sent_twh"],a["received_twh"],a["transport_loss_twh"],a["origin_after_twh"],a["destination_after_twh"]))
        self.assertEqual(8-12-a["transport_loss_twh"],a["origin_after_twh"]+a["destination_after_twh"])
        with self.assertRaises(ValueError):r.accounting_scenario(2,2,0,0,0,0)
        with self.assertRaises(ValueError):r.hypothetical_transfer(2,-2,2,1.1)

if __name__=="__main__":unittest.main()
