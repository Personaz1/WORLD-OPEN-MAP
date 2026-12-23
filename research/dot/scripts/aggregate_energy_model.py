"""Accounting and scenario helpers for coarse historical aggregates. No networks."""
from dataclasses import dataclass
from math import isfinite

def finite(value):
    if isinstance(value, bool) or not isinstance(value, (int, float)) or not isfinite(value):
        raise ValueError("finite numeric input required")
    return value

def balance_mwh(generation_mw, demand_mw, reported_export_mw, hours=1):
    """Residual after energy conversion, using EIA positive export. Missing propagates."""
    duration = finite(hours)
    if duration <= 0:
        raise ValueError("nonpositive interval duration")
    if any(v is None for v in (generation_mw, demand_mw, reported_export_mw)):
        return None
    return (finite(generation_mw) - finite(demand_mw) - finite(reported_export_mw)) * duration

@dataclass(frozen=True)
class Scenario:
    """Illustrative conversion, not an estimate of actually used compute."""
    facility_twh: float
    pue: float
    compute_electric_share_of_it: float
    workload_flop_per_joule: float

    def solve(self):
        energy, pue, fraction, efficiency = map(finite, (
            self.facility_twh, self.pue, self.compute_electric_share_of_it,
            self.workload_flop_per_joule,
        ))
        if energy < 0 or pue < 1 or not 0 <= fraction <= 1 or efficiency <= 0:
            raise ValueError("invalid physical scenario assumption")
        it_twh = energy / pue
        compute_twh = it_twh * fraction
        ops = finite(compute_twh * 3.6e15 * efficiency)
        return {"statistic_kind": "scenario", "it_twh": it_twh,
                "compute_twh": compute_twh, "flop": ops}

def pair_context(ict, demand):
    """Only harmonized country-year contexts; trade and demand keep their own units."""
    if ict["geography_scheme"] != "ISO3" or demand["geography_scheme"] != "ISO3":
        return None
    fields = ("geography_id", "year", "scope_id")
    if any(not ict.get(k) or ict[k] != demand.get(k) for k in fields):
        return None
    if ict["unit"] != "pct" or demand["unit"] != "TWh":
        return None
    return {"relation": "same_country_year_context",
            "country": ict["geography_id"], "year": ict["year"],
            "scope_id": ict["scope_id"], "ict_pct": ict["value"],
            "demand_twh": demand["value"], "versions": [ict["release"], demand["release"]]}
