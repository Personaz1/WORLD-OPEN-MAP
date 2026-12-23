import json
import tempfile
import threading
import unittest
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from unittest.mock import patch
from intelligence_budget import Ledger, Limits, BudgetDenied
from intelligence_policy import Policy, Route
from intelligence_provider import ProviderError
from intelligence_runtime import Ceiling, execute
from intelligence_transport import direct_transport, _post


def reply(cost=0.00001):
    return {"model":"actual","choices":[{"message":{"role":"assistant","content":"ok"},
            "finish_reason":"stop"}],"usage":{"prompt_tokens":3,"completion_tokens":2,"cost":cost}}


class RuntimeTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.ledger = Ledger(Path(tmp.name)/"budget.db", Limits(4,100,100,3))
        self.primary = Route("nous","a",True,True,"paid")
        self.fallback = Route("openrouter","b",True,True,"paid")
        self.caps = {("nous","a"):Ceiling(20,30),("openrouter","b"):Ceiling(20,30)}
        self.policy = Policy(True,True,True)
        self.calls = []
    def run_request(self, transport, **kwargs):
        options = dict(ledger=self.ledger,ceilings=self.caps,messages=[{"role":"user","content":"q"}],
                       max_tokens=10,api_key="fake",transport=transport)
        options.update(kwargs)
        return execute(self.policy,self.primary,self.fallback,**options)
    def test_settlement(self):
        def fake(*args):
            self.assertEqual(self.ledger.status()["micros"],30)
            return 200,reply()
        result = self.run_request(fake)
        self.assertEqual(result.accounting_state,"settled")
        self.assertEqual(self.ledger.status()["tokens"],5)
        self.assertEqual(self.ledger.status()["micros"],10)
    def test_fallback_separate_reserve(self):
        def fake(url,*args):
            self.calls.append(url)
            if len(self.calls)==1:
                return 503,{}
            self.assertEqual(self.ledger.status()["micros"],60)
            return 200,reply()
        result = self.run_request(fake)
        self.assertEqual(len(result.attempts),2)
        self.assertEqual(self.ledger.status()["micros"],40)
        self.assertEqual(self.ledger.status()["outstanding"],1)
    def test_auth_no_fallback(self):
        def fake(*args):
            self.calls.append(1)
            return 401,{}
        with self.assertRaisesRegex(ProviderError,"auth_required"):
            self.run_request(fake)
        self.assertEqual(len(self.calls),1)
    def test_no_budget_no_network(self):
        self.ledger = Ledger(self.ledger.path, Limits(0,100,100))
        with self.assertRaises(BudgetDenied):
            self.run_request(lambda *a:self.fail("network"))
    def test_preflight_cancels(self):
        with self.assertRaisesRegex(ProviderError,"invalid_request"):
            self.run_request(lambda *a:self.fail("network"),timeout=-1)
        self.assertEqual(self.ledger.status()["requests"],0)
    def test_unknown_cost_preserved(self):
        data=reply()
        del data["usage"]["cost"]
        result=self.run_request(lambda *a:(200,data))
        self.assertEqual(result.accounting_state,"uncertain")
        self.assertEqual(self.ledger.status()["micros"],30)
    def test_verified_zero(self):
        self.caps[("nous","a")]=Ceiling(20,0,True)
        data=reply()
        del data["usage"]["cost"]
        self.assertEqual(self.run_request(lambda *a:(200,data)).accounting_state,"settled")
    def test_overrun(self):
        self.run_request(lambda *a:(200,reply(0.00004)))
        self.assertTrue(self.ledger.status()["halted"])
        with self.assertRaises(BudgetDenied):
            self.run_request(lambda *a:self.fail("network"))
    def test_no_ceiling(self):
        with self.assertRaisesRegex(ProviderError,"unverified_ceiling"):
            self.run_request(lambda *a:self.fail("network"),ceilings={})
    def test_zero_requires_verification(self):
        with self.assertRaises(ValueError):
            Ceiling(20,0)


class TransportTests(unittest.TestCase):
    def test_no_arbitrary_endpoint(self):
        with self.assertRaises(ValueError):
            direct_transport("http://example.invalid",{},b"{}",1,100)
    def test_local_http(self):
        requests=[]
        class Handler(BaseHTTPRequestHandler):
            def log_message(self,*args):
                pass
            def do_POST(self):
                requests.append(self.path)
                self.rfile.read(int(self.headers["Content-Length"]))
                if self.path=="/redirect":
                    self.send_response(302)
                    self.send_header("Location","/unexpected")
                    self.end_headers()
                    return
                raw=json.dumps(reply()).encode()
                self.send_response(200)
                self.send_header("Content-Length",str(len(raw)))
                self.end_headers()
                self.wfile.write(raw)
        server=ThreadingHTTPServer(("127.0.0.1",0),Handler)
        thread=threading.Thread(target=server.serve_forever,daemon=True)
        thread.start()
        self.addCleanup(server.server_close)
        self.addCleanup(server.shutdown)
        url="http://127.0.0.1:"+str(server.server_port)
        with patch("intelligence_transport.ENDPOINTS",frozenset({url+"/ok",url+"/redirect"})):
            self.assertEqual(direct_transport(url+"/ok",{},b"{}",2,10000)[0],200)
            self.assertEqual(direct_transport(url+"/redirect",{},b"{}",2,10000),(302,{}))
            with self.assertRaises(ValueError):
                direct_transport(url+"/ok",{},b"{}",2,5)
        self.assertNotIn("/unexpected",requests)

if __name__=="__main__":
    unittest.main()
