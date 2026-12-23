"""Research-only definitions for bounded, provenance-preserving atlas relations."""
import datetime as dt
import math
from decimal import Decimal
from numbers import Real

POWER_WINDOWS={"cbpf":"provider_observed_physical_power","cbet":"provider_scheduled_commercial_exchange"}
SCOPE_ALLOWED={"ESP","BRA","IND","ZAF"}
ERR="No value is inferred for an absent observation."

def finite(v,lower=None,upper=None):
    if isinstance(v,bool) or not isinstance(v,Real) or not math.isfinite(v):
        raise ValueError("finite numeric value required")
    if lower is not None and v<lower or upper is not None and v>upper:
        raise ValueError("value out of allowed range")
    return v

def status(c):
    if c is None:return "not_returned"
    if c.get("value") is None:return "explicit_null"
    if c.get("api_obs_status")=="F" or c.get("raw_observation_status")=="F":return "provider_forecast"
    return "numeric"

def energy_per_person(g,p,year,economy):
    if economy not in SCOPE_ALLOWED:
        return {"economy":economy,"year":year,"kind":"derived","status":"geography_on_hold",
                "scope":"No unreviewed same-code geometry or territory match."}
    if g is not None and (g.get("iso3")!=economy or g.get("year")!=year or g.get("unit")!="TWh" or g.get("metric")!="total_electricity_generation"):
        raise ValueError("generation mismatch: economy, time or units")
    if p is not None and (p.get("economy_id")!=economy or p.get("year")!=year or p.get("normalized_unit")!="persons" or p.get("indicator_id")!="SP.POP.TOTL"):
        raise ValueError("population mismatch: economy, time or units")
    gs,ps=status(g),status(p)
    record={"economy":economy,"year":year,"kind":"derived","generation_status":gs,"population_status":ps,
            "scope":"Same publisher economy label/code and year; comparability limited to pilot allowlist, not proof of exact footprint."}
    if gs!="numeric" or ps!="numeric":
        return {**record,"status":"missing_or_forecast","value":None,"unit":"kWh_per_person_year"}
    amount=finite(g["value"],0); pop=finite(p["value"],0)
    if pop==0:return {**record,"status":"zero_denominator","value":None,"unit":"kWh_per_person_year"}
    return {**record,"status":"qualified_derived","value":round(amount*1_000_000_000/pop,3),
            "unit":"kWh_per_person_year",
            "source_formula":"total generation TWh * 1e9 / WDI midyear persons",
            "not_a_measure_of":"Consumption, access, affordability or an individual's power use."}

def paired_urban_internet(u,i,year,economy):
    want=[(u,"SP.URB.TOTL.IN.ZS","percent_of_total_population"),(i,"IT.NET.USER.ZS","percent_of_in_scope_individuals")]
    for x,k,unit in want:
        if x is not None and (x.get("indicator_id")!=k or x.get("normalized_unit")!=unit or x.get("economy_id")!=economy or x.get("year")!=year or str(x.get("source_id"))!="2"):
            raise ValueError("mismatched WDI pair or unit")
    a,b=status(u),status(i)
    rec={"kind":"derived","economy":economy,"year":year,"urban_status":a,"internet_status":b,
         "scope":"Two published shares; different reference populations and national definitions."}
    if a!="numeric" or b!="numeric":
        return {**rec,"status":"unpaired_missing_or_forecast","urban_pct":None,"internet_pct":None}
    uv=finite(u["value"],0,100); iv=finite(i["value"],0,100)
    return {**rec,"status":"descriptive_pair","urban_pct":uv,"internet_pct":iv,
            "not_a_measure_of":"Urban-vs-rural connectivity, a cross-tab, probability, or causal effect."}

def utc(s):
    if not isinstance(s,str):raise ValueError("timestamp string required")
    x=dt.datetime.fromisoformat(s)
    if x.tzinfo is None:raise ValueError("timestamp offset required")
    return x.astimezone(dt.timezone.utc)

def digestable_interval(s):return utc(s).strftime("%Y-%m-%dT%H:%M:%SZ")

def electricity_window(d,name,neighbor,start,end):
    reports={"france":"FR","portugal":"PT"}
    if neighbor not in reports or name not in POWER_WINDOWS:raise ValueError("unsupported report relation")
    if d.get("schema_version")!="2.0" or d.get("endpoint")!=name or d.get("country")!="es" or d.get("unit")!="GW" or d.get("resolution")!="PT15M" or d.get("interval_minutes")!=15:
        raise ValueError("unexpected physical/commercial envelope, region or interval")
    if not isinstance(d.get("license"),str) or "CC BY 4.0" not in d["license"] or "energy-charts.info" not in d["license"]:
        raise ValueError("unexpected upstream licence")
    if d.get("attributes",{}).get("sign_convention")!="positive = import, negative = export":
        raise ValueError("unexpected direction")
    if len([r for r in d["series"] if r["id"]==neighbor])!=1:
        raise ValueError("bilateral neighbour series must exist exactly once")
    begin,stop=utc(start),utc(end); step=dt.timedelta(minutes=15)
    n,rem=divmod(stop-begin,step)
    if rem or not 1<=n<=96:raise ValueError("window must use a bounded number of exact 15-min intervals")
    expected={begin+j*step for j in range(n)}
    found={}; outside=0
    for r in d["data"]:
        ts=utc(r["timestamp"])
        if not begin<=ts<stop:
            outside+=1;continue
        if ts not in expected or ts in found:raise ValueError("duplicate or misaligned step")
        v=r["values"].get(neighbor)
        found[ts]=None if v is None else finite(v)
    good=[v for v in found.values() if v is not None]
    pos=sum(v for v in good if v>0)*0.25
    neg=-sum(v for v in good if v<0)*0.25
    # GW*hours = GWh if each record represents its interval.
    return {"kind":"derived","underlying":POWER_WINDOWS[name],"endpoint":name,"reporter":"ES","neighbour":reports[neighbor],
            "time_window_utc":[digestable_interval(start),digestable_interval(end)],
            "time_rule":"half_open","expected_intervals":n,"numeric_intervals":len(good),
            "missing_intervals":len(expected-set(found)),"null_intervals":len(found)-len(good),
            "excluded_outside_including_endpoint":outside,"observed_coverage_fraction":len(good)/n,
            "partial_observed_gwh_neighbour_to_reporter":round(pos,6) if good else None,
            "partial_observed_gwh_reporter_to_neighbour":round(neg,6) if good else None,
            "window_gwh_neighbour_to_reporter":round(pos,6) if len(good)==n else None,
            "window_gwh_reporter_to_neighbour":round(neg,6) if len(good)==n else None,
            "attribution":"Energy-Charts.info / Fraunhofer ISE; CC BY 4.0; integrated at 15-min resolution, partial coverage kept separate",
            "assumption":"Reported signed power represents the following 15-minute interval. Uses a rectangle integral; never equate physical and commercial series."}

