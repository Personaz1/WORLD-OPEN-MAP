import unittest
from intelligence_policy import Policy, Route, select_route


class RouteTests(unittest.TestCase):
    def setUp(self):
        self.nous = Route("nous", "explicit-model", True, True, "paid")
        self.router = Route("openrouter", "explicit-other", True, True, "free")
        self.policy = Policy(True, True, True)
        self.previous = ((self.nous.provider, self.nous.model),)

    def pick(self, **kwargs):
        return select_route(self.policy, self.nous, self.router,
                            **({"budget_reserved": True} | kwargs))

    def test_disabled(self):
        self.assertIsNone(select_route(Policy(), self.nous, budget_reserved=True))

    def test_no_reservation(self):
        self.assertIsNone(self.pick(budget_reserved=False))

    def test_primary(self):
        self.assertEqual(self.pick(needs_tools=True), self.nous)

    def test_paid_not_authorized(self):
        self.assertIsNone(select_route(Policy(True), self.nous, self.router,
                                       budget_reserved=True))

    def test_unknown_cost(self):
        self.assertIsNone(select_route(self.policy, Route("nous", "x", True),
                                       budget_reserved=True))

    def test_fallback_transient(self):
        for error in ("rate_limited", "unavailable", "timeout"):
            self.assertEqual(self.pick(attempted=self.previous, last_error=error), self.router)

    def test_no_fallback_auth_or_quota(self):
        for error in ("auth_required", "quota_exhausted", "invalid_request", None):
            self.assertIsNone(self.pick(attempted=self.previous, last_error=error))

    def test_no_repeat(self):
        self.assertIsNone(select_route(self.policy, self.nous, self.nous,
                                       attempted=self.previous, last_error="timeout", budget_reserved=True))

    def test_attempt_cap(self):
        self.assertIsNone(self.pick(attempted=self.previous + (("openrouter", "explicit-other"),),
                                    last_error="timeout"))

    def test_missing_tools(self):
        self.assertIsNone(select_route(self.policy, Route("nous", "x", True, False, "free"),
                                       needs_tools=True, budget_reserved=True))

    def test_unconfigured(self):
        self.assertIsNone(select_route(self.policy, Route("nous", "x", cost="free"),
                                       budget_reserved=True))

    def test_invalid_provider_and_model(self):
        for provider, model in (("arbitrary", "x"), ("nous", " ")):
            with self.assertRaises(ValueError):
                Route(provider, model)


if __name__ == "__main__":
    unittest.main()
