import tempfile
import unittest
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from pathlib import Path
from intelligence_budget import Ledger, Limits, BudgetDenied


class LedgerTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.path = Path(self.tmp.name) / "budget.sqlite"
        self.now = datetime(2026, 12, 31, 23, 59, tzinfo=timezone.utc)
        self.limits = Limits(2, 100, 100, 2)
        self.ledger = Ledger(self.path, self.limits, lambda: self.now)

    def test_persistent_and_atomic(self):
        def attempt(_):
            try:
                return Ledger(self.path, self.limits, lambda: self.now).reserve(40, 40)
            except BudgetDenied:
                return None
        with ThreadPoolExecutor(max_workers=8) as pool:
            accepted = list(filter(None, pool.map(attempt, range(16))))
        self.assertEqual(len(accepted), 2)
        self.assertEqual(len(set(accepted)), 2)
        self.assertEqual(self.ledger.status()["micros"], 80)

    def test_limits(self):
        for t, m, reason in [(101, 0, "monthly_tokens"), (1, 101, "monthly_cost")]:
            with self.assertRaisesRegex(BudgetDenied, reason):
                self.ledger.reserve(t, m)
        self.assertEqual(self.ledger.status()["requests"], 0)

    def test_cancel_before_dispatch_only(self):
        r = self.ledger.reserve(50, 50)
        self.ledger.cancel(r)
        self.assertEqual(self.ledger.status()["tokens"], 0)
        r = self.ledger.reserve(50, 50)
        self.ledger.mark_sent(r)
        with self.assertRaises(BudgetDenied):
            self.ledger.cancel(r)
        with self.assertRaises(BudgetDenied):
            self.ledger.mark_sent(r)

    def test_reconcile(self):
        r = self.ledger.reserve(50, 50)
        self.ledger.mark_sent(r)
        self.assertEqual(self.ledger.settle(r, actual_tokens=20, actual_micros=10), "settled")
        self.assertEqual(self.ledger.status()["micros"], 10)
        self.assertEqual(self.ledger.status()["outstanding"], 0)
        with self.assertRaises(BudgetDenied):
            self.ledger.settle(r, actual_tokens=0, actual_micros=0)

    def test_unknown_kept_and_reconciled(self):
        r = self.ledger.reserve(50, 50)
        self.ledger.mark_sent(r)
        self.assertEqual(self.ledger.settle(r), "uncertain")
        self.assertEqual(self.ledger.status()["micros"], 50)
        self.assertEqual(self.ledger.status()["outstanding"], 1)
        self.ledger.settle(r, actual_tokens=30, actual_micros=20)
        self.assertEqual(self.ledger.status()["micros"], 20)

    def test_overrun_halt(self):
        r = self.ledger.reserve(10, 10)
        second = self.ledger.reserve(10, 10)
        self.ledger.mark_sent(r)
        self.ledger.settle(r, actual_tokens=11, actual_micros=9)
        self.assertTrue(self.ledger.status()["halted"])
        with self.assertRaisesRegex(BudgetDenied, "budget_halted"):
            self.ledger.mark_sent(second)
        self.ledger.cancel(second)
        self.now = datetime(2027, 1, 1, tzinfo=timezone.utc)
        with self.assertRaisesRegex(BudgetDenied, "budget_halted"):
            self.ledger.reserve(1, 1)

    def test_utc_rollover(self):
        r = self.ledger.reserve(100, 100)
        self.ledger.mark_sent(r)
        self.now = datetime(2027, 1, 1, tzinfo=timezone.utc)
        self.assertEqual(self.ledger.status()["tokens"], 0)
        self.assertEqual(self.ledger.status()["outstanding"], 1)
        self.ledger.settle(r, actual_tokens=50, actual_micros=50)
        self.assertEqual(self.ledger.status()["micros"], 0)

    def test_stale_reservation(self):
        r = self.ledger.reserve(50, 50)
        self.now = datetime(2027, 1, 1, tzinfo=timezone.utc)
        with self.assertRaisesRegex(BudgetDenied, "expired"):
            self.ledger.mark_sent(r)
        self.ledger.cancel(r)

    def test_daily_count_after_settlement(self):
        for _ in range(2):
            r = self.ledger.reserve(10, 10)
            self.ledger.mark_sent(r)
            self.ledger.settle(r, actual_tokens=0, actual_micros=0)
        with self.assertRaisesRegex(BudgetDenied, "daily_requests"):
            self.ledger.reserve(1, 0)

    def test_concurrency_across_periods(self):
        for _ in range(2):
            self.ledger.mark_sent(self.ledger.reserve(10, 10))
        self.now = datetime(2027, 1, 1, tzinfo=timezone.utc)
        with self.assertRaisesRegex(BudgetDenied, "concurrency"):
            self.ledger.reserve(1, 0)

    def test_invalid_inputs(self):
        for t in (True, -1, 0, 1.5):
            with self.assertRaises(ValueError):
                self.ledger.reserve(t, 0)
        with self.assertRaises(ValueError):
            Limits(1, -1, 1)

if __name__ == "__main__":
    unittest.main()
