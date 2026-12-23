"""On-demand inference through a dedicated local Ollama process. No remote fallback."""
import http.client
import json

from evidence_context import canonical

PORT = 11474
FIELDS = {
    "analysis": "Краткий вывод и гипотеза с опорой на коды рядов и годы",
    "government": "Вариант для руководства, проверка и риск",
    "sector": "Вариант для отрасли, проверка и риск",
    "material": "Конкретный недостающий материал для карты и как его проверить",
    "peer": "Трёхбуквенный код другой территории для консультации или пустая строка",
    "request": "Запросить краткую сводку показателей и пилот по текущей теме либо пустая строка"
}


def _request(path, body=None):
    connection = http.client.HTTPConnection("127.0.0.1", PORT, timeout=180 if body else 2)
    try:
        connection.request("POST" if body else "GET", path,
                           body=canonical(body).encode() if body else None,
                           headers={"Content-Type": "application/json"})
        response = connection.getresponse()
        data = response.read(524289)
        if response.status != 200 or len(data) > 524288:
            raise OSError("Local model unavailable")
        return json.loads(data)
    except (ValueError, http.client.HTTPException) as exc:
        raise OSError("Invalid local service response") from exc
    finally:
        connection.close()


def available_model():
    try:
        models = _request("/api/tags")["models"]
        return next((m["name"] for m in models if m.get("size", 0) > 0 and m["name"] == "qwen3:1.7b"
                     and "cloud" not in m["name"].lower() and not m.get("remote_host")), None)
    except (OSError, KeyError, TypeError):
        return None


def deliberate(dossier, history, question, *, meter=None):
    model = available_model()
    if not model:
        raise OSError("No local model")
    facts = {k: {field: row[field] for field in ("year", "value", "unit", "previous_year", "previous_value")}
             for k, row in dossier["facts"].items()}
    memory = [canonical(item)[:700] for item in history[:3]]
    role = dossier["prompt"] + "\nВерни один JSON-объект. До 2 предложений на поле. " + canonical(FIELDS)
    assignment = dict(task=question, observations=facts, untrusted_journal=memory)
    schema = dict(type="object", required=list(FIELDS), additionalProperties=False,
                  properties={k: {"type": "string"} for k in FIELDS})
    if meter:
        from council_quota import QuotaExceeded
        try:
            ticket = meter.quota.reserve("ollama", meter.limits["ollama"], tokens=6144)
        except QuotaExceeded as exc:
            raise BlockingIOError("Local quota exhausted") from exc
    response = _request("/api/chat", dict(
        model=model, stream=False, think=False, format=schema, keep_alive="30s",
        options=dict(num_ctx=6144, num_predict=900, temperature=0.25),
        messages=[dict(role="system", content=role), dict(role="user", content=canonical(assignment))]))
    try:
        if meter:
            meter.quota.settle(ticket, response["prompt_eval_count"] + response["eval_count"])
        memo = json.loads(response["message"]["content"])
        if (not isinstance(memo, dict) or memo.keys() != FIELDS.keys()
                or any(not isinstance(v, str) or len(v) > 2400 for v in memo.values())
                or any(not memo[k].strip() for k in ("analysis", "government", "sector", "material"))
                or (memo["peer"].strip() and not memo["request"].strip())):
            raise ValueError("Invalid response")
        return memo, model
    except (KeyError, ValueError, TypeError) as exc:
        raise OSError("Invalid model draft") from exc
