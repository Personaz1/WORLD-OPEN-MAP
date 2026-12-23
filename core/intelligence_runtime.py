"""Connect policy, ledger and provider; each dispatched attempt has its own reserve."""
from dataclasses import dataclass
from decimal import Decimal, ROUND_CEILING
from intelligence_policy import select_route
from intelligence_provider import complete, ProviderError
from intelligence_budget import BudgetDenied
from intelligence_transport import direct_transport


@dataclass(frozen=True)
class Ceiling:
    tokens: int
    micros: int
    verified_zero_marginal: bool = False

    def __post_init__(self):
        if type(self.tokens) is not int or not 1 <= self.tokens <= 10**12:
            raise ValueError("invalid token ceiling")
        if type(self.micros) is not int or not 0 <= self.micros <= 10**12:
            raise ValueError("invalid cost ceiling")
        if type(self.verified_zero_marginal) is not bool:
            raise ValueError("invalid marginal cost flag")
        if (self.micros == 0) != self.verified_zero_marginal:
            raise ValueError("zero ceiling requires verified zero marginal cost")


@dataclass(frozen=True)
class Execution:
    completion: object
    reservation_id: str
    accounting_state: str
    attempts: tuple


def execute(policy, primary, fallback, *, ledger, ceilings, messages,
            tools=(), api_key=None, max_tokens=1024, timeout=30,
            transport=direct_transport):
    """Trusted server only. Ceilings must be verified for full request and provider.
    No token estimator, pricing lookup or credential discovery is implied.
    """
    attempts = []
    last_error = None
    while True:
        # This is a preflight eligibility check; actual reserve is mandatory below.
        route = select_route(policy, primary, fallback, needs_tools=bool(tools),
                             attempted=tuple(attempts), last_error=last_error,
                             budget_reserved=True)
        if route is None:
            raise ProviderError(last_error or "no_eligible_route")
        key = (route.provider, route.model)
        cap = ceilings.get(key)
        if not isinstance(cap, Ceiling) or type(max_tokens) is not int or cap.tokens < max_tokens:
            raise ProviderError("unverified_ceiling")
        rid = ledger.reserve(cap.tokens, cap.micros)
        dispatched = False
        dispatch_denial = None

        def guarded(*args):
            nonlocal dispatched, dispatch_denial
            try:
                ledger.mark_sent(rid)
            except BudgetDenied as exc:
                dispatch_denial = exc
                raise
            dispatched = True
            return transport(*args)

        try:
            result = complete(route, messages, transport=guarded,
                              api_key=api_key, tools=tools, max_tokens=max_tokens,
                              timeout=timeout, authorized=True)
        except BaseException as exc:
            if dispatched:
                ledger.settle(rid)  # unknown spend, even for an HTTP error
            else:
                ledger.cancel(rid)
            if dispatch_denial is not None:
                raise dispatch_denial from None
            if not dispatched or not isinstance(exc, ProviderError):
                raise
            attempts.append(key)
            last_error = exc.kind
            continue
        tokens = (result.prompt_tokens + result.completion_tokens
                  if result.prompt_tokens is not None and result.completion_tokens is not None
                  else None)
        micros = (int((Decimal(str(result.cost_usd)) * 1_000_000)
                      .to_integral_value(rounding=ROUND_CEILING))
                  if result.cost_usd is not None else
                  0 if cap.verified_zero_marginal else None)
        state = ledger.settle(rid, actual_tokens=tokens, actual_micros=micros)
        attempts.append(key)
        return Execution(result, rid, state, tuple(attempts))
