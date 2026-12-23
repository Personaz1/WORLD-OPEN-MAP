"""Small retrospective-as-of GDP-growth reproducibility example, not product code."""
import csv
from datetime import date
import hashlib
import json
import math
from pathlib import Path
from statistics import mean

VINTAGES={
 "2021-02-01":"63a3820613da59675908e823c710bf94a52e07a69fa0c9c3c919df36281ca309",
 "2021-05-01":"f8bafe05034d85eabc3fce47f2c3ef14a37a74f54f26eed926c669ae85e454ec",
 "2021-08-01":"5862d2a458e3ceb138a26a0dc726bb11b4675a3b52791fc7004ea5b18ffdc4b9",
 "2024-02-01":"75b176bca2eca04fd9b3628acda652ca1fff6316c965812cd05432619b97c523",
}
ARCHIVE="https://alfred.stlouisfed.org/graph/alfredgraph.csv?id=GDPC1&cosd=2020-04-01&coed=2021-04-01&vintage_date="
FOLDS=[("2021-02-01","2020-07-01","2020-10-01","2021-01-01","2021-05-01"),
       ("2021-05-01","2020-10-01","2021-01-01","2021-04-01","2021-08-01")]
MATURE="2024-02-01"

def next_quarter(period):
    d=date.fromisoformat(period)
    if d.day!=1 or d.month not in (1,4,7,10):
        raise ValueError("not a quarter-start label")
    return date(d.year+(d.month==10),(d.month+2)%12+1,1).isoformat()

def read(root,vintage):
    path=root/f"GDPC1-{vintage}.csv"
    raw=path.read_bytes()
    if hashlib.sha256(raw).hexdigest()!=VINTAGES[vintage]:
        raise ValueError("unapproved snapshot change")
    rows=list(csv.reader(raw.decode().splitlines()))
    if rows[0]!=["observation_date","GDPC1_"+vintage.replace("-","")]:
        raise ValueError("snapshot header mismatch")
    d={}
    for period,value in rows[1:]:
        next_quarter(period)
        if period in d or date.fromisoformat(period)>=date.fromisoformat(vintage):
            raise ValueError("duplicate or impossible observation period")
        d[period]=None if value in ("",".") else float(value)
    return d

def growth(snapshot, previous, current):
    if next_quarter(previous)!=current:
        raise ValueError("non-consecutive periods")
    a,b=snapshot.get(previous),snapshot.get(current)
    if a is None or b is None or not all(math.isfinite(x) and x>0 for x in (a,b)):
        return None
    return 100*(b/a-1)

def one_fold(snapshots, origin, previous, base, target, resolved):
    if not origin<resolved or not (base<origin<next_quarter(target)):
        raise ValueError("invalid origin/target/release ordering")
    training=snapshots[origin]
    if training.get(target) is not None:
        raise ValueError("target present in input snapshot")
    baseline=growth(training,previous,base)
    if next_quarter(base)!=target:
        raise ValueError("target horizon mismatch")
    observed=growth(snapshots[resolved],base,target)
    return {"origin_snapshot_date":origin,"target_quarter_start":target,"truth_vintage":resolved,
            "carry_last_growth_pct":baseline,"zero_growth_pct":0.0,"observed_growth_pct":observed,
            "eligible_for_pair":baseline is not None and observed is not None}

def summarize(rows):
    eligible=[r for r in rows if r["eligible_for_pair"]]
    cols=("carry_last_growth_pct","zero_growth_pct")
    return {"n_attempted":len(rows),"n_pair_scored":len(eligible),"n_excluded":len(rows)-len(eligible),
            "mae_percentage_points":{k:mean(abs(r[k]-r["observed_growth_pct"]) for r in eligible)
                                     if eligible else None for k in cols},"folds":rows}

def interval_score(y,lower,upper,coverage):
    """Lower is better; value at bounds is covered."""
    if not all(math.isfinite(x) for x in (y,lower,upper,coverage)) or not 0<coverage<1 or lower>upper:
        raise ValueError("invalid interval")
    return upper-lower+2/(1-coverage)*max(lower-y,0,y-upper)

def evaluate(root):
    snapshots={v:read(root,v) for v in VINTAGES}
    return {"series":"GDPC1","publisher":"BEA via ALFRED","license":"Public Domain: Citation Requested",
            "analysis_class":"retrospective_asof_nowcast","representative":False,
            "unit":"quarter-over-quarter nonannualized percent",
            "sources":[{"snapshot_date":v,"sha256":x,"url":ARCHIVE+v} for v,x in VINTAGES.items()],
            "next_fixed_snapshot":summarize([one_fold(snapshots,*f) for f in FOLDS]),
            "mature_fixed_snapshot":summarize([one_fold(snapshots,*f[:4],MATURE) for f in FOLDS]),
            "interval_calibration":"not estimated: two related folds and no prefit intervals"}

if __name__=="__main__":
    print(json.dumps(evaluate(Path(__file__).with_name("vintages")),indent=2))
