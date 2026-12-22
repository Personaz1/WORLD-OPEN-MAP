"""Reproduce the ECB DFR decision/table comparison; bounded explicit --live mode."""
import argparse
import hashlib
import json
import re
import sys
from datetime import datetime, timedelta, timezone
from decimal import Decimal
from html.parser import HTMLParser
from pathlib import Path
from urllib.request import HTTPRedirectHandler, Request, build_opener

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[2] / "core"))
from evidence_context import canonical, compile_context, evidence, stamp

PAGES = {
    "decision": "https://www.ecb.europa.eu/press/pr/date/2024/html/ecb.mp240912~67cb23badb.en.html",
    "table": "https://www.ecb.europa.eu/stats/policy_and_exchange_rates/key_ecb_interest_rates/html/index.en.html",
}
RIGHTS = "https://www.ecb.europa.eu/services/using-our-site/disclaimer/html/index.en.html"
STATS_RIGHTS = ("https://www.ecb.europa.eu/stats/ecb_statistics/governance_and_quality_framework/"
                "html/usage_policy.en.html")
TAG = "ecb:deposit-facility"
LIMIT = 512_000


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None


class Page(HTMLParser):
    def __init__(self, raw):
        super().__init__()
        self.dates, self.paragraphs, self.rows = [], [], []
        self.p = self.cell = self.row = None
        self.sup = False
        self.feed(raw.decode("utf-8-sig"))
        self.close()

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "meta" and attrs.get("property") == "article:published_time":
            self.dates.append(attrs.get("content"))
        elif tag == "p":
            self.p = []
        elif tag == "tr":
            self.row = []
        elif tag in ("td", "th") and self.row is not None:
            self.cell = []
        elif tag == "sup":
            self.sup = True

    def handle_endtag(self, tag):
        if tag == "p" and self.p is not None:
            self.paragraphs.append(" ".join("".join(self.p).split()))
            self.p = None
        elif tag in ("td", "th") and self.cell is not None:
            self.row.append(" ".join("".join(self.cell).split()))
            self.cell = None
        elif tag == "tr" and self.row is not None:
            self.rows.append(self.row)
            self.row = None
        elif tag == "sup":
            self.sup = False

    def handle_data(self, text):
        if self.p is not None:
            self.p.append(text)
        if self.cell is not None and not self.sup:
            self.cell.append(text)


def get(url):
    request = Request(url, headers={"Accept": "text/html",
                                    "User-Agent": "CivilizationOS-ECB-bounded-reproduction/1.0"})
    with build_opener(NoRedirect()).open(request, timeout=15) as response:
        if response.status != 200 or response.headers.get_content_type() != "text/html":
            raise ValueError("unexpected response type")
        raw = response.read(LIMIT + 1)
    if len(raw) > LIMIT:
        raise ValueError("response exceeded byte cap")
    return raw, dict(url=url, status=200, type="text/html", bytes=len(raw),
                     sha256=hashlib.sha256(raw).hexdigest(),
                     retrieved_at=datetime.now(timezone.utc).isoformat(timespec="microseconds"))


def project(doc, table):
    published, = doc.dates
    if published != "2024-09-12":
        raise ValueError("unexpected decision publication date")
    match, = [m for p in doc.paragraphs if (m := re.search(
        r"deposit facility rate will be decreased to ([0-9]+\.[0-9]{2})%\..*?"
        r"The changes will take effect from (18 September 2024)\.", p))]
    if sum(r[:2] == ["Date (with effect from)", "Deposit facility"] for r in table.rows) != 1:
        raise ValueError("unexpected ECB table column layout")
    rates = {}
    for key, day in [(("2024", "12 Jun."), "2024-06-12"), (("2024", "18 Sep."), "2024-09-18")]:
        row, = [r for r in table.rows if tuple(r[:2]) == key]
        if len(row) != 6 or not re.fullmatch(r"[0-9]+\.[0-9]{2}", row[2]):
            raise ValueError("invalid deposit-facility cell")
        rates[day] = row[2]
    return dict(published_date=published, announced_percent=match[1], effective_date="2024-09-18",
                table_percent=rates, unit="percent", scope="euro area")


