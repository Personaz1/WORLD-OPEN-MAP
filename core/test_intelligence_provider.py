import unittest
import json
from intelligence_policy import Route
from intelligence_provider import complete, normalize, ProviderError


def response():
    return {"id": "test", "model": "actual", "choices": [
        {"message": {"role": "assistant", "content": "answer"}, "finish_reason": "stop"}]}


class ProviderTests(unittest.TestCase):
    def setUp(self):
        self.route = Route("nous", "chosen", True, True, "paid")
        self.sent = []
    def fake(self, *args):
        self.sent.append(args)
        return 200, response()
    def call(self, **kw):
        return complete(self.route, [{"role": "user", "content": "test"}],
                        **({"transport": self.fake, "authorized": True} | kw))
    def test_proxy(self):
        result = self.call(api_key="must-not-leak")
        url, headers, body, timeout, cap = self.sent[0]
        self.assertEqual(url, "http://127.0.0.1:8645/v1/chat/completions")
        self.assertEqual(headers["Authorization"], "Bearer sk-unused")
        self.assertEqual(json.loads(body)["model"], "chosen")
        self.assertEqual(result.model, "actual")
        self.assertIsNone(result.cost_usd)
    def test_router(self):
        self.route = Route("openrouter", "chosen", True, True, "paid")
        self.call(api_key="test-key")
        url, headers, body, _, _ = self.sent[0]
        self.assertTrue(url.startswith("https://openrouter.ai/"))
        self.assertEqual(headers["Authorization"], "Bearer test-key")
        self.assertFalse(json.loads(body)["provider"]["allow_fallbacks"])
    def test_denied(self):
        with self.assertRaisesRegex(ProviderError, "not_authorized"):
            self.call(authorized=False)
        self.assertEqual(self.sent, [])
    def test_errors(self):
        for status, kind in [(401,"auth_required"),(402,"quota_exhausted"),
                             (429,"rate_limited"),(503,"unavailable")]:
            with self.assertRaisesRegex(ProviderError, kind):
                normalize(status, {"secret": "never include"})
    def test_error_in_success(self):
        with self.assertRaisesRegex(ProviderError, "rate_limited"):
            normalize(200, {"error": {"code": 429}})
    def test_usage(self):
        body = response()
        body["usage"] = {"prompt_tokens": 10, "completion_tokens": 3, "cost": 0}
        self.assertEqual(normalize(200, body).cost_usd, 0)
        body["usage"]["prompt_tokens"] = -1
        with self.assertRaisesRegex(ProviderError, "malformed_response"):
            normalize(200, body)
    def test_calls(self):
        body = response()
        choice = body["choices"][0]
        choice["finish_reason"] = "tool_calls"
        choice["message"].update(content=None, tool_calls=[
            {"type": "function", "id": "a", "function": {"name": "lookup", "arguments": "{}"}}])
        self.assertEqual(normalize(200, body).tool_calls, (("a", "lookup", "{}"),))
        choice["message"]["tool_calls"][0]["function"]["arguments"] = "[]"
        with self.assertRaisesRegex(ProviderError, "malformed_response"):
            normalize(200, body)
    def test_timeout(self):
        def fail(*args):
            raise TimeoutError("sensitive info")
        with self.assertRaisesRegex(ProviderError, "^timeout$"):
            self.call(transport=fail)
    def test_malformed(self):
        for body in ({}, [], {"choices": []}):
            with self.assertRaisesRegex(ProviderError, "malformed_response"):
                normalize(200, body)
    def test_limits(self):
        with self.assertRaisesRegex(ProviderError, "invalid_request"):
            self.call(max_tokens=99999)
        self.assertEqual(self.sent, [])


if __name__ == "__main__":
    unittest.main()
