"""Persistent fail-closed inference budget. Integer USD micros; UTC windows."""
from dataclasses import dataclass
from datetime import datetime, timezone
from contextlib import contextmanager
import sqlite3
import uuid


class BudgetDenied(Exception):
    pass


def _count(value):
    if type(value) is not int or not 0 <= value <= 10**12:
        raise ValueError("invalid bounded integer")
    return value


@dataclass(frozen=True)
class Limits:
    daily_requests: int
    monthly_tokens: int
    monthly_micros: int
    concurrent: int = 3

    def __post_init__(self):
        for value in (self.daily_requests, self.monthly_tokens,
                      self.monthly_micros, self.concurrent):
            _count(value)


class Ledger:
    """One local SQLite file shared across workers; same policy for all callers.
    Reservation charges its original UTC day/month even if settled later.
    Crashed or uncertain attempts retain their full reservation until review.
    No credentials, prompts or raw provider responses are stored.
    """
    def __init__(self, path, limits, clock=None):
        self.path = str(path)
        if self.path == ":memory:":
            raise ValueError("persistent path required")
        self.limits = limits
        self.clock = clock or (lambda: datetime.now(timezone.utc))
        with self._transaction() as db:
            db.execute("""CREATE TABLE IF NOT EXISTS inference_attempts (
                id TEXT PRIMARY KEY, day TEXT NOT NULL, month TEXT NOT NULL,
                reserved_tokens INTEGER NOT NULL, reserved_micros INTEGER NOT NULL,
                charged_tokens INTEGER NOT NULL, charged_micros INTEGER NOT NULL,
                state TEXT NOT NULL CHECK(state IN ('reserved','sent','settled','uncertain','cancelled')),
                overrun INTEGER NOT NULL DEFAULT 0
            )""")
            db.execute("""CREATE TABLE IF NOT EXISTS inference_budget_halt (
                singleton INTEGER PRIMARY KEY CHECK(singleton=1), reason TEXT NOT NULL
            )""")

    @contextmanager
    def _transaction(self):
        db = sqlite3.connect(self.path, timeout=5, isolation_level=None)
        try:
            db.execute("BEGIN IMMEDIATE")
            yield db
            db.commit()
        except BaseException:
            db.rollback()
            raise
        finally:
            db.close()

    def _period(self):
        now = self.clock()
        if now.tzinfo is None or now.utcoffset() is None:
            raise ValueError("aware clock required")
        day = now.astimezone(timezone.utc).date().isoformat()
        return day, day[:7]

    def _usage(self, db, day, month):
        row = db.execute("""SELECT
            COALESCE(SUM(CASE WHEN day=? THEN 1 ELSE 0 END),0),
            COALESCE(SUM(CASE WHEN month=? THEN charged_tokens ELSE 0 END),0),
            COALESCE(SUM(CASE WHEN month=? THEN charged_micros ELSE 0 END),0),
            COALESCE(SUM(CASE WHEN state IN ('reserved','sent','uncertain') THEN 1 ELSE 0 END),0)
            FROM inference_attempts WHERE state!='cancelled'""", (day, month, month)).fetchone()
        return dict(zip(("requests", "tokens", "micros", "outstanding"), row))

    def status(self):
        with self._transaction() as db:
            usage = self._usage(db, *self._period())
            halt = db.execute("SELECT reason FROM inference_budget_halt").fetchone()
            return dict(usage, halted=halt is not None, halt_reason=halt[0] if halt else None)

    def reserve(self, tokens, micros):
        tokens, micros = _count(tokens), _count(micros)
        if tokens == 0:
            raise ValueError("positive token ceiling required")
        with self._transaction() as db:
            day, month = self._period()
            if db.execute("SELECT 1 FROM inference_budget_halt").fetchone():
                raise BudgetDenied("budget_halted")
            u = self._usage(db, day, month)
            if u["requests"] >= self.limits.daily_requests:
                raise BudgetDenied("daily_requests")
            if u["tokens"] + tokens > self.limits.monthly_tokens:
                raise BudgetDenied("monthly_tokens")
            if u["micros"] + micros > self.limits.monthly_micros:
                raise BudgetDenied("monthly_cost")
            if u["outstanding"] >= self.limits.concurrent:
                raise BudgetDenied("concurrency")
            rid = uuid.uuid4().hex
            db.execute("INSERT INTO inference_attempts VALUES (?,?,?,?,?,?,?,'reserved',0)",
                       (rid, day, month, tokens, micros, tokens, micros))
            return rid

    def mark_sent(self, rid):
        """One irreversible dispatch claim; never retry the same reservation."""
        with self._transaction() as db:
            if db.execute("SELECT 1 FROM inference_budget_halt").fetchone():
                raise BudgetDenied("budget_halted")
            row = db.execute("SELECT day,state FROM inference_attempts WHERE id=?", (rid,)).fetchone()
            if row is None or row[1] != "reserved" or row[0] != self._period()[0]:
                raise BudgetDenied("invalid_or_expired_reservation")
            db.execute("UPDATE inference_attempts SET state='sent' WHERE id=?", (rid,))

    def cancel(self, rid):
        """Only for definitely undispatched reservations, never after mark_sent."""
        with self._transaction() as db:
            changed = db.execute("""UPDATE inference_attempts SET state='cancelled',
                charged_tokens=0, charged_micros=0 WHERE id=? AND state='reserved'""", (rid,))
            if changed.rowcount != 1:
                raise BudgetDenied("cannot_cancel")

    def settle(self, rid, *, actual_tokens=None, actual_micros=None):
        """Only verified actuals can release reserves. Missing usage stays uncertain.
        An overrun is recorded at actual cost and halts all future dispatches.
        A later verified reconciliation of an uncertain attempt is permitted.
        """
        for value in (actual_tokens, actual_micros):
            if value is not None:
                _count(value)
        with self._transaction() as db:
            row = db.execute("""SELECT reserved_tokens,reserved_micros,state,
                charged_tokens,charged_micros,overrun FROM inference_attempts WHERE id=?""", (rid,)).fetchone()
            if row is None or row[2] not in ("sent", "uncertain"):
                raise BudgetDenied("cannot_settle")
            rt, rm, _, ct, cm, prior_overrun = row
            t = max(rt, ct) if actual_tokens is None else actual_tokens
            m = max(rm, cm) if actual_micros is None else actual_micros
            overrun = bool(prior_overrun or t > rt or m > rm)
            state = "settled" if actual_tokens is not None and actual_micros is not None else "uncertain"
            db.execute("""UPDATE inference_attempts SET charged_tokens=?, charged_micros=?,
                state=?, overrun=? WHERE id=?""", (t, m, state, int(overrun), rid))
            if overrun:
                db.execute("INSERT OR IGNORE INTO inference_budget_halt VALUES (1,'reservation_overrun')")
            return state
