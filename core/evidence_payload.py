"""Candidate typed exchange payloads; opt-in validation, no storage migration."""
from math import isfinite
from datetime import date

def calendar_date(value):
    if not isinstance(value, str):
        raise ValueError('calendar date required')
    parsed = date.fromisoformat(value)
    if parsed.isoformat() != value:
        raise ValueError('YYYY-MM-DD required')
    return parsed

def required_text(payload, *keys):
    for key in keys:
        if not isinstance(payload.get(key), str) or not payload[key].strip():
            raise ValueError(f"{key}: nonempty string required")

def validate_payload(kind, payload):
    if not isinstance(payload, dict):
        raise ValueError("payload must be an object")
    if kind == "observation":
        required_text(payload, "entity_namespace", "entity", "indicator", "unit", "definition")
        temporal = [k for k in ("year", "effective_date", "observation_date") if k in payload]
        if len(temporal) != 1:
            raise ValueError("exactly one observation time field required")
        if temporal[0] == "year":
            year = payload["year"]
            if type(year) is not int or not 1 <= year <= 9999:
                raise ValueError("invalid annual reference year")
        else:
            calendar_date(payload[temporal[0]])
        value = payload.get("value")
        if value is None:
            required_text(payload, "missing_reason")
        elif type(value) not in (int, float) or (type(value) is float and not isfinite(value)):
            raise ValueError("finite numeric value required")
        elif payload.get("missing_reason") is not None:
            raise ValueError("observed value cannot have missing reason")
        if "value" not in payload:
            raise ValueError("explicit value required")
    elif kind == "official_document":
        required_text(payload, "publisher", "document_id", "title", "language")
        for key in ("published_date", "effective_date"):
            if key in payload:
                calendar_date(payload[key])
    elif kind == "news_claim":
        required_text(payload, "publisher", "claim", "language")
    else:
        raise ValueError("unsupported payload kind")
    return payload
