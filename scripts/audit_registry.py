#!/usr/bin/env python3
"""Offline audit of the legacy registry; never grants production admission."""
import argparse
import json
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def audit(rows):
    if not isinstance(rows, list) or not all(isinstance(r, dict) for r in rows):
        raise ValueError("registry must be a list of objects")
    ids = [r.get("source_id") for r in rows]
    if any(not isinstance(i, str) or not i.strip() for i in ids):
        raise ValueError("missing or invalid source_id")
    if len(set(ids)) != len(ids):
        raise ValueError("duplicate source_id")
    urls = [r.get("url") for r in rows]
    if any(not isinstance(u, str) or not u.startswith("https://") for u in urls):
        raise ValueError("missing or invalid HTTPS URL")
    def counts(key):
        return dict(sorted(Counter(str(r.get(key, "unknown")) for r in rows).items()))
    def admission(r):
        cost = r.get("cost")
        if cost == "paid":
            return "excluded_paid"
        if cost == "free":
            return "candidate_requires_evidence"
        if cost == "freemium":
            return "candidate_requires_free_quota_evidence"
        return "blocked_unknown_cost"
    return {
        "rows": len(rows),
        "unique_urls": len(set(urls)),
        "cost_claims": counts("cost"),
        "url_types": counts("url_type"),
        "legacy_verification_claims": counts("verified"),
        "authentication_claims": counts("auth_required"),
        "admission": dict(sorted(Counter(admission(r) for r in rows).items())),
        "approved_for_ingestion": 0,
        "approved_for_publication": 0,
        "scope": "offline legacy audit only; no endpoint, quota or license evidence verified",
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("path", nargs="?", type=Path, default=ROOT / "data/sources.json")
    args = parser.parse_args()
    try:
        print(json.dumps(audit(json.loads(args.path.read_text(encoding="utf-8"))), indent=2))
    except (OSError, ValueError) as exc:
        parser.exit(1, f"audit failed: {exc}\n")


if __name__ == "__main__":
    main()
