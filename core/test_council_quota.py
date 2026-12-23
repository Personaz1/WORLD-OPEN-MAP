import concurrent.futures
import tempfile
import unittest
from pathlib import Path

from council_quota import Quota, QuotaExceeded


class QuotaTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.path = Path(tmp.name) / "quota.db"
        self.now = 1735689590  # 2024-12-31 23:59:50 UTC
        self.q = Quota(self.path, clock=lambda: self.now)

    def test_calendar_month_is_independent_of_rolling_limits(self):
        start = self.now
        self.q.reserve("a", {}, tokens=9)
        with self.assertRaises(QuotaExceeded) as err:
            self.q.reserve("a", {"month_tokens": 10}, tokens=2)
        self.assertEqual(err.exception.retry_at, start + 10)
        self.now += 10
        self.q.reserve("a", {"month_tokens": 10}, tokens=2)
        self.assertEqual(self.q.usage("a"), dict(rpm=2, rpd=2, tpm=11, tpd=11,
                                                 month_tokens=2, blocked_until=0))
        for key, cap, window in [("rpm", 2, 60), ("rpd", 2, 86400),
                                 ("tpm", 11, 60), ("tpd", 11, 86400)]:
            with self.assertRaises(QuotaExceeded) as err:
                self.q.reserve("a", {key: cap}, tokens=1)
            self.assertEqual(err.exception.retry_at, start + window)
        self.now = start + 60
        self.assertEqual(self.q.usage("a")["tpm"], 2)
        self.now = start + 86400
        self.assertEqual(self.q.usage("a")["rpd"], 1)

    def test_settlement_and_cooldown_survive_reopen(self):
        first = self.q.reserve("a", {}, 20)
        self.q.reserve("a", {}, 12)  # unknown outcome
        self.q.settle(first, 4)
        with self.assertRaises(ValueError):
            self.q.settle(first, 0)
        self.q.cooldown("a", 30)
        q = Quota(self.path, clock=lambda: self.now)
        q.cooldown("a", 5)
        self.assertEqual(q.usage("a")["tpd"], 16)
        with self.assertRaises(QuotaExceeded) as err:
            q.reserve("a", {})
        self.assertEqual(err.exception.retry_at, self.now + 30)
        q.reserve("b", {})
        self.now += 30
        q.reserve("a", {})
        self.now -= 1
        with self.assertRaises(QuotaExceeded):
            q.reserve("a", {})

    def test_atomic_limit(self):
        def attempt(_):
            try:
                self.q.reserve("shared", {"rpm": 2})
                return True
            except QuotaExceeded:
                return False
        with concurrent.futures.ThreadPoolExecutor(5) as pool:
            self.assertEqual(sum(pool.map(attempt, range(10))), 2)
        self.assertEqual(self.q.usage("shared")["rpm"], 2)

    def test_invalid_limits_do_not_disable_checks(self):
        for bad in [{"rpm": 0}, {"tpd": True}, {"rpmm": 1}, {"tpm": 1.5}]:
            with self.assertRaises(ValueError):
                self.q.reserve("a", bad)
