"""Shared OpenAI-compatible protocol. Inject transport; no implicit network calls."""
from __future__ import annotations

import json
from dataclasses import dataclass
from math import isfinite

BASES = {"nous": "http://127.0.0.1:8645/v1",
         "openrouter": "https://openrouter.ai/api/v1"}
MAX_BYTES = 1_000_000


class ProviderError(Exception):
    """Sanitized failure category; never contains upstream text or credentials."""
    def __init__(self, kind):
        self.kind = kind
        super().__init__(kind)


def _error(status):
    if status in (401, 403):
        return "auth_required"
    if status == 402:
        return "quota_exhausted"
    if status == 429:
        return "rate_limited"
    if status == 408:
        return "timeout"
    if 500 <= status <= 599:
        return "unavailable"
    return "invalid_request"


@dataclass(frozen=True)
class Completion:
    model: str
    request_id: str | None
    content: str | None
    tool_calls: tuple
    finish_reason: str
    prompt_tokens: int | None
    completion_tokens: int | None
    cost_usd: float | None


def normalize(status, body):
    if status != 200:
        raise ProviderError(_error(status))
    try:
        if not isinstance(body, dict):
            raise ValueError()
        if "error" in body:
            error = body["error"]
            code = error.get("code") if isinstance(error, dict) else None
            raise ProviderError(_error(code) if type(code) is int else "upstream_error")
        model = body["model"]
        choice, = body["choices"]
        message = choice["message"]
        reason = choice["finish_reason"]
        content = message.get("content")
        if not isinstance(model, str) or not model.strip():
            raise ValueError()
        if message.get("role") != "assistant" or (content is not None and not isinstance(content, str)):
            raise ValueError()
        if reason not in ("stop", "length", "tool_calls", "content_filter"):
            raise ValueError()
        calls = message.get("tool_calls") or []
        if not isinstance(calls, list) or len(calls) > 16:
            raise ValueError()
        normalized = []
        ids = set()
        for call in calls:
            cid, fn = call["id"], call["function"]
            name, args = fn["name"], fn["arguments"]
            if call["type"] != "function" or not all(isinstance(s, str) and s for s in (cid, name, args)):
                raise ValueError()
            if cid in ids or len(args) > 65536:
                raise ValueError()
            ids.add(cid)
            # Retain raw JSON; allowlist and schema validation belong to tool executor.
            if not isinstance(json.loads(args), dict):
                raise ValueError()
            normalized.append((cid, name, args))
        if bool(calls) != (reason == "tool_calls"):
            raise ValueError()
        usage = body.get("usage")
        if usage is None:
            usage = {}
        def tokens(key):
            value = usage.get(key)
            if value is not None and (type(value) is not int or value < 0):
                raise ValueError()
            return value
        cost = usage.get("cost")
        if cost is not None and (type(cost) not in (int, float) or not isfinite(cost) or cost < 0):
            raise ValueError()
        rid = body.get("id")
        if rid is not None and not isinstance(rid, str):
            raise ValueError()
        return Completion(model, rid, content, tuple(normalized), reason,
                          tokens("prompt_tokens"), tokens("completion_tokens"), cost)
    except (ValueError, KeyError, TypeError, AttributeError, OverflowError):
        raise ProviderError("malformed_response") from None


def complete(route, messages, *, transport, api_key=None, tools=(), max_tokens=1024,
             timeout=30, authorized=False):
    """Transport signature: (url, headers, bytes, timeout, max_bytes) -> (status, dict).
    Caller owns policy, budget reservation and actual transport enforcement.
    """
    if authorized is not True or not route.configured:
        raise ProviderError("not_authorized")
    if route.provider not in BASES or (tools and not route.tools):
        raise ProviderError("invalid_request")
    if type(max_tokens) is not int or not 1 <= max_tokens <= 8192:
        raise ProviderError("invalid_request")
    if type(timeout) not in (int, float) or not 0 < timeout <= 120:
        raise ProviderError("invalid_request")
    if route.provider == "openrouter" and (not isinstance(api_key, str) or not api_key.strip()):
        raise ProviderError("auth_required")
    # Nous proxy ignores caller bearer credentials; never send an OpenRouter key there.
    token = api_key if route.provider == "openrouter" else "sk-unused"
    if "\r" in token or "\n" in token:
        raise ProviderError("invalid_request")
    payload = {"model": route.model, "messages": messages, "max_tokens": max_tokens,
               "stream": False}
    if tools:
        payload["tools"] = list(tools)
    if route.provider == "openrouter":
        payload["provider"] = {"allow_fallbacks": False, "require_parameters": bool(tools)}
    try:
        encoded = json.dumps(payload, allow_nan=False).encode("utf-8")
    except (TypeError, ValueError):
        raise ProviderError("invalid_request") from None
    if len(encoded) > MAX_BYTES:
        raise ProviderError("invalid_request")
    try:
        status, body = transport(BASES[route.provider] + "/chat/completions",
                                 {"Authorization": "Bearer " + token,
                                  "Content-Type": "application/json"},
                                 encoded, timeout, MAX_BYTES)
    except TimeoutError:
        raise ProviderError("timeout") from None
    except Exception:
        raise ProviderError("unavailable") from None
    return normalize(status, body)
