"""Local territory advisors. Shared read-only evidence, separate append-only journals."""
import json
import sqlite3
from contextlib import closing
from datetime import datetime, timezone
from functools import lru_cache
from pathlib import Path
from threading import BoundedSemaphore
from urllib.parse import urlsplit

from country_brief import TOPICS, brief
from evidence_context import canonical
from local_council_model import available_model, deliberate

MANDATE = Path(__file__).with_name("country_mandate.md").read_text(encoding="utf-8")
# Working territory identifiers only. No observation is borrowed from a parent.
EXTRA = {
    "TWN": ("Taiwan", "TW"), "ESH": ("Western Sahara", "EH"),
    "ATF": ("French Southern Territories", "TF"), "ATA": ("Antarctica", "AQ"),
    "FLK": ("Falkland Islands", "FK"), "CYN": ("Northern Cyprus", None),
    "SOL": ("Somaliland", None), "VAT": ("Vatican City", "VA"),
    "COK": ("Cook Islands", "CK"), "NIU": ("Niue", "NU")
}


class CountryAgent:
    def __init__(self, code, name, series):
        self.code, self.name = code, name
        self.agent_id = "advisor-" + code
        self.series = series

    @lru_cache(maxsize=256)
    def facts(self, year):
        if self.code not in self.series.entities:
            return {}
        facts = {}
        for indicator, meta in self.series.metrics.items():
            rows = self.series.recent(self.code, indicator, year, count=2)
            if not rows:
                continue
            row = rows[0]
            prev = rows[1] if len(rows) == 2 else None
            facts[indicator] = dict(
                year=row["payload"]["year"], value=row["payload"]["value"],
                unit=meta["unit"], title=meta["title"], url=meta["indicator_url"],
                id=row["id"], available_at=meta["available_at"],
                previous_value=prev["payload"]["value"] if prev else None,
                previous_year=prev["payload"]["year"] if prev else None,
                previous_id=prev["id"] if prev else None)
        return facts

    def dossier(self, year, focus):
        facts = self.facts(year)
        report = brief(self.name, facts, focus)
        if not facts:
            report["proposals"] = [
                dict(audience="Куратор территории", action="Уточнить охват и единицы учёта у первичного источника.",
                     metric="Число подтверждённых наблюдений", risk="Несовпадение географических границ"),
                dict(audience="Отраслевой аналитик", action="Найти открытый ряд с методикой и проверить его применимость.",
                     metric="Периоды с сопоставимыми данными", risk="Данные соседней территории могут быть неприменимы")]

        profile = (f"Последний допустимый год наблюдения — {year}. "
                   f"Тема — {TOPICS[report['focus']][1]}. "
                   f"Доступно рядов — {len(facts)} из {len(self.series.metrics)}. "
                   "Используется текущий архив, возможны позднейшие пересмотры.\n"
                   + report["finding"] + "\nПроверь: " + ". ".join(report["research"]))
        prompt = MANDATE.format(name=self.name, code=self.code, agent_id=self.agent_id, profile=profile)
        return dict(code=self.code, name=self.name, agent_id=self.agent_id, year=year,
                    prompt=prompt, facts=facts, report=report)


