"""Offline provider policy. No credentials, network or billing side effects."""
from dataclasses import dataclass

PROVIDERS = frozenset({"nous", "openrouter"})
RETRYABLE = frozenset({"rate_limited", "unavailable", "timeout"})


@dataclass(frozen=True)
class Route:
    provider: str
    model: str
    configured: bool = False
    tools: bool = False
    cost: str = "unknown"  # free, paid, unknown; verified externally

    def __post_init__(self):
        if self.provider not in PROVIDERS or not isinstance(self.model, str) or not self.model.strip():
            raise ValueError("unsupported provider or missing explicit model")
        if self.cost not in {"free", "paid", "unknown"}:
            raise ValueError("invalid cost classification")
        if type(self.configured) is not bool or type(self.tools) is not bool:
            raise ValueError("invalid capability flags")


@dataclass(frozen=True)
class Policy:
    enabled: bool = False
    allow_paid: bool = False
    fallback_enabled: bool = False
    max_attempts: int = 2

    def __post_init__(self):
        if any(type(x) is not bool for x in (self.enabled, self.allow_paid, self.fallback_enabled)):
            raise ValueError("invalid policy flags")
        if type(self.max_attempts) is not int or not 1 <= self.max_attempts <= 2:
            raise ValueError("max_attempts must be 1 or 2")


def select_route(policy, primary, fallback=None, *, needs_tools=False,
                 attempted=(), last_error=None, budget_reserved=False):
    """Return an eligible explicit route, or None. Budget reservation is external.

    This is selection only, not a budget ledger or authorization boundary.
    Caller must verify capabilities/costs and reserve budget before invoking.
    """
    if not policy.enabled or budget_reserved is not True:
        return None
    if len(attempted) >= policy.max_attempts:
        return None
    if attempted:
        if not policy.fallback_enabled or last_error not in RETRYABLE:
            return None
        candidates = (fallback,)
    else:
        candidates = (primary,)
    for route in candidates:
        if route is None or not route.configured:
            continue
        if (route.provider, route.model) in attempted:
            continue
        if needs_tools and not route.tools:
            continue
        if route.cost == "unknown":
            continue  # fail closed until an entitlement/cost policy is verified
        if route.cost == "paid" and not policy.allow_paid:
            continue
        return route
    return None
