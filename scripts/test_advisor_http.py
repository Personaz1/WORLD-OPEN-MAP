"""Local HTTP advisor integration, using mock inference and actual packaged data."""
import http.client
from http.server import ThreadingHTTPServer
import json
from pathlib import Path
import sys
import tempfile
import threading
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "core"))
from intelligence_advisor import runtime_model
from intelligence_budget import Ledger, Limits
from intelligence_policy import Policy, Route
from intelligence_runtime import Ceiling
from intelligence_service import AdvisorService, configured_service
from serve_atlas import handler, preflight


class AdvisorHTTP(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.ledger = Ledger(Path(tmp.name) / "budget.db", Limits(10, 10000, 1000, 3))
        self.calls = 0
        self.route = Route("nous", "mock", True, True, "paid")
        self.request_data = {"code": "ESP", "year": 2025, "role": "population", "question": "Population?"}

    def model_response(self, url, headers, payload, *_):
        self.calls += 1
        req = json.loads(payload)
        if req["messages"][-1]["role"] == "user":
            args = {"codes": ["ESP"], "metric": "population", "first": 2025, "last": 2025}
            message = {"role": "assistant", "content": None, "tool_calls": [
                {"id": "test1", "type": "function", "function": {"name": "compare_series", "arguments": json.dumps(args)}}]}
            finish = "tool_calls"
        else:
            result = json.loads(req["messages"][-1]["content"])
            eid = result["series"][0]["points"][0]["evidence_id"]
            message = {"role": "assistant", "content": json.dumps({"evidence_ids": [eid], "analysis": "Mock interpretation", "limitations": "Reference territory"})}
            finish = "stop"
        return 200, {"model": "mock", "choices": [{"message": message, "finish_reason": finish}],
                     "usage": {"prompt_tokens": 10, "completion_tokens": 10, "cost": 0.00001}}

    def start(self, enabled=True):
        model = runtime_model(Policy(True, True), self.route, None, ledger=self.ledger,
                              ceilings={("nous", "mock"): Ceiling(1000, 100)}, max_tokens=100,
                              transport=self.model_response)
        service = AdvisorService(model, "nous") if enabled else None
        root = preflight(Path(__file__).resolve().parents[1])
        self.server = ThreadingHTTPServer(("127.0.0.1", 0), handler(root, service))
        self.thread = threading.Thread(target=self.server.serve_forever, daemon=True)
        self.thread.start()
        self.addCleanup(self.close_server)

    def close_server(self):
        self.server.shutdown()
        self.server.server_close()
        self.thread.join()

    def request(self, path, method="GET", data=None, headers=None, raw=None):
        host = f"127.0.0.1:{self.server.server_port}"
        h = {"Origin": "http://" + host, "X-Civilization-Advisor": "1", "Content-Type": "application/json"}
        h.update(headers or {})
        body = raw if raw is not None else json.dumps(data).encode() if data is not None else None
        conn = http.client.HTTPConnection("127.0.0.1", self.server.server_port, timeout=30)
        try:
            conn.request(method, path, body=body, headers=h)
            response = conn.getresponse()
            return response.status, json.loads(response.read())
        finally:
            conn.close()

    def test_disabled_default(self):
        self.start(False)
        self.assertEqual(self.request("/api/advisor/status")[1]["enabled"], False)
        self.assertEqual(self.request("/api/advisor/ask", "POST", self.request_data)[0], 503)
        self.assertEqual(self.calls, 0)
        self.assertIsNone(configured_service({}))

    def test_explicit_config_fails_closed(self):
        with self.assertRaises(ValueError):
            configured_service({"CIV_LLM_ENABLED": "true"})

    def test_free_only_config(self):
        env = {
            "CIV_LLM_ENABLED": "true", "CIV_LLM_CEILINGS_VERIFIED": "true",
            "CIV_LLM_PROVIDER": "openrouter", "CIV_LLM_MODEL": "openrouter/free",
            "OPENROUTER_API_KEY": "mock-not-a-real-key",
            "CIV_LLM_REQUEST_TOKENS": "2000", "CIV_LLM_REQUEST_MICROS": "0",
            "CIV_LLM_VERIFIED_ZERO_MARGINAL": "true",
            "CIV_LLM_DAILY_REQUEST_LIMIT": "4", "CIV_LLM_MONTHLY_TOKEN_LIMIT": "20000",
            "CIV_LLM_MONTHLY_MICROS": "0", "CIV_LLM_MAX_OUTPUT_TOKENS": "256",
            "CIV_LLM_LEDGER": str(Path(self.ledger.path).parent / "free.db"),
        }
        self.assertEqual(configured_service(env).status()["provider"], "openrouter")
        for model in ("openrouter/auto", "some/paid-model"):
            with self.assertRaises(ValueError):
                configured_service({**env, "CIV_LLM_MODEL": model})
        with self.assertRaises(ValueError):
            configured_service({**env, "CIV_LLM_VERIFIED_ZERO_MARGINAL": "false"})
        with self.assertRaises(ValueError):
            configured_service({**env, "OPENROUTER_API_KEY": ""})

    def test_same_origin_and_input_guards(self):
        self.start()
        for headers in [{"Origin": "https://evil.invalid"}, {"Host": "evil.invalid"},
                        {"X-Civilization-Advisor": "0"}, {"Sec-Fetch-Site": "cross-site"}]:
            self.assertEqual(self.request("/api/advisor/ask", "POST", self.request_data, headers)[0], 403)
        for data in [{**self.request_data, "year": 2026}, {**self.request_data, "role": []},
                     {**self.request_data, "model": "arbitrary"}, {**self.request_data, "question": ""}]:
            self.assertEqual(self.request("/api/advisor/ask", "POST", data)[0], 400)
        self.assertEqual(self.request("/api/advisor/ask", "POST", raw=b'{"code":"ESP","code":"IND"}')[0], 400)
        self.assertEqual(self.calls, 0)

    def test_http_real_data_mock_model(self):
        self.start()
        self.assertEqual(self.request("/api/advisor/status")[1], {"enabled": True, "provider": "nous", "scope": "packaged_reference"})
        status, report = self.request("/api/advisor/ask", "POST", self.request_data)
        self.assertEqual(status, 200)
        self.assertEqual(report["evidence"][0]["value"], 49355143)
        self.assertEqual(report["analysis_status"], "unverified_model_interpretation")
        self.assertEqual(self.calls, 2)
        self.assertEqual(self.ledger.status()["micros"], 20)


if __name__ == "__main__":
    unittest.main()