def compile_trial(projected, receipts):
    obs = projected["table_percent"]
    effective = projected["effective_date"]
    records = []
    for key, kind, payload in (
        ("decision", "official_document", dict(published_date=projected["published_date"],
         publication_precision="day", effective_date=effective,
         announced_percent=projected["announced_percent"], attribution="European Central Bank",
         reuse_terms=RIGHTS)),
        ("table", "observation", dict(scope=projected["scope"], unit=projected["unit"],
         effective_change_dates=obs, attribution="Source: ECB statistics.", reuse_terms=STATS_RIGHTS)),
    ):
        r = receipts[key]
        if r["url"] != PAGES[key] or r["status"] != 200 or r["type"] != "text/html":
            raise ValueError("unexpected receipt")
        records.append(evidence(kind=kind, source_id=TAG + ":" + key, url=r["url"],
                                retrieved_at=r["retrieved_at"], published_at=None, payload=payload,
                                tags=[TAG], raw_sha256=r["sha256"]))
    cutoffs = {
        "historical_without_verified_vintage": "2024-09-18T23:59:59Z",
        "before_first_fetch": (min(stamp(r["retrieved_at"]) for r in records)
                               - timedelta(microseconds=1)).isoformat(),
        "decision_captured": records[0]["retrieved_at"],
        "both_captured": max(stamp(r["retrieved_at"]) for r in records).isoformat(),
    }
    contexts = {label: compile_context(records, question="ECB DFR: announcement versus effective date",
                                       tags=[TAG], as_of=cutoff, max_bytes=4096)
                for label, cutoff in cutoffs.items()}
    at_end = contexts["both_captured"]["evidence"]
    if {r["kind"] for r in at_end} != {"official_document", "observation"}:
        raise ValueError("mixed evidence was not retained")
    if contexts["historical_without_verified_vintage"]["evidence"] or contexts["before_first_fetch"]["evidence"]:
        raise ValueError("cutoff leaked a later snapshot")
    return {
        "contexts": {k: {"as_of": v["as_of"], "kinds": sorted(r["kind"] for r in v["evidence"]),
                         "source_ids": sorted(r["source_id"] for r in v["evidence"]),
                         "bytes": len(canonical(v).encode("utf-8"))} for k, v in contexts.items()},
        "same_publisher_agreement": projected["announced_percent"] == obs[effective],
        "percentage_point_change": str(Decimal(obs[effective]) - Decimal(obs["2024-06-12"])),
        "reference_context": contexts["both_captured"],
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    modes = parser.add_mutually_exclusive_group()
    modes.add_argument("--live", action="store_true")
    modes.add_argument("--captures", type=Path, help="Local directory with decision, table and transport.json")
    args = parser.parse_args()
    if args.live:
        content = {key: get(url) for key, url in PAGES.items()}
        receipts = {key: right for key, (_, right) in content.items()}
        projected = project(*(Page(content[k][0]) for k in PAGES))
    elif args.captures:
        receipts = json.loads((args.captures / "transport.json").read_bytes())
        raw = [(args.captures / k).read_bytes() for k in PAGES]
        for k, b in zip(PAGES, raw):
            if len(b) != receipts[k]["bytes"] or hashlib.sha256(b).hexdigest() != receipts[k]["sha256"]:
                raise ValueError("snapshot does not match receipt")
        projected = project(*(Page(b) for b in raw))
    else:
        saved = json.loads((HERE / "receipt.json").read_bytes())
        projected, receipts = saved["projected"], saved["receipts"]
    result = compile_trial(projected, receipts)
    print(json.dumps(dict(projected=projected, receipts=receipts, **result), indent=2))
    return 0 if result["same_publisher_agreement"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
