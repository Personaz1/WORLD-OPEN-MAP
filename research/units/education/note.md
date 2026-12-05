# education — research note

**Unit:** education (family Life, domain education, era 3)
**Batch:** b1 · **Generated:** 2026-12-05 · **Sources:** 11 (target 6–12)
**Scope:** Global and country; enrolment, completion, literacy, teachers and education spending.

## What this unit is

An inventory of open education data sources, not a set of estimates. The emphasis is on who produces the data, from what measurements, at what spatial and temporal resolution, under what access conditions, and where the series break. The unit deliberately mixes harmonised international series, a bulk data catalogue, two national administrative censuses, two report products and three further producers — the IEA assessment repository, UNICEF's education database and the World Bank's Human Capital Index Plus — because no single source covers the full indicator set.

## Source inventory

| ID | Source / publisher | Type | Access | Coverage | Grade | Verified |
|---|---|---|---|---|---|---|
| education-001 | UIS Data Browser — UNESCO Institute for Statistics | portal | portal, Data API, bulk CSV | Global, country and aggregates | A | yes |
| education-002 | UIS Bulk Data Download Service — UNESCO | bulk | CSV archives, API | Global, country and aggregates | A | yes |
| education-003 | Education Statistics (EdStats) — World Bank Data Catalog | bulk | bulk download, portal | World Bank countries/economies, aggregates | A | yes |
| education-004 | World Bank Open Data API — World Bank | api | REST/JSON, bulk extracts | Global, country and aggregates | A | yes |
| education-005 | Education at a Glance 2026 — OECD (INES) | report | online/PDF, Data Explorer | OECD and partner economies | B | yes |
| education-006 | UDISE+ — Ministry of Education, Government of India | portal | portal, dashboard, GIS, archive, data-sharing, API | India, school-level collection | B | yes |
| education-007 | Censo Escolar microdados — INEP, Brazil | bulk | zip microdata by year | Brazil, basic education | B | yes |
| education-008 | 2026 Global Education Monitoring Report — UNESCO | report | online/PDF, data, Education Profiles | Global, country notes | B | yes |
| education-009 | IEA Data Repository — International Association for the Evaluation of Educational Achievement | portal | bulk (SPSS/SAS, R from PIRLS 2021), documentation | Participating countries/economies, student and school level | B | yes |
| education-010 | UNICEF DATA — Education | portal | portal, downloadable tables, Data Warehouse | Global, country and regional | B | yes |
| education-011 | Human Capital Index Plus (HCI+) — World Bank Data360 | portal | interactive charts, data downloads | 217 economies, country and regional | B | yes |

## Coverage map

- **Enrolment / completion / out-of-school:** UIS (001, 002) and World Bank EdStats (003, 004) are the primary global series; UNICEF DATA (010) adds out-of-school rates, attendance and completion with explicit definitions. UDISE+ (006) and INEP (007) provide administrative counts from recognised school systems; GEM Report (008) discusses participation and equity.
- **Attainment:** OECD EAG 2026 (005) is the strongest attainment/completion source for OECD and partner economies; UIS carries harmonised attainment and completion indicators for a wider country set (001, 002); HCI+ (011) adds expected years of schooling and learning-adjusted years of school as a composite.
- **Literacy:** literacy remains the weakest strand: there is no standalone open literacy series. UIS (001, 002) and UNICEF (010) carry adult and youth literacy rates as components of their broader sets, with national census and survey reporting behind them; administrative systems (006, 007) miss unrecognized and informal schools.
- **Teachers:** UIS (001, 002), EdStats (003, 004), OECD EAG (005) and the two national systems (006, 007) all carry teacher counts, qualifications or shortages; IEA's TEDS-M (009) adds teacher education and attitudes from an assessment survey. Definitions differ sharply: trained, qualified, certified and paid are not the same variable.
- **Spending:** UIS and EdStats carry government expenditure on education (share of GDP, share of government expenditure, per-student variants); OECD EAG adds finance and governance of systems. National systems report budget execution rather than consolidated education spending. HCI+ (011) is not a spending series.
- **Learning outcomes:** IEA's Data Repository (009) is the main open source of international assessment microdata (TIMSS, PIRLS, ICCS, ICILS, REDS, TEDS-M); HCI+ (011) harmonises assessment scores into expected years of schooling, learning-adjusted years of school and an education pillar score. Both inherit participation limits, so missing assessments are not evidence of low learning.

## Definitional notes

