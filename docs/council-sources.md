# Council lookup of World Development Indicators

The local council may read one annual indicator for one publisher economy per search. This is a private lookup. It sends the economy code and indicator to the World Bank. Questions, conversation history and local memory stay off this request.

## Access review of 23 December 2026 UTC

The World Bank [dataset terms](https://www.worldbank.org/ext/en/legal/terms-conditions/datasets) allow free access and extraction under the applicable dataset terms. Attribution to the Bank and providers, supplemental conditions and third-party exceptions apply. The linked indicator pages below each listed CC BY 4.0 at review. This review covers aggregate data from WDI only. It does not authorize redistribution, training a model, using provider APIs directly or collecting individual data.

The [Indicators API](https://datahelpdesk.worldbank.org/knowledgebase/articles/889392-about-the-indicators-api-documentation) supports [recent nonempty values through MRNEV](https://datahelpdesk.worldbank.org/knowledgebase/articles/898581-api-basic-call-structures). The council makes one unauthenticated HTTPS GET to the version 2 country endpoint, requesting source 2, JSON, three recent nonempty values and one page of three. No account or payment credentials are supplied. A local quota reservation precedes every attempt. There are no automatic redirects or retries inside this adapter. A 10-second socket timeout and 32 KiB body limit apply. These are client limits, with no assumption of an upstream quota.

The existing admission policy blocks missing, future or stale checks before quota reservation. The current review was recorded at 2026-12-23 00:26:56 UTC. To renew within the project's 30-day window, check terms, licensing and units on each page again, verify the keyless endpoint and record the time, evidence and result here. Update `CHECKED_AT` in `core/council_sources.py` only after successful review. Remove any indicator with conflicting terms from the allowlist. Changes to publisher terms are not detected automatically.

## Reviewed scope

| WDI metadata | Measure | Provider |
|---|---|---|
| [SH.DYN.MORT](https://data.worldbank.org/indicator/SH.DYN.MORT) | Under-five mortality per 1,000 live births | UN IGME |
| [SH.IMM.MEAS](https://data.worldbank.org/indicator/SH.IMM.MEAS) | Measles vaccination, % of children aged 12–23 months | WHO and UNICEF |
| [SH.MED.PHYS.ZS](https://data.worldbank.org/indicator/SH.MED.PHYS.ZS) | Physicians per 1,000 people | WHO, OECD and national sources |
| [SH.XPD.CHEX.GD.ZS](https://data.worldbank.org/indicator/SH.XPD.CHEX.GD.ZS) | Current health spending, % of GDP | WHO |
| [SE.PRM.CMPT.ZS](https://data.worldbank.org/indicator/SE.PRM.CMPT.ZS) | Primary completion, % of relevant age group | UNESCO UIS |
| [SE.SEC.ENRR](https://data.worldbank.org/indicator/SE.SEC.ENRR) | Gross secondary enrollment ratio, % | UNESCO UIS |
| [SE.XPD.TOTL.GD.ZS](https://data.worldbank.org/indicator/SE.XPD.TOTL.GD.ZS) | Government education spending, % of GDP | UNESCO UIS |
| [SE.ADT.LITR.ZS](https://data.worldbank.org/indicator/SE.ADT.LITR.ZS) | Literacy, % aged 15 and older | UNESCO UIS |
| [SL.UEM.TOTL.ZS](https://data.worldbank.org/indicator/SL.UEM.TOTL.ZS) | Modeled unemployment, % of labor force | ILO |
| [SI.POV.GINI](https://data.worldbank.org/indicator/SI.POV.GINI) | Gini index, 0–100 | World Bank Poverty and Inequality Platform |
| [SH.H2O.BASW.ZS](https://data.worldbank.org/indicator/SH.H2O.BASW.ZS) | At least basic drinking water, % of population | WHO/UNICEF JMP |
| [SH.STA.BASS.ZS](https://data.worldbank.org/indicator/SH.STA.BASS.ZS) | At least basic sanitation, % of population | WHO/UNICEF JMP |

## Semantics and verification

Economies must appear in the pinned WDI roster. World and regional aggregates are excluded. The response must match the requested economy and indicator. MRNEV can report a null source ID, observed even when requesting source 2. A conflicting source ID fails validation. Null observations and forecasts flagged F are omitted. An empty result means no eligible data returned. Remaining years can be nonconsecutive. A blank status does not establish finality or exclude modeling. Completion and gross enrollment ratios can exceed 100%.

The adapter uses the existing admission, ingestion and exchange SDK. A private temporary raw store is removed after validation. The returned normalized observation includes a fingerprint over source, economy, indicator, year, value and unit. Re-fetching unchanged observations preserves their identity. A separate SHA-256 identifies the exact response bytes. The timestamp is captured after transfer. Neither the observation year nor the retrieval timestamp proves an upstream publication date. A later API response may differ. The digest alone cannot reconstruct a discarded body.

A [direct Spain request](https://api.worldbank.org/v2/country/ESP/indicator/SH.DYN.MORT?source=2&format=json&mrnev=3&per_page=3) and an independent run through the adapter agreed on 3.2 per 1,000 live births for 2024. The adapter retrieved its response on 2026-12-23 at 00:29:02.413492 UTC with SHA-256 `e913156ac5de40948a1f97ea63992bb8fa74d29c0732e6300a26752aa26583d5`. This checks one indicator and economy against the publisher, without independently validating the underlying estimate.

Offline regression command from the repository root

```sh
python3 -m unittest discover -s core -p 'test_council_sources.py' -v
```

The five tests use synthetic responses and a mocked HTTPS connection. They check admission and quota order, identity and counts, missing data, fingerprint stability, malformed records and redirects.
