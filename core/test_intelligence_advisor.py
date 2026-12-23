import json
import tempfile
import unittest
from pathlib import Path
from intelligence_advisor import advise, runtime_model, Context, AdvisorError, WorldSession
from intelligence_policy import Route, Policy
from intelligence_budget import Ledger, Limits
from intelligence_runtime import Ceiling


class AdvisorTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.ledger = Ledger(Path(tmp.name)/"budget.db", Limits(10,10000,1000,3))
        self.route = Route("nous","mock",True,True,"paid")
        self.rounds = 0

    def model(self, transport):
        return runtime_model(Policy(True,True),self.route,None,ledger=self.ledger,
            ceilings={("nous","mock"):Ceiling(1000,100)},max_tokens=100,transport=transport)

    def answer(self, message, reason="stop"):
        return 200,{"model":"mock","choices":[{"message":{"role":"assistant",**message},
            "finish_reason":reason}],"usage":{"prompt_tokens":10,"completion_tokens":10,"cost":0.00001}}

    def tool(self, name="compare_series", cid="call1", args=None):
        args=args or {"codes":["ESP"],"metric":"population","first":2025,"last":2025}
        return self.answer({"content":None,"tool_calls":[{"id":cid,"type":"function",
            "function":{"name":name,"arguments":json.dumps(args)}}]},"tool_calls")

    def test_end_to_end_real_archive_and_budget(self):
        def fake(url,headers,payload,*_):
            self.rounds+=1
            req=json.loads(payload)
            if self.rounds==1:
                self.assertEqual(len(req["tools"]),2)
                return self.tool()
            tool=json.loads(req["messages"][-1]["content"])
            p=tool["series"][0]["points"][0]
            self.assertEqual(p["value"],49355143)
            return self.answer({"content":json.dumps({"evidence_ids":[p["evidence_id"]],
                "analysis":"Interpretation", "limitations":"Reference geography"})})
        report=advise("Population?",Context("ESP",2025,"population"),self.model(fake))
        self.assertEqual(report["evidence"][0]["value"],49355143)
        self.assertEqual(report["analysis_status"],"unverified_model_interpretation")
        self.assertEqual(len(report["execution"]),2)
        self.assertEqual(self.ledger.status()["requests"],2)
        self.assertEqual(self.ledger.status()["micros"],20)

    def test_invented_evidence_rejected(self):
        def fake(*_):
            return self.answer({"content":json.dumps({"evidence_ids":["a"*64],"analysis":"","limitations":""})})
        with self.assertRaisesRegex(AdvisorError,"invalid_report"):
            advise("q",Context("ESP",2025),self.model(fake))

    def test_unknown_tool_no_execution(self):
        def fake(url,headers,payload,*_):
            self.rounds+=1
            if self.rounds==1:return self.tool("run_shell")
            self.assertEqual(json.loads(json.loads(payload)["messages"][-1]["content"]),
                             {"error":"tool_query_rejected"})
            return self.answer({"content":json.dumps({"evidence_ids":[],"analysis":"","limitations":"No evidence"})})
        report=advise("q",Context("ESP",2025),self.model(fake))
        self.assertEqual(report["evidence"],[])

    def test_round_bound(self):
        with self.assertRaisesRegex(AdvisorError,"round_limit"):
            advise("q",Context("ESP",2025),self.model(lambda *_:self.tool()),max_rounds=1)
        self.assertEqual(self.ledger.status()["requests"],1)

    def test_session_scoped_evidence(self):
        world=WorldSession()
        r=world.call("compare_series",{"codes":["ESP"],"metric":"population","first":2025,"last":2025})
        eid=r["series"][0]["points"][0]["evidence_id"]
        self.assertEqual(world.call("get_evidence",{"id":eid})["value"],49355143)
        with self.assertRaises(AdvisorError):
            WorldSession().call("get_evidence",{"id":eid})
        with self.assertRaisesRegex(AdvisorError,"session_already_used"):
            advise("q",Context("ESP",2025),None,world=world)

    def test_invalid_context(self):
        for args in [("ESP",2026),("esp",2025),("ESP",2025,"unknown")]:
            with self.assertRaises(ValueError):Context(*args)

if __name__=="__main__":
    unittest.main()
