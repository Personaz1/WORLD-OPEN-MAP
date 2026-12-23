"""Deterministic grounding checks: drafts must stay inside the supplied data.

The research model is small, so it can invent numbers or years. These checks
compare every number and year in a draft against the observations the draft
was allowed to see, and return warnings for anything unsupported.
"""
import re

_NUMBER = re.compile(r"\d[\d\s\u00a0]*(?:[.,]\d+)?")
_YEAR = re.compile(r"\b(?:19|20)\d{2}\b")


def _numbers(text):
    found = set()
    for match in _NUMBER.finditer(text or ""):
        token = match.group(0).replace(" ", "").replace("\u00a0", "")
        if not any(ch.isdigit() for ch in token):
            continue
        if "," in token and "." in token:
            if token.rfind(",") > token.rfind("."):
                token = token.replace(".", "").replace(",", ".")
            else:
                token = token.replace(",", "")
        elif "," in token:
            token = token.replace(",", ".")
        try:
            found.add(float(token))
        except ValueError:
            continue
    return found


def _allowed_context(observations, topic):
    values, years, extra = set(), set(), _numbers(topic)
    for row in observations or []:
        try:
            values.add(float(row.get("value", row.get("значение"))))
        except (TypeError, ValueError):
            pass
        try:
            years.add(int(row.get("year", row.get("год"))))
        except (TypeError, ValueError):
            pass
        extra |= _numbers(str(row.get("unit") or row.get("единица") or ""))
    years |= {int(y) for y in _YEAR.findall(topic or "")}
    return values, years, extra


def _close(n, value):
    return abs(n - value) <= max(0.011, 0.002 * abs(value))


def _supported(n, values, extra):
    pool = values | extra
    if any(_close(n, v) for v in pool):
        return True
    return n.is_integer() and any(int(round(v)) == int(n) for v in pool)


def grounding_warnings(text, observations, topic=""):
    """Warnings for numbers/years in text that the data does not support."""
    values, years, extra = _allowed_context(observations, topic)
    text_years = {int(y) for y in _YEAR.findall(text or "")}
    allowed_years = years | {int(y) for y in _YEAR.findall(topic or "")}
    numbers = _numbers(text) - {float(y) for y in text_years}
    warnings = [f"year {y} not in observations" for y in sorted(text_years - allowed_years)]
    warnings += [f"unsupported number {n:g}" for n in sorted(numbers) if not _supported(n, values, extra)]
    return warnings
