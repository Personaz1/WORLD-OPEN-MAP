"""Atomic local reservations. Minute/day quotas roll; months use UTC.

Charge a request before dispatch. Failed or uncertain calls retain their entire
reservation. Only settle when the provider reports a definitive token count.
"""
from contextlib import contextmanager
from datetime import datetime, timezone
import math
import sqlite3
import time
import uuid


class QuotaExceeded(Exception):
    def __init__(self, reason, retry_at):
        super().__init__(reason)
        self.retry_at = retry_at


_WINDOWS = {"rpm": 60, "tpm": 60, "rpd": 86400, "tpd": 86400, "month_tokens": None}


def _count(n, minimum=0):
    if type(n) is not int or not minimum <= n <= 2**63 - 1:
        raise ValueError("invalid quota count")


class Quota:
    def __init__(self, path, clock=None):
        self.path = str(path)
        if self.path in ("", ":memory:"):
            raise ValueError("persistent path required")
        self.clock = clock or time.time
        with self._transaction() as db:
            db.execute("""CREATE TABLE IF NOT EXISTS cq_usage (
                id TEXT PRIMARY KEY, scope TEXT NOT NULL, ts REAL NOT NULL,
                tokens INTEGER NOT NULL, settled INTEGER NOT NULL DEFAULT 0)""")
            db.execute("CREATE INDEX IF NOT EXISTS cq_window ON cq_usage(scope,ts)")
            db.execute("""CREATE TABLE IF NOT EXISTS cq_state (
                scope TEXT PRIMARY KEY, last_seen REAL NOT NULL, blocked REAL NOT NULL)""")

    @contextmanager
    def _transaction(self):
        db = sqlite3.connect(self.path, timeout=10)
        try:
            with db:
                db.execute("BEGIN IMMEDIATE")
                yield db
        finally:
            db.close()

    def _state(self, db, scope):
        if not isinstance(scope, str) or not scope.strip():
            raise ValueError("invalid quota scope")
        now = self.clock()
        if isinstance(now, datetime):
            if now.utcoffset() is None:
                raise ValueError("timezone required")
            now = now.timestamp()
        if not math.isfinite(now) or now < 0:
            raise ValueError("invalid clock")
        last, blocked = db.execute(
            "SELECT last_seen,blocked FROM cq_state WHERE scope=?", (scope,)
        ).fetchone() or (0, 0)
        if now < last:
            raise QuotaExceeded("clock moved backwards", last)
        if blocked <= now:
            blocked = 0
        db.execute("INSERT OR REPLACE INTO cq_state VALUES (?,?,?)", (scope, now, blocked))
        return now, blocked

    @staticmethod
    def _totals(db, scope, now):
        start = datetime.fromtimestamp(now, timezone.utc).replace(
            day=1, hour=0, minute=0, second=0, microsecond=0)
        end = start.replace(year=start.year + (start.month == 12), month=start.month % 12 + 1)
        totals = {}
        for seconds, requests, tokens in [(60, "rpm", "tpm"), (86400, "rpd", "tpd")]:
            totals[requests], totals[tokens] = db.execute(
                "SELECT COUNT(*),COALESCE(SUM(tokens),0) FROM cq_usage WHERE scope=? AND ts>?",
                (scope, now - seconds)).fetchone()
        totals["month_tokens"] = db.execute(
            "SELECT COALESCE(SUM(tokens),0) FROM cq_usage WHERE scope=? AND ts>=?",
            (scope, start.timestamp())).fetchone()[0]
        return totals, end.timestamp()

    def usage(self, scope):
        with self._transaction() as db:
            now, blocked = self._state(db, scope)
            totals, _ = self._totals(db, scope, now)
            return dict(totals, blocked_until=blocked)

    def reserve(self, scope, limits, tokens=0):
        _count(tokens)
        if not isinstance(limits, dict) or limits.keys() - _WINDOWS.keys():
            raise ValueError("invalid quota limits")
        for cap in limits.values():
            _count(cap, 1)
        with self._transaction() as db:
            now, blocked = self._state(db, scope)
            totals, next_month = self._totals(db, scope, now)
            violations = {}
            if blocked:
                violations["cooldown"] = blocked
            for key, cap in limits.items():
                requests = key in ("rpm", "rpd")
                charge = 1 if requests else tokens
                excess = totals[key] + charge - cap
                if excess <= 0:
                    continue
                seconds = _WINDOWS[key]
                if not seconds:
                    violations[key] = next_month
                    continue
                # Earliest instant at which enough reservations have expired.
                for ts, used in db.execute(
                    "SELECT ts,tokens FROM cq_usage WHERE scope=? AND ts>? ORDER BY ts",
                    (scope, now - seconds)):
                    excess -= 1 if requests else used
                    if excess <= 0:
                        violations[key] = ts + seconds
                        break
                else:
                    violations[key] = now + seconds
            if not violations:
                rid = uuid.uuid4().hex
                db.execute("INSERT INTO cq_usage(id,scope,ts,tokens) VALUES(?,?,?,?)",
                           (rid, scope, now, tokens))
                return rid
        raise QuotaExceeded("quota exceeded: " + ", ".join(violations), max(violations.values()))

    def cooldown(self, scope, seconds):
        if type(seconds) not in (int, float) or not math.isfinite(seconds) or seconds < 0:
            raise ValueError("invalid cooldown")
        with self._transaction() as db:
            now, blocked = self._state(db, scope)
            db.execute("UPDATE cq_state SET blocked=? WHERE scope=?",
                       (max(blocked, now + seconds), scope))

    def settle(self, reservation_id, actual_tokens):
        _count(actual_tokens)
        with self._transaction() as db:
            result = db.execute(
                "UPDATE cq_usage SET tokens=?, settled=1 WHERE id=? AND settled=0",
                (actual_tokens, reservation_id))
            if result.rowcount != 1:
                raise ValueError("unknown or settled reservation")