def trade_response(d,reporter,partner,year=2023):
    """Output validation and provenance only, deliberately omit values from the observable record."""
    if d.get("error") not in ("",None) or type(d.get("count")) is not int or len(d.get("data",[]))!=d["count"]:
        raise ValueError("trade response error/count mismatch")
    edge={"kind":"provider_reported_or_estimated_edge","reporter_comtrade_code":reporter,
          "partner_comtrade_code":partner,"direction":[reporter,partner],"flow_code":"X","year":year,
          "commodity":"TOTAL","valuation_unit":"nominal_USD_primaryValue_not_physical_weight",
          "raw_value_exported":False,"verified_rows":d["count"],
          "note":"Reporter exports to partner; mirrored imports are not this row; missing edge != zero."}
    if not d["count"]:return {**edge,"status":"not_returned"}
    if d["count"]!=1:raise ValueError("more than one candidate in exact trade query")
    r=d["data"][0]
    required={"typeCode":"C","freqCode":"A","reporterCode":reporter,"partnerCode":partner,"refYear":year,
              "flowCode":"X","cmdCode":"TOTAL","partner2Code":0,"customsCode":"C00","motCode":0}
    if any(r.get(k)!=v for k,v in required.items()):raise ValueError("bilateral trade row scope mismatch")
    v=r.get("primaryValue")
    if v is not None:finite(v,0)
    return {**edge,"status":"payload_verified_value_withheld" if v is not None else "returned_explicit_null",
            "classification_code":r.get("classificationCode"),
            "source_reported_flag":r.get("isReported"),"source_aggregate_flag":r.get("isAggregate"),
            "provider_estimation_flag":r.get("legacyEstimationFlag"),
            "source_partner2_code":r.get("partner2Code"),"source_customs_code":r.get("customsCode"),
            "source_mode_code":r.get("motCode")}

def accounting_scenario(g,demand,imports,exports,losses,population,g_shock=0,d_shock=0):
    """Entirely hypothetical deterministic accounting, not forecasting or route assignment."""
    for x in (g,demand,imports,exports,losses,population):finite(x,0)
    if population<=0:raise ValueError("population must be positive")
    finite(g_shock,-1); finite(d_shock,-1)
    # Decimal inputs guard small binary-float residue in scenario construction.
    g,demand,imports,exports,losses,population,g_shock,d_shock=map(lambda x:Decimal(str(x)),
                                                               (g,demand,imports,exports,losses,population,g_shock,d_shock))
    G=g*(1+g_shock);D=demand*(1+d_shock);B=G+imports-exports-D-losses
    base=g+imports-exports-demand-losses
    return {"kind":"hypothetical","assumption_set":"Annual TWh, delivered demand excludes explicit losses; imports/exports held exogenous.",
            "generation_twh":float(G),"delivered_demand_twh":float(D),"balance_twh":float(B),
            "baseline_balance_twh":float(base),"balance_delta_twh":float(B-base),
            "accounting_gap_if_negative_twh":float(max(0,-B)),
            "generation_kwh_per_person":float(G*1_000_000_000/population),
            "not_a_model_of":"Network constraints, response elasticities, prices, outage duration, human behaviour or geopolitical outcomes."}

def hypothetical_transfer(origin_balance_twh,destination_balance_twh,capacity_twh,efficiency):
    """Single optional directed two-area rebalancing step, no routing or causal calibration."""
    for x in (origin_balance_twh,destination_balance_twh):finite(x)
    finite(capacity_twh,0);finite(efficiency,0,1)
    if efficiency==0:raise ValueError("efficiency must be positive")
    a,b,c,e=map(lambda x:Decimal(str(x)),(origin_balance_twh,destination_balance_twh,capacity_twh,efficiency))
    sent=min(c,max(a,0),max(-b,0)/e);received=e*sent
    return {"kind":"hypothetical","sent_twh":float(sent),"received_twh":float(received),
            "transport_loss_twh":float(sent-received),"origin_after_twh":float(a-sent),
            "destination_after_twh":float(b+received),
            "assumption":"capacity and loss factor are exogenous, not inferred from observed flows"}