class Council:
    def __init__(self, series, database):
        self.series = series
        roster = dict(series.entities)
        roster.update({code: info[0] for code, info in EXTRA.items()})
        self.agents = {code: CountryAgent(code, name, series) for code, name in roster.items()}
        self.database = database
        self.slot = BoundedSemaphore(1)
        self.meter = None
        with closing(sqlite3.connect(database)) as db:
            db.execute("""CREATE TABLE IF NOT EXISTS journal (
                id INTEGER PRIMARY KEY, owner TEXT NOT NULL, created TEXT NOT NULL,
                year INTEGER NOT NULL, body TEXT NOT NULL)""")
            db.execute("CREATE INDEX IF NOT EXISTS by_owner ON journal(owner, id)")

    def catalog(self):
        regions = {**self.series.region_codes, **{k: v[1] for k, v in EXTRA.items()}}
        return dict(agents={k: a.name for k, a in self.agents.items()}, regions=regions,
                    first=self.series.first, last=self.series.last, model=available_model())

    def history(self, code, year):
        with closing(sqlite3.connect(self.database)) as db:
            rows = db.execute("SELECT id, created, body FROM journal WHERE owner=? AND year<=? "
                              "ORDER BY id DESC LIMIT 25", (code, year))
            return [dict(json.loads(body), id=i, created=t) for i, t, body in rows]

    def _save(self, year, entries):
        created = datetime.now(timezone.utc).isoformat(timespec="seconds")
        with closing(sqlite3.connect(self.database)) as db, db:
            db.executemany("INSERT INTO journal(owner,created,year,body) VALUES(?,?,?,?)",
                           [(code, created, year, canonical(dict(entry, year=year)))
                            for code, entry in entries])

    def _exchange(self, code, peer, year, focus, question):
        if peer not in self.agents or peer == code:
            raise ValueError("Invalid peer")
        # Only the public brief travels between sectors. Never pass a private journal.
        reply = self.agents[peer].dossier(year, focus)["report"]
        message = dict(kind="exchange", sender=code, peer=peer, focus=focus,
                       question=question, reply=reply)
        return [(code, message), (peer, message)]

    @lru_cache(maxsize=64)
    def _snapshot(self, indicator, year):
        return {r["payload"]["entity"]: r["payload"]["value"]
                for r in self.series.records(sorted(self.series.entities), [indicator], year, year)}

    def _cycle(self, dossier):
        """Publish a local evidence card, then request one comparable brief."""
        code, year, report = dossier["code"], dossier["year"], dossier["report"]
        topic = TOPICS[report["focus"]][0]
        facts = dossier["facts"]
        card = dict(kind="brief", report=report, materials=[
            dict(row, indicator=k, sha256=self.series.metrics[k]["sha256"])
            for k, row in facts.items() if row["id"] in report["citations"]])
        entries = [(code, card)]
        if topic not in facts:
            return entries
        # Similar PPP per person is just a sampling rule, never a causal match.
        ref_year = facts[topic]["year"]
        income = "NY.GDP.PCAP.PP.KD"
        baseline = self._snapshot(income, ref_year)
        if code not in baseline:
            return entries
        peers = self._snapshot(topic, ref_year)
        candidates = set(peers).intersection(baseline) - {code}
        if not candidates:
            return entries
        peer = min(candidates, key=lambda x: (abs(baseline[x] - baseline[code]), x))
        request = (f"Сопоставим данные за {ref_year} год по теме «{TOPICS[report['focus']][1]}». "
                   "Выбор партнёра основан на близости ВВП на человека по ППС. "
                   "Какие наблюдения и пилот можно обсудить?")
        exchange = self._exchange(code, peer, ref_year, report["focus"], request)
        exchange[0][1].update(reference_year=ref_year, matching_indicator=income,
                              matching_values={code: baseline[code], peer: baseline[peer]})
        return entries + exchange

    def initialize(self):
        """One local pass per archive version. No model calls or HTTP requests."""
        from hashlib import sha256
        version = sha256(canonical(self.series.metrics).encode()).hexdigest()
        with closing(sqlite3.connect(self.database)) as db, db:
            db.execute("CREATE TABLE IF NOT EXISTS cycles (version TEXT PRIMARY KEY)")
            if not db.execute("INSERT OR IGNORE INTO cycles VALUES (?)", (version,)).rowcount:
                return
            year = self.series.last
            created = datetime.now(timezone.utc).isoformat(timespec="seconds")
            for agent in self.agents.values():
                dossier = agent.dossier(year, "auto")
                for owner, entry in self._cycle(dossier):
                    db.execute("INSERT INTO journal(owner,created,year,body) VALUES(?,?,?,?)",
                               (owner, created, year, canonical(dict(entry, year=year, archive=version))))

    def act(self, data):
        if not isinstance(data, dict):
            raise ValueError("Invalid request")
        action, code = data.get("action"), data.get("code")
        year, focus = data.get("year"), data.get("focus")
        if (not isinstance(code, str) or code not in self.agents or type(year) is not int
                or not self.series.first <= year <= self.series.last
                or not isinstance(focus, str) or (focus != "auto" and focus not in TOPICS)):
            raise ValueError("Invalid scope")
        dossier = self.agents[code].dossier(year, focus)
        report = dossier["report"]
        entries = []
        if action == "cycle":
            entries = self._cycle(dossier)
        elif action == "record":
            entries.append((code, dict(kind="brief", report=report)))
        elif action == "material":
            title, url = text_field(data, "title", 240), text_field(data, "url", 1000)
            parts = urlsplit(url)
            if parts.scheme != "https" or not parts.hostname or parts.username is not None or "\\" in url:
                raise ValueError("HTTPS required")
            entries.append((code, dict(kind="material", title=title, url=url, status="unverified")))
        elif action == "consult":
            peer = text_field(data, "peer", 3)
            entries = self._exchange(code, peer, year, report["focus"],
                                     "Поделитесь наблюдениями и вариантом пилота по теме «"
                                     + TOPICS[report["focus"]][1] + "» за доступный период.")
        elif action == "think":
            question = text_field(data, "question", 1200)
            if not self.slot.acquire(blocking=False):
                raise BlockingIOError("Model busy")
            try:
                memo, model = deliberate(dossier, self.history(code, year), question, meter=self.meter)
            finally:
                self.slot.release()
            entries.append((code, dict(kind="draft", model=model, question=question,
                                       focus=report["focus"], memo=memo, citations=report["citations"])))
            peer = memo["peer"].strip().upper()
            if peer in self.agents and peer != code:
                # Allow the model to select a recipient, never relay arbitrary journal text.
                entries += self._exchange(code, peer, year, report["focus"],
                                          "Запрос сводки и варианта пилота по теме «"
                                          + TOPICS[report["focus"]][1] + "».")
        elif action != "read":
            raise ValueError("Unknown action")
        if entries:
            self._save(year, entries)
        return dict(dossier, history=self.history(code, year))


def text_field(data, key, limit):
    value = data.get(key)
    if not isinstance(value, str) or not 1 <= len(value.strip()) <= limit:
        raise ValueError("Invalid " + key)
    return value.strip()
