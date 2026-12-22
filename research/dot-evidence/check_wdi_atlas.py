"""One bounded public WDI request; verify one cache value, not historical availability."""
import hashlib
import json
from datetime import datetime, timezone
from pathlib import Path
from urllib.request import HTTPRedirectHandler, Request, build_opener

CACHE = Path(__file__).resolve().parents[2] / "data" / "wb.json"
URL = ("https://api.worldbank.org/v2/country/ESP/indicator/SP.POP.TOTL"
       "?source=2&date=2024&format=json&per_page=1")
LIMIT = 16 * 1024


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None


def main():
    cache_raw = CACHE.read_bytes()
    cache = json.loads(cache_raw)
    cached = cache["values"]["pop"]["ESP"]
    if cache["indicators"]["pop"]["code"] != "SP.POP.TOTL" or cached["year"] != 2024:
        raise ValueError("cache no longer contains the comparison target")
    request = Request(URL, headers={"Accept": "application/json",
                                    "User-Agent": "CivilizationOS-WDI-single-check/1.0"})
    with build_opener(NoRedirect()).open(request, timeout=15) as response:
        if response.status != 200 or response.headers.get_content_type() != "application/json":
            raise ValueError("expected HTTP 200 application/json")
        raw = response.read(LIMIT + 1)
    observed_at = datetime.now(timezone.utc).isoformat(timespec="seconds")
    if len(raw) > LIMIT:
        raise ValueError("response exceeded byte cap")
    meta, rows = json.loads(raw)
    if (str(meta["sourceid"]), str(meta["total"]), str(meta["pages"])) != ("2", "1", "1"):
        raise ValueError("unexpected source or pagination")
    row, = rows
    if (row["countryiso3code"], row["indicator"]["id"], row["date"]) != ("ESP", "SP.POP.TOTL", "2024"):
        raise ValueError("unexpected observation key")
    if type(row["value"]) is not int or row["value"] < 0:
        raise ValueError("expected a nonnegative population count, not missing data")
    match = row["value"] == cached["value"]
    print(json.dumps({
        "endpoint": URL, "http_status": 200, "response_bytes": len(raw), "checked_at": observed_at,
        "response_sha256": hashlib.sha256(raw).hexdigest(),
        "cache_sha256": hashlib.sha256(cache_raw).hexdigest(),
        "cache_declared_fetch": cache["meta"]["fetched_at"],
        "source_last_updated_not_publication_date": meta["lastupdated"],
        "country": "ESP", "indicator": "SP.POP.TOTL", "year": 2024, "unit": "people",
        "cache_value": cached["value"], "api_value": row["value"], "matches": match,
        "attribution": "The World Bank: World Development Indicators: Population, total (SP.POP.TOTL)",
        "license": "https://datacatalog.worldbank.org/public-licenses#cc-by",
        "scope": "one current observation; no historical availability or production admission inferred",
    }, indent=2))
    return 0 if match else 1


if __name__ == "__main__":
    raise SystemExit(main())
