"""Metered clients. Only fixed free routes. No arbitrary URLs, tools or secrets from prompts."""
import http.client
import json
import os
import re
import time
from datetime import datetime, timezone
from email.utils import parsedate_to_datetime
from hashlib import sha256
from pathlib import Path
from urllib.parse import quote, urlencode

from evidence_context import canonical
from intelligence_advisor import strict_json

LOCAL_MODEL = "qwen3:1.7b"
LIMITS = {
    "ollama": {"rpm": 8, "rpd": 360, "tpm": 65536, "tpd": 1200000},
    "worldbank": {"rpm": 8, "rpd": 360},
    "crossref": {"rpm": 4, "rpd": 120},
    "openrouter": {"rpm": 4, "rpd": 40, "tpm": 48000, "tpd": 200000},
}
SEARCH_TERMS = {
    "SH.DYN.MORT": "child mortality", "SH.IMM.MEAS": "measles vaccination",
    "SH.MED.PHYS.ZS": "physician workforce", "SH.XPD.CHEX.GD.ZS": "health expenditure",
    "SE.PRM.CMPT.ZS": "primary education", "SE.SEC.ENRR": "secondary education",
    "SE.XPD.TOTL.GD.ZS": "education spending", "SE.ADT.LITR.ZS": "adult literacy",
    "SL.UEM.TOTL.ZS": "unemployment", "SI.POV.GINI": "income inequality",
    "SH.H2O.BASW.ZS": "drinking water", "SH.STA.BASS.ZS": "sanitation",
}


def configuration(state):
    path = state / "limits.json"
    cfg = json.loads(path.read_text()) if path.exists() else {}
    provider = cfg.get("provider", "ollama")
    interval = cfg.get("interval_minutes", 15)
    if provider not in ("ollama", "openrouter") or type(interval) is not int or not 5 <= interval <= 1440:
        raise ValueError("Invalid automation provider or interval")
    limits = {name: dict(cap) for name, cap in LIMITS.items()}
    for name, overrides in cfg.get("limits", {}).items():
        if name not in limits or not isinstance(overrides, dict):
            raise ValueError("Invalid quota scope")
        for key, value in overrides.items():
            if (key not in {"rpm", "rpd", "tpm", "tpd", "month_tokens"} or type(value) is not int
                    or not 1 <= value <= LIMITS[name].get(key, 100000000)):
                raise ValueError("Invalid or excessive quota")
            limits[name][key] = value
    return provider, interval, limits


def retry_seconds(headers):
    now = time.time()
    retry = headers.get("Retry-After", "")
    try:
        delay = float(retry) if retry.isdecimal() else parsedate_to_datetime(retry).timestamp() - now
    except (TypeError, ValueError, OverflowError):
        delay = 120
    reset = headers.get("X-RateLimit-Reset", "")
    if reset.isdecimal():
        epoch = int(reset)
        delay = max(delay, (epoch / 1000 if epoch > 10**11 else epoch) - now)
    return max(60, delay)


