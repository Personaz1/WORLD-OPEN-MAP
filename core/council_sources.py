"""Private WDI lookup for the country council. See docs/council-sources.md."""
from datetime import datetime, timezone
from functools import lru_cache
from hashlib import sha256
from http.client import HTTPSConnection
import json
import re
from tempfile import TemporaryDirectory

from adapter_runtime import run_adapter
from evidence_context import canonical
from ingestion import Scope, RawStore
from reference_series import ReferenceSeries

HOST = "api.worldbank.org"
TERMS = "https://www.worldbank.org/ext/en/legal/terms-conditions/datasets"
CHECKED_AT = "2026-12-23T00:26:56Z"
LIMIT = 32768
SCOPE = Scope("wdi", "api.worldbank.org/v2/country/indicator:source=2", "council-private-mrnev3")
# Reviewed indicator, unit, provider. Completion and gross enrollment can exceed 100%.
UIS = "UNESCO Institute for Statistics"
JMP = "WHO/UNICEF Joint Monitoring Programme"
SERIES = {
    "SH.DYN.MORT": ("Смертность детей до пяти лет", "на 1 000 живорождений", "UN IGME"),
    "SH.IMM.MEAS": ("Вакцинация детей 12–23 месяцев от кори", "%", "WHO / UNICEF"),
    "SH.MED.PHYS.ZS": ("Обеспеченность врачами", "на 1 000 жителей", "WHO / OECD / national sources"),
    "SH.XPD.CHEX.GD.ZS": ("Текущие расходы на здравоохранение", "% ВВП", "WHO"),
    "SE.PRM.CMPT.ZS": ("Завершение начальной школы", "% возрастной группы", UIS),
    "SE.SEC.ENRR": ("Валовой охват средним образованием", "%", UIS),
    "SE.XPD.TOTL.GD.ZS": ("Государственные расходы на образование", "% ВВП", UIS),
    "SE.ADT.LITR.ZS": ("Грамотность населения от 15 лет", "%", UIS),
    "SL.UEM.TOTL.ZS": ("Безработица по оценке МОТ", "% рабочей силы", "ILO ILOSTAT"),
    "SI.POV.GINI": ("Индекс Джини", "пункты (0–100)", "World Bank Poverty and Inequality Platform"),
    "SH.H2O.BASW.ZS": ("Как минимум базовый доступ к питьевой воде", "% населения", JMP),
    "SH.STA.BASS.ZS": ("Как минимум базовый доступ к санитарным услугам", "% населения", JMP),
}
TOPICS = {key: title for key, (title, _, _) in SERIES.items()}


@lru_cache(maxsize=1)
def _economies():
    return frozenset(ReferenceSeries().entities)


def _path(code, indicator):
    return f"/v2/country/{code}/indicator/{indicator}?source=2&format=json&mrnev=3&per_page=3"


def _review():
    def checked(result, link=TERMS):
        return dict(result=result, evidence_url=link, checked_at=CHECKED_AT)

    sample = "https://" + HOST + _path("ESP", "SH.DYN.MORT")
    return dict(vars(SCOPE), reviewer="Codex / docs/council-sources.md",
                access=checked("data_validated", sample), cost=checked("free_for_workload"),
                billing=checked("no_charge_possible", sample), terms=checked("ingestion_allowed"))


def _fetch(path, limit, reserve):
    reserve()
    connection = HTTPSConnection(HOST, timeout=10)
    try:
        connection.request("GET", path, headers={"Accept": "application/json",
                                                 "User-Agent": "CivilizationOS/1.0"})
        response = connection.getresponse()
        if response.status != 200:
            error = OSError(f"WDI HTTP {response.status}")
            if response.status == 429 or response.status >= 500:
                from council_clients import retry_seconds
                error.retry_after = retry_seconds(response.headers)
            raise error
        if response.getheader("Content-Encoding", "identity") != "identity":
            raise ValueError("unexpected WDI encoding")
        return response.read(limit + 1)
    finally:
        connection.close()


def _unique(pairs):
    obj = dict(pairs)
    if len(obj) != len(pairs):
        raise ValueError("duplicate WDI JSON key")
    return obj


def _parse(raw, code, indicator):
    doc = json.loads(raw.decode("utf-8-sig"), object_pairs_hook=_unique)
    if not isinstance(doc, list) or len(doc) != 2 or not isinstance(doc[0], dict):
        raise ValueError("invalid WDI envelope")
    meta, rows = doc
    # The MRNEV endpoint can return null sourceid even with source=2.
    if "sourceid" not in meta or meta["sourceid"] not in (None, 2, "2"):
        raise ValueError("unexpected WDI source")
    if meta.get("total") == 0 and rows in (None, []):
        return
    if (not isinstance(rows, list) or not 1 <= len(rows) <= 3 or meta.get("total") != len(rows)
            or meta.get("page") != 1 or meta.get("pages") != 1):
        raise ValueError("unexpected WDI page")
    title, unit, _ = SERIES[indicator]
    seen = set()
    for item in rows:
        if (not isinstance(item, dict) or item.get("countryiso3code") != code
                or not isinstance(item.get("indicator"), dict) or item["indicator"].get("id") != indicator
                or "value" not in item or not isinstance(item.get("date"), str)
                or not re.fullmatch(r"[0-9]{4}", item["date"])):
            raise ValueError("invalid WDI observation")
        year = int(item["date"])
        if year in seen or not 1960 <= year <= datetime.now(timezone.utc).year:
            raise ValueError("unexpected WDI year")
        seen.add(year)
        if item["value"] is None or item.get("obs_status") == "F":
            continue
        if item.get("obs_status") != "":
            raise ValueError("unknown WDI observation status")
        payload = dict(entity_namespace="wdi", entity=code, indicator=indicator, definition=title,
                       year=year, unit=unit, value=item["value"])
        yield dict(kind="observation", payload=payload, published_at=None, tags=[code, indicator])


def search(code, indicator, *, reserve):
    """Call reserve once immediately before the single HTTPS attempt, after admission."""
    if not isinstance(code, str) or not re.fullmatch("[A-Z]{3}", code) or code not in _economies():
        raise ValueError("unknown WDI economy")
    if not isinstance(indicator, str) or indicator not in SERIES:
        raise ValueError("unsupported WDI topic")
    path = _path(code, indicator)
    url = "https://" + HOST + path
    manifest = dict(source_id=SCOPE.dataset_id, url=url)
    with TemporaryDirectory(prefix="council-wdi-") as private:
        result = run_adapter(manifest, SCOPE, _review(), lambda limit: _fetch(path, limit, reserve),
                             lambda raw: _parse(raw, code, indicator), RawStore(private),
                             max_bytes=LIMIT, max_records=3)
    title, unit, provider = SERIES[indicator]
    output = []
    for row in result["records"]:
        payload = row["payload"]
        identity = ["wdi:2", code, indicator, payload["year"], payload["value"], unit]
        output.append(dict(id=sha256(canonical(identity).encode()).hexdigest(),
                           code=code, indicator=indicator, title=title, year=payload["year"],
                           value=payload["value"], unit=unit, url=url, retrieved_at=row["retrieved_at"],
                           raw_sha256=row["raw_sha256"],
                           attribution=f"The World Bank: World Development Indicators: {provider}"))
    return sorted(output, key=lambda item: item["year"], reverse=True)