- **Gross versus net enrolment:** gross ratios can exceed 100% because of over-age and under-age enrolment; net ratios restrict to the official age group. Do not compare a gross figure with a net figure without restating the definition.
- **ISCED 2011:** UIS and EdStats harmonise to ISCED 2011, but older series and some national systems use prior classifications. Pre-primary, upper secondary and tertiary boundaries have shifted over time.
- **Teachers:** "trained" usually means pre-service or in-service training completed; "qualified" usually means a minimum pedagogical qualification. OECD teacher-shortage measures are survey-based and not directly comparable to administrative counts.
- **Spending:** expenditure on education as a share of GDP depends on the GDP denominator and on whether the item is government expenditure only or includes private/foreign spending. Per-student figures require enrolment denominators that may be modelled.
- **Administrative versus survey data:** UDISE+ and Censo Escolar are school-reported administrative systems; they count registered institutions. Household surveys (MICS/DHS-type) capture schooling status but not school characteristics. The two are complementary, not interchangeable.
- **Composite indexes:** HCI+ combines expected years of schooling, harmonised test scores, tertiary completion and health/employment outcomes into one number. Its education pillar is not an enrolment rate, and its harmonised test scores depend on which assessments a country participated in.

## Gaps and blind spots

- **No global school-level census:** subnational administrative data exist for some countries only; fragile and conflict-affected states are the weakest.
- **Informal and unrecognised providers:** private unrecognised schools, madrasas, open schooling and home education are unevenly captured. Administrative systems see what is registered.
- **Out-of-school children:** they appear in neither school censuses nor all surveys; literacy and attainment estimates for them are model-dependent.
- **Learning outcomes are assessment-dependent:** TIMSS/PIRLS/PISA and EGRA coverage is limited to participating countries and cycles; many low-income and conflict-affected states have no recent assessment, so harmonised scores are missing or modelled.
- **Definitional drift:** gross/net, ISCED vintage, teacher qualification and expenditure denominators all move across sources and years.
- **Freshness:** EdStats catalog metadata is from January 2023 while the databank is being revamped; the OECD report page is a publication record, not a live data API.

## Verification log

- **Loaded and confirmed:** UIS Data Browser home (9,737,492 data points, 5,335 indicators, November 2026 release), UIS Bulk Data Download page (SDG 4 and OPRI CSV archives, November 2026), World Bank Data Catalog dataset page (4,000+ indicators, CC BY 4.0, metadata updated 22 January 2023), UDISE+ home (AY 2026-27 data completion, 14.67 million schools, Data Sharing Portal and API developer portal), INEP Censo Escolar microdados page (1995–2025 editions, 2025 updated July 2026), UNESCO GEM Report 2026 page, IEA Data Repository (TIMSS, PIRLS, LaNA, ICCS, ICILS, REDS, CIVED, TEDS-M, SITES and the Reading Literacy Study; SPSS/SAS and R from PIRLS 2021), UNICEF DATA Education overview (literacy, out-of-school, attendance and completion definitions plus data pages), and World Bank Data360 HCI+ (17 indicators, 2010-2025, 217 economies, updated about two months before this review).
- **Programmatic check:** World Bank API returned a valid record for `SE.XPD.TOTL.GD.ZS` with API metadata updated 11 November 2026; the indicator name was read from the response.
- **Partial / caveat:** OECD EAG 2026 page is JavaScript-rendered; the extraction returned only the title. Publication metadata (558 pages, 29 September 2026, DOI 10.1787/b4968bbc-en) came from the OECD publication record. Verified true at page/title level, confidence medium. HCI+ is a composite index; the Data360 page confirms dataset-level metadata but not every indicator's licence, so it is graded B with medium confidence.
- **Licence caveat:** IEA, UNICEF and HCI+ pages loaded cleanly, but their data licences are recorded as `unknown` rather than guessed.
- **Blocked:** `apiportal.uis.unesco.org` returned a private/internal-network error from this environment, so the Data API is documented but not exercised.
- **Not found:** a standalone open literacy series. OECD Education and Skills Database page was not verifiable in this environment (tool billing error), so it is not included.

## What I would check next

Test the UIS Data API endpoint and rate limits on `apiportal.uis.unesco.org`, compare EdStats indicator-level last-updated dates with the 2023 catalog metadata before citing any series, and confirm the exact licence text for the UDISE+, INEP, IEA and UNICEF data, which are recorded here as `unknown`. Also check whether HCI+ offers a complete machine-readable download with a stable licence and a full country list.