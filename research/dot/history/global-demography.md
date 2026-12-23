# Global annual demography, World Bank WDI

**Issue #4 live run: 6 December 2026 UTC.** Exact series `SP.POP.TOTL` with `source=2`. [Verification, yearly/economy coverage, roster and source hashes](../verification/global-demography-results.json) · [three attributed example rows](samples/wdi-population-minimal.json).

| Publisher category | Members | Returned rows | Numeric | Explicit null | Not returned in requested range |
|---|---:|---:|---:|---:|---:|
| Country/economy | 217 | 14,322 | 14,292 | 30 | 217 |
| Publisher aggregate | 49 | 3,234 | 3,168 | 66 | 49 |
| Unclassified | 0 | 0 | 0 | 0 | 0 |

All 266 source-roster members returned 66 rows, 1960–2025. No 2026 rows were returned, so all 266 missing slots are recorded, not imputed. No F forecast status or nonempty API unit occurred in this run; the raw fields are retained and the pipeline handles F separately. Semantic unit: persons; method: annual midyear de facto population **estimate**. WDI does not identify a forecast scenario here. Do not mix with UN WPP forecasts.

**Roster and completeness.** The verified 266-item [WDI source-specific dimension](https://api.worldbank.org/v2/sources/2/country?format=json&per_page=300&page=1) defines membership. The 296-item [publisher country endpoint](https://api.worldbank.org/v2/country?format=json&per_page=300&page=1) supplies region classification. We exclude its 30 non-members rather than treat them as missing WDI countries. Aggregates use publisher region NA / Aggregates, never code length. Among 17,556 rows, 330 with blank countryiso3code (five aggregates) were joined to unique provider two-character aliases, recorded explicitly in the roster. No guessed geometry or sovereignty classification. Rows with unrecognized or ambiguous code fail rather than disappear.

**Observed workload:** 21 logical GETs, including 18 observation pages (size 1,000, page 18 with 556), ~3,654,839 successful response bytes in ~97 seconds, up to 3 concurrent requests. Reported `lastupdated=2026-11-11` consistent across all observation pages, not an individual figure's date. Default guard: 24 logical requests, per-body upper bound 4 MB, max successfully retained response bodies 15 MB, at most one retry per request and bounded Retry-After. Logical request count and body bytes do not include failed/retried traffic. Check reported source, revision, totals, duplicates and total successful bytes before replacing the output pointer. No fixed publisher quota or SLA verified; this is a bounded batch, not a browser or recurring fetch rate. [API call structures](https://datahelpdesk.worldbank.org/knowledgebase/articles/898581-api-basic-call-structures) · [country API](https://datahelpdesk.worldbank.org/knowledgebase/articles/898590-country-api-queries).

**Private files and attribution:** primary `annual-series.json` retains the exact `civilization_os_wdi_annual_series_v1` shape and contains only source-classified economies. `aggregates.json` and `unclassified.json` use the same schema separately; `publisher-roster.json` and `coverage.json` carry the explicit classification and complete observed/missing counts by year/economy. Within each read, keep returned null, numeric zero and omitted row distinct. Raw page bodies and normalized tables remain local; a content-addressed vintage plus retrieval ID carries checksums and allows later audit. [World Bank revision policy](https://datahelpdesk.worldbank.org/knowledgebase/articles/114939-how-are-revisions-managed).

The [exact indicator](https://data.worldbank.org/indicator/SP.POP.TOTL) is marked CC BY 4.0, subject to [supplemental World Bank dataset terms](https://www.worldbank.org/ext/en/legal/terms-conditions/datasets) and any contrary upstream-specific exceptions. Credit **The World Bank: World Development Indicators, Population, total (SP.POP.TOTL): UN Population Division, national statistical offices, Eurostat and UN Statistics Division, as listed in indicator metadata**. Include vintage, data/source links, [licence](https://creativecommons.org/licenses/by/4.0/) and changes; pass through terms where required. Independent raw holdings of named agencies are not covered by this statement. No public raw bulk release was made.

```sh
umask 077
tmp=$(mktemp -d)
python3 research/dot/scripts/fetch_global_demography.py --out "$tmp/world-bank" --first 1960 --last 2026
python3 research/dot/scripts/test_issue4.py -v
```

The example range is intentionally pinned. New all-year snapshots should use an explicitly reviewed year window and never fill missing WDI values from another back series. Preserve a frozen report before comparing a later release.
