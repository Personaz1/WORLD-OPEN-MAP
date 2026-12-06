"""Fail-closed review policy; checks evidence metadata, not upstream truth."""
from datetime import datetime, timedelta, timezone
from urllib.parse import urlsplit


def evaluate(review, *, now=None, max_age_days=30):
    now = now or datetime.now(timezone.utc)
    if now.tzinfo is None or max_age_days <= 0:
        raise ValueError('timezone-aware now and positive max_age_days required')
    reasons = []

    def evidence(key, expected):
        item = review.get(key)
        if not isinstance(item, dict) or item.get('result') != expected:
            return False
        try:
            url = urlsplit(item['evidence_url'])
            checked = datetime.fromisoformat(item['checked_at'].replace('Z', '+00:00'))
            return (url.scheme == 'https' and bool(url.hostname) and
                    not url.username and not url.password and checked.tzinfo is not None and
                    timedelta(0) <= now - checked <= timedelta(days=max_age_days))
        except (KeyError, ValueError, TypeError, AttributeError):
            return False

    for key in ('dataset_id', 'endpoint_id', 'workload_id', 'reviewer'):
        if not isinstance(review.get(key), str) or not review[key].strip():
            reasons.append('missing_' + key)
    for key, expected in [('access', 'data_validated'), ('cost', 'free_for_workload'),
                          ('billing', 'no_charge_possible'), ('terms', 'ingestion_allowed')]:
        if not evidence(key, expected):
            reasons.append(key + '_unconfirmed_or_stale')
    ingestion = not reasons
    public_reasons = list(reasons)
    if not evidence('redistribution', 'public_allowed'):
        public_reasons.append('redistribution_unconfirmed_or_stale')
    if not evidence('attribution', 'requirements_satisfied'):
        public_reasons.append('attribution_unconfirmed_or_stale')
    return {'ingestion': ingestion, 'publication': not public_reasons,
            'ingestion_blockers': reasons, 'publication_blockers': public_reasons}
