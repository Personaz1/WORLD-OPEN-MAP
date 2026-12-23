"""One persistent, pausable, round-robin investigation queue per installation."""
import json
import logging
from contextlib import contextmanager, closing
from pathlib import Path
import sqlite3
import threading
import time

from council_clients import Clients, LOCAL_MODEL
from council_quota import Quota, QuotaExceeded
from country_research import investigate
from evidence_context import canonical


class Paused(Exception):
    pass


class Automation:
    def __init__(self, council, enabled=False):
        self.council = council
        self.path = Path(council.database)
        self.wake = threading.Event()
        self.quota = Quota(self.path)
        self.clients = Clients(self.quota, self.path.parent, self.check)
        with self.db() as db:
            db.executescript("""
                CREATE TABLE IF NOT EXISTS cq_worker(
                    id INTEGER PRIMARY KEY CHECK(id=1), enabled INTEGER, next_at REAL,
                    active TEXT, expires REAL, last_error TEXT, generation INTEGER);
                CREATE TABLE IF NOT EXISTS cq_jobs(
                    code TEXT PRIMARY KEY, position INTEGER, last_run REAL DEFAULT 0,
                    priority REAL DEFAULT 0, failures INTEGER DEFAULT 0);
                CREATE TABLE IF NOT EXISTS cq_steps(
                    code TEXT, stage TEXT, body TEXT, created REAL, provider TEXT, PRIMARY KEY(code,stage));
                CREATE TABLE IF NOT EXISTS cq_observations(
                    id TEXT PRIMARY KEY, code TEXT, indicator TEXT, year INTEGER, body TEXT);
                CREATE INDEX IF NOT EXISTS cq_lookup ON cq_observations(code,indicator,year);
                CREATE TABLE IF NOT EXISTS cq_reports(
                    id INTEGER PRIMARY KEY, code TEXT, peer TEXT, topic TEXT, body TEXT);
                CREATE INDEX IF NOT EXISTS cq_owner ON cq_reports(code,id);
                CREATE INDEX IF NOT EXISTS cq_peer ON cq_reports(peer,id);
            """)
            db.execute("INSERT OR IGNORE INTO cq_worker VALUES (1,?,0,NULL,0,NULL,0)", (int(enabled),))
            order = dict.fromkeys(["ESP", "PRT", "FRA", "ITA", "DEU", *sorted(council.agents)])
            db.executemany("INSERT OR IGNORE INTO cq_jobs(code,position) VALUES(?,?)",
                           [(c, i) for i, c in enumerate(order) if c in council.agents])

    @contextmanager
    def db(self):
        with closing(sqlite3.connect(self.path, timeout=10)) as db, db:
            db.row_factory = sqlite3.Row
            yield db

    def check(self):
        with self.db() as db:
            if not db.execute("SELECT enabled FROM cq_worker").fetchone()[0]:
                raise Paused()

    def control(self, data):
        if not isinstance(data, dict) or data.get("code") not in self.council.agents:
            raise ValueError("Invalid territory")
        action = data.get("action")
        with self.db() as db:
            if action == "enqueue":
                db.execute("UPDATE cq_jobs SET priority=? WHERE code=?", (time.time(), data["code"]))
                db.execute("UPDATE cq_worker SET next_at=0 WHERE active IS NULL")
            elif action == "pause":
                db.execute("UPDATE cq_worker SET enabled=0")
            elif action == "resume":
                db.execute("UPDATE cq_worker SET enabled=1,next_at=0 WHERE enabled=0")
            else:
                raise ValueError("Unknown command")
        self.wake.set()
        return {"ok": True}

    def reports(self, code, limit=12):
        if code not in self.council.agents:
            raise ValueError("Unknown territory")
        with self.db() as db:
            rows = db.execute("SELECT id,body FROM cq_reports WHERE code=? OR peer=? ORDER BY id DESC LIMIT ?",
                              (code, code, limit))
            return [dict(json.loads(row["body"]), id=row["id"]) for row in rows]

    def _index(self, db, report):
        for row in report["observations"] + report["peer_observations"]:
            db.execute("INSERT OR IGNORE INTO cq_observations VALUES (?,?,?,?,?)",
                       (row["id"], row["code"], row["indicator"], row["year"], canonical(row)))

    def status(self, code):
        with self.db() as db:
            info = dict(db.execute("SELECT * FROM cq_worker").fetchone())
            covered = [r[0] for r in db.execute("SELECT DISTINCT code FROM cq_reports")]
            mapped = dict(db.execute("SELECT code,COUNT(*) FROM cq_observations GROUP BY code"))
            completed = len(covered)
        return dict(enabled=bool(info["enabled"]), mapped=mapped, covered=covered, completed=completed, total=len(self.council.agents),
                    active=info["active"], next_at=None if info["active"] else int(info["next_at"] or time.time()),
                    last_error=info["last_error"], provider=self.clients.provider,
                    interval_minutes=self.clients.interval, limits=self.clients.limits,
                    reports=self.reports(code), usage={k:self.quota.usage(k) for k in self.clients.limits})

    def _claim(self):
        now = time.time()
        with self.db() as db:
            db.execute("BEGIN IMMEDIATE")
            row = db.execute("SELECT * FROM cq_worker").fetchone()
            if not row["enabled"] or row["next_at"] > now or row["expires"] > now:
                return None
            code = db.execute("""SELECT code FROM cq_jobs ORDER BY priority=0,priority,
                                 last_run,position LIMIT 1""").fetchone()[0]
            db.execute("UPDATE cq_worker SET active=?,expires=?,generation=generation+1",
                       (code, now+900))
            db.execute("UPDATE cq_jobs SET priority=0 WHERE code=?", (code,))
            return code, row["generation"]+1

    def _finish(self, code, generation, report=None, error=None, retry_at=0):
        now = time.time()
        with self.db() as db:
            db.execute("BEGIN IMMEDIATE")
            worker = db.execute("SELECT active,generation FROM cq_worker").fetchone()
            if tuple(worker) != (code, generation):
                return
            if report:
                db.execute("DELETE FROM cq_steps WHERE code=?", (code,))
                self._index(db, report)
                db.execute("INSERT INTO cq_reports(code,peer,topic,body) VALUES(?,?,?,?)",
                           (code, report["peer"], report["indicator"], canonical(report)))
            if retry_at:
                db.execute("UPDATE cq_jobs SET priority=? WHERE code=?", (now, code))
            else:
                db.execute("UPDATE cq_jobs SET last_run=?,failures=CASE WHEN ? THEN failures+1 ELSE 0 END WHERE code=?",
                           (now, bool(error), code))
            queued = db.execute("SELECT 1 FROM cq_jobs WHERE priority>0 LIMIT 1").fetchone()
            delay = 15 if queued else self.clients.interval*60
            db.execute("UPDATE cq_worker SET active=NULL,expires=0,next_at=?,last_error=?",
                       (max(now+delay, retry_at), error))

    def _checkpoint(self, code, generation, stage, task):
        self.check()
        with self.db() as db:
            if stage == "plan":
                stale = db.execute("SELECT 1 FROM cq_steps WHERE code=? AND (created<? OR provider!=?)",
                                   (code, time.time()-604800, self.clients.provider)).fetchone()
                if stale:
                    db.execute("DELETE FROM cq_steps WHERE code=?", (code,))
            saved = db.execute("SELECT body FROM cq_steps WHERE code=? AND stage=?", (code, stage)).fetchone()
            if saved:
                return json.loads(saved[0])
        value = task()
        with self.db() as db:
            db.execute("""INSERT OR REPLACE INTO cq_steps
                       SELECT ?,?,?,?,? FROM cq_worker WHERE active=? AND generation=?""",
                       (code, stage, canonical(value), time.time(), self.clients.provider, code, generation))
        return value

    def run_one(self):
        job = self._claim()
        if not job:
            return False
        code, generation = job
        try:
            with self.db() as db:
                recent = [row[0] for row in db.execute(
                    "SELECT topic FROM cq_reports WHERE code=? ORDER BY id DESC LIMIT 11", (code,))]
            previous = next((r for r in self.reports(code) if r["code"] == code), None)
            revisit = previous if (previous and self.clients.provider == "ollama"
                                    and previous["model"] != LOCAL_MODEL) else None
            result = investigate(self.council, self.clients, code, recent, revisit,
                                 step=lambda name, task: self._checkpoint(code, generation, name, task))
            self._finish(code, generation, report=result)
        except QuotaExceeded as exc:
            self._finish(code, generation, error="quota", retry_at=exc.retry_at+1)
        except Paused:
            self._finish(code, generation, retry_at=time.time())
        except Exception as exc:
            # Never log model input, credentials, external text or raw provider errors.
            logging.warning("Territory %s deferred (%s)", code, type(exc).__name__)
            self._finish(code, generation, error=type(exc).__name__)
        return True

    def start(self):
        def loop():
            while True:
                try:
                    self.run_one()
                except sqlite3.Error:
                    logging.warning("Council database unavailable")
                self.wake.wait(10)
                self.wake.clear()
        threading.Thread(target=loop, name="country-council", daemon=True).start()
