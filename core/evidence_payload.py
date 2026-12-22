"""Candidate typed exchange payloads; opt-in validation, no storage migration."""
from math import isfinite

def required_text(payload, *keys):
    for key in keys:
        if not isinstance(payload.get(key), str) or not payload[key].strip():
            raise ValueError(f"{key}: nonempty string required")

def validate_payload(kind, payload):
    if not isinstance(payload, dict):
        raise ValueError("payload must be an object")
    if kind == "observation":
        required_text(payload, "entity_namespace", "entity", "indicator", "unit", "definition")
        year = payload.get("year")
        if type(year) is not int or not 1 <= year <= 9999:
            raise ValueError("annual reference year required")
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
    elif kind == "news_claim":
        required_text(payload, "publisher", "claim", "language")
    else:
        raise ValueError("unsupported payload kind")
    return payload
