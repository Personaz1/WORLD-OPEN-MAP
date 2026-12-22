"""Opt-in local advisor HTTP service; trusted operator configuration only."""
import os
from pathlib import Path
from threading import BoundedSemaphore
from intelligence_advisor import Context, advise, runtime_model, AdvisorError
from intelligence_budget import Ledger, Limits, BudgetDenied
from intelligence_policy import Policy, Route
from intelligence_provider import ProviderError
from intelligence_runtime import Ceiling


class AdvisorService:
    def __init__(self, model, provider, *, concurrency=1):
        self.model = model
        self.provider = provider
        self.slots = BoundedSemaphore(concurrency)

    def status(self):
        return {"enabled": True, "provider": self.provider, "scope": "packaged_reference"}

    def ask(self, data):
        if not isinstance(data, dict) or set(data) != {"code", "year", "role", "question"}:
            return 400, {"error": "invalid_request"}
        try:
            if not isinstance(data["role"], str):
                raise ValueError()
            context = Context(data["code"], data["year"], data["role"])
            question = data["question"]
            if not isinstance(question, str) or not question.strip() or len(question) > 2000:
                raise ValueError()
        except (ValueError, TypeError):
            return 400, {"error": "invalid_request"}
        if not self.slots.acquire(blocking=False):
            return 429, {"error": "advisor_busy"}
        try:
            return 200, advise(question, context, self.model, max_rounds=4, max_calls=8)
        except BudgetDenied:
            return 429, {"error": "budget_denied"}
        except ProviderError as exc:
            return 502, {"error": exc.kind}
        except AdvisorError as exc:
            return 422, {"error": str(exc)}
        finally:
            self.slots.release()


def configured_service(env=None):
    """No provider discovery or requests at startup. Explicit ceilings are operator assertions."""
    env = os.environ if env is None else env
    if env.get("CIV_LLM_ENABLED") != "true":
        return None

    def flag(name):
        return env.get(name) == "true"

    def number(name):
        raw = env.get(name, "")
        if not raw.isascii() or not raw.isdecimal():
            raise ValueError("invalid or absent " + name)
        return int(raw)

    if not flag("CIV_LLM_CEILINGS_VERIFIED"):
        raise ValueError("verified ceiling authorization required")
    provider = env.get("CIV_LLM_PROVIDER", "")
    model_id = env.get("CIV_LLM_MODEL", "")
    free = provider == "openrouter" and (model_id == "openrouter/free" or model_id.endswith(":free"))
    allow_paid = flag("CIV_LLM_ALLOW_PAID")
    if not free and not allow_paid:
        raise ValueError("explicit paid or subscription inference authorization required")
    route = Route(provider, model_id, True, True, "free" if free else "paid")
    key = env.get("OPENROUTER_API_KEY") if provider == "openrouter" else None
    if provider == "openrouter" and (not key or not key.strip()):
        raise ValueError("OpenRouter key required")
    # Subscription-covered usage can be zero marginal cost only if operator confirms it.
    cap = Ceiling(number("CIV_LLM_REQUEST_TOKENS"), number("CIV_LLM_REQUEST_MICROS"),
                  flag("CIV_LLM_VERIFIED_ZERO_MARGINAL"))
    if free and not cap.verified_zero_marginal:
        raise ValueError("free route requires verified zero marginal cost")
    limits = Limits(number("CIV_LLM_DAILY_REQUEST_LIMIT"), number("CIV_LLM_MONTHLY_TOKEN_LIMIT"),
                    number("CIV_LLM_MONTHLY_MICROS"), 1)
    if limits.daily_requests < 1 or limits.monthly_tokens < cap.tokens or limits.monthly_micros < cap.micros:
        raise ValueError("budget cannot cover one request")
    max_tokens = number("CIV_LLM_MAX_OUTPUT_TOKENS")
    if not 1 <= max_tokens <= 8192 or max_tokens >= cap.tokens:
        raise ValueError("invalid output ceiling")
    path = env.get("CIV_LLM_LEDGER", "")
    if not path or not Path(path).is_absolute():
        raise ValueError("absolute private ledger path required")
    # Single configured route for the first UI release; fallback remains supported in runtime.
    ledger = Ledger(path, limits)
    model = runtime_model(Policy(True, allow_paid), route, None, ledger=ledger,
                          ceilings={(provider, route.model): cap}, api_key=key,
                          max_tokens=max_tokens, timeout=20)
    return AdvisorService(model, provider)
