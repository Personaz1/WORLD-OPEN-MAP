"""Rebuildable SQLite exchange-record index, not a replacement for canonical.sql."""
import json
import sqlite3
from evidence_context import evidence, canonical, compile_context
from evidence_payload import validate_payload

FIELDS=("kind","source_id","url","retrieved_at","published_at","payload","tags","raw_sha256")

class EvidenceIndex:
    def __init__(self, path):
        self.db=sqlite3.connect(path)
        self.db.execute("CREATE TABLE IF NOT EXISTS exchange_record (id TEXT PRIMARY KEY, body TEXT NOT NULL)")
        self.db.commit()

    def close(self):
        self.db.close()

    def add(self, records):
        with self.db:
            for row in records:
                validate_payload(row["kind"],row["payload"])
                if evidence(**{k:row[k] for k in FIELDS}) != row:
                    raise ValueError("invalid evidence envelope")
                body=canonical(row)
                self.db.execute("INSERT OR IGNORE INTO exchange_record VALUES (?,?)",(row["id"],body))
                stored=self.db.execute("SELECT body FROM exchange_record WHERE id=?",(row["id"],)).fetchone()[0]
                if stored != body:
                    raise ValueError("evidence ID collision")

    def query(self, *, question, tags, as_of, max_bytes=16000):
        rows=(json.loads(body) for (body,) in self.db.execute("SELECT body FROM exchange_record ORDER BY id"))
        return compile_context(rows,question=question,tags=tags,as_of=as_of,
                               max_bytes=max_bytes,strict_payloads=True)