class Clients:
    def __init__(self, quota, state, check):
        self.quota, self.state, self.check = quota, Path(state), check
        self.provider, self.interval, self.limits = configuration(self.state)

    def reserve(self, name, tokens=0):
        self.check()
        return self.quota.reserve(name, self.limits[name], tokens=tokens)

    def _fetch(self, scope, connection, path, body=None, headers=None, tokens=0):
        ticket = self.reserve(scope, tokens)
        try:
            connection.request("POST" if body else "GET", path, body, headers or {})
            response = connection.getresponse()
            if response.status != 200:
                if response.status == 429 or response.status >= 500:
                    self.quota.cooldown(scope, retry_seconds(response.headers))
                if response.status in (401, 402, 403):
                    self.quota.cooldown(scope, 3600)
                raise OSError(f"{scope} HTTP {response.status}")
            raw = response.read(262145)
            if len(raw) > 262144:
                raise ValueError("response too large")
            return strict_json(raw), ticket, sha256(raw).hexdigest()
        finally:
            connection.close()

    def literature(self, place, topic):
        term = SEARCH_TERMS[topic]
        path = "/works?" + urlencode({"query.title": f"{place} {term}", "rows": 8,
            "select": "DOI,title,published", "filter": "from-pub-date:2016-01-01,type:journal-article"})
        headers = {"User-Agent": "CivilizationOS/1.0 (https://github.com/Personaz1/WORLD-OPEN-MAP)"}
        body, _, digest = self._fetch("crossref", http.client.HTTPSConnection("api.crossref.org", timeout=12),
                                      path, headers=headers)
        output = {}
        for record in body["message"]["items"]:
            doi = record.get("DOI", "")
            title = " ".join((record.get("title") or [""])[0].split())
            if not re.fullmatch(r"10\.\d{4,9}/[!-~]{1,200}", doi) or not 4 <= len(title) <= 360:
                continue
            if (not re.search(r"\b" + re.escape(place) + r"\b", title, re.I)
                    or not any(word in title.lower() for word in term.split())):
                continue
            output[doi.lower()] = dict(title=title, url="https://doi.org/" + quote(doi, safe="/"),
                doi=doi, retrieved_at=datetime.now(timezone.utc).isoformat(), raw_sha256=digest,
                source="Crossref", status="metadata_only", query="https://api.crossref.org" + path)
        return list(output.values())[:3]

    def chat(self, system, data):
        """Local conversational text. Structured inference remains available for research."""
        payload = dict(model=LOCAL_MODEL, stream=False, think=False, keep_alive="30s",
                       options=dict(num_ctx=3072, num_predict=300, temperature=0.4),
                       messages=[{"role": "system", "content": system},
                                 {"role": "user", "content": canonical(data)}])
        body, ticket, _ = self._fetch("ollama", http.client.HTTPConnection("127.0.0.1", 11474, timeout=150),
                                      "/api/chat", canonical(payload).encode(),
                                      {"Content-Type": "application/json"}, tokens=3072)
        self.quota.settle(ticket, body["prompt_eval_count"] + body["eval_count"])
        answer = body["message"]["content"]
        if body.get("model") != LOCAL_MODEL or not isinstance(answer, str) or not answer.strip():
            raise ValueError("Invalid local reply")
        return answer.strip()

    def infer(self, system, data, fields, max_tokens=440):
        """fields maps output keys to a finite vocabulary or None for free text."""
        props = {k: ({"type": "string", "enum": v} if v else {"type": "string"})
                 for k, v in fields.items()}
        schema = dict(type="object", properties=props, required=list(fields), additionalProperties=False)
        messages = [{"role": "system", "content": system + " Ответ на русском в JSON. /no_think"},
                    {"role": "user", "content": canonical(data)}]
        headers = {"Content-Type": "application/json"}
        if self.provider == "ollama":
            payload = dict(model=LOCAL_MODEL, messages=messages, stream=False, think=False, format=schema,
                           keep_alive="30s", options=dict(num_ctx=3072, num_predict=max_tokens, temperature=0.2))
            body, ticket, _ = self._fetch("ollama", http.client.HTTPConnection("127.0.0.1", 11474, timeout=150),
                                          "/api/chat", canonical(payload).encode(), headers, tokens=3072)
            self.quota.settle(ticket, body["prompt_eval_count"] + body["eval_count"])
            model, content = body["model"], body["message"]["content"]
            if body.get("done_reason") == "length" or model != LOCAL_MODEL:
                raise ValueError("Incomplete local output")
        else:
            key = os.getenv("OPENROUTER_API_KEY")
            if not key:
                key = (self.state / "openrouter.key").read_text().strip()
            if not key or not key.isascii() or any(c.isspace() for c in key):
                raise ValueError("Missing or invalid OpenRouter key")
            headers["Authorization"] = "Bearer " + key
            payload = dict(model="openrouter/free", messages=messages, max_tokens=max_tokens, stream=False,
                provider=dict(max_price={"prompt": 0, "completion": 0}, allow_fallbacks=False),
                response_format={"type":"json_schema","json_schema":{"name":"brief","strict":True,"schema":schema}})
            encoded = canonical(payload).encode()
            body, ticket, _ = self._fetch("openrouter", http.client.HTTPSConnection("openrouter.ai", timeout=90),
                "/api/v1/chat/completions", encoded, headers, tokens=len(encoded)+max_tokens+256)
            usage = body.get("usage", {})
            if usage.get("cost", 0) != 0:
                self.quota.cooldown("openrouter", 86400)
                raise ValueError("Nonzero cost")
            if type(usage.get("total_tokens")) is int:
                self.quota.settle(ticket, usage["total_tokens"])
            model, content = body["model"], body["choices"][0]["message"]["content"]
        result = strict_json(content)
        if not isinstance(result, dict) or result.keys() != fields.keys():
            raise ValueError("Incomplete structured output")
        for k, value in result.items():
            if (not isinstance(value, str) or not 1 <= len(value.strip()) <= 1400
                    or (fields[k] and value not in fields[k]) or "://" in value
                    or (not fields[k] and (re.search(r"[\u4e00-\u9fff]", value)
                                           or not re.search("[А-Яа-я]", value)))):
                raise ValueError("Invalid response field")
        return result, model
