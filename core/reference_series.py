"""Offline WDI projection for the five pinned, packaged atlas archives.

All five packaging commits are dated 2026-12-07 UTC. Use the start of the
following day as an availability proxy. This is neither a dated historical
vintage nor proof of upstream publication. Refresh hashes and time together.
"""
import json
from hashlib import sha256
from pathlib import Path

from evidence_context import evidence
from evidence_payload import validate_payload

SAMPLES = Path(__file__).resolve().parents[1] / "atlas" / "samples"
AVAILABLE_AT = "2026-12-08T00:00:00Z"
# Each digest covers the packaged JSON, including nulls, units and licensing.
ARCHIVES = {
    "population-reference": ("5a2813f", "f6c1176b6f60eb7eed1a7e38c3afeca4b02c928e8b0055a769477d40d2df3a48"),
    "gdp-reference": ("adf019b", "b38601789e73cef4599c99fbb03205b5e31787e101fa7903baf4d712bfb90d02"),
    "real-gdp-reference": ("904b3dd", "78366cae675e0bcc4aaaedb25d539f923904dae19ec1aa908876cdb891edd078"),
    "wdi-trade": ("6e7703b", "eef3fa77de0324a4640e1667847d494be703b175dae0e5f5155c59f7b7321ae9"),
    "development": ("594987a", "1a831a04807da74f9e1875fb9b6188635de0edb55ac7cfb6ed7288221e929127"),
}
TITLES = {
    "SP.POP.TOTL": ("Population, total", "Midyear estimates subject to revision."),
    "NY.GDP.MKTP.CD": ("GDP (current US$)", "Nominal GDP is affected by exchange rates and prices."),
    "NY.GDP.MKTP.KD": ("GDP (constant 2015 US$)", "Constant-price output, without PPP adjustment."),
    "NE.EXP.GNFS.CD": ("Exports of goods and services (current US$)", "National accounts include services."),
    "NE.IMP.GNFS.CD": ("Imports of goods and services (current US$)", "National accounts include services."),
}


def _metadata(doc, code):
    if "sources" in doc:
        source = doc["sources"][code]
        return dict(source, url=source["api_url"], terms_url=source["binding_terms_url"],
                    caveat=source["comparability"], release=doc["release"])
    title, caveat = TITLES[code]
    meta = dict(title=title, definition=title, caveat=caveat, unit=doc["unit"],
                attribution=doc["attribution"], license_url=doc["license_url"],
                indicator_url="https://data.worldbank.org/indicator/" + code,
                notes=doc["notes"], retrieved_date=doc["retrieved_date"])
    if "source_urls" in doc:
        meta.update(url=doc["source_urls"][code], source_sha256=doc["source_sha256"][code],
                    terms_url=doc["terms_url"])
    else:
        meta.update(url=doc["source_url"], terms_url=doc["binding_terms_url"])
        for key in ("source_git_blob", "source_commit", "source_sha256", "packaging_license"):
            if key in doc:
                meta[key] = doc[key]
    for key in ("last_updated_as_reported", "package_reported_update"):
        if doc.get(key):
            meta[key] = doc[key]
    return meta


class ReferenceSeries:
    """Index by publisher economy and indicator. Materialize only requested rows."""
    first, last = 1960, 2025

    def __init__(self, samples=SAMPLES):
        self.metrics = {}
        self.entities = {}
        self.region_codes = {}
        self._data = {}
        for name, (commit, digest) in ARCHIVES.items():
            filename = name + ".json"
            raw = (samples / filename).read_bytes()
            if sha256(raw).hexdigest() != digest:
                raise ValueError(f"unrecognized reference snapshot: {filename}")
            doc = json.loads(raw)
            codes = doc["indicators"] if "indicators" in doc else [doc["indicator_id"]]
            for i, code in enumerate(codes):
                self.metrics[code] = dict(_metadata(doc, code), filename=filename,
                                          packaging_commit=commit, sha256=digest,
                                          available_at=AVAILABLE_AT)
                for row in doc["series"]:
                    if row["kind"] != "publisher_economy":
                        continue
                    country = row["code"]
                    self.entities[country] = row["name"]
                    if name == "development":
                        self.region_codes[country] = row["code2"]
                        values = row["values"][i]
                    elif name == "wdi-trade":
                        values = row[("exports", "imports")[i]]
                    else:
                        values = row["values"]
                    self._data[country, code] = values, row.get("obs_status")

    def recent(self, entity, indicator, end, count):
        """Return at most count nonmissing observations, newest first."""
        if not self.first <= end <= self.last or count < 1:
            raise ValueError("invalid year or count")
        values, _ = self._data.get((entity, indicator), ([], None))
        result = []
        for offset in range(min(end - self.first, len(values) - 1), -1, -1):
            if values[offset] is None:
                continue
            year = self.first + offset
            result.extend(self.records([entity], [indicator], year, year))
            if len(result) == count:
                break
        return result

    def records(self, entities, indicators, start, end):
        """Yield observations for complete inclusive year and code selections."""
        if type(start) is not int or type(end) is not int or not self.first <= start <= end <= self.last:
            raise ValueError("invalid year range")
        countries = dict.fromkeys(entities)
        metrics = dict.fromkeys(indicators)
        if countries.keys() - self.entities.keys() or metrics.keys() - self.metrics.keys():
            raise ValueError("unknown economy or indicator")
        for country in countries:
            for code in metrics:
                series = self._data.get((country, code))
                if series is None:
                    continue
                values, statuses = series
                meta = self.metrics[code]
                for year in range(start, end + 1):
                    offset = year - self.first
                    value = values[offset]
                    if value is None:
                        continue
                    payload = dict(entity_namespace="wdi", entity=country, indicator=code,
                                   year=year, value=value, unit=meta["unit"],
                                   definition=meta["title"], caveat=meta["caveat"],
                                   artifact_kind="packaged_wdi_series",
                                   availability_basis="day_after_packaging_commit_utc")
                    if statuses is not None:
                        payload["obs_status"] = statuses[offset]
                    elif meta["filename"] == "wdi-trade.json":
                        payload["obs_status"] = ""
                    validate_payload("observation", payload)
                    yield evidence(kind="observation", source_id="wdi:" + code,
                                   url=meta["url"], retrieved_at=meta["available_at"],
                                   published_at=None, raw_sha256=meta["sha256"],
                                   tags=[country, code], payload=payload)
