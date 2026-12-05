# education — research note

**Unit:** education (family Life, domain education, era 3)
**Batch:** b1 · **Generated:** 2026-12-05 · **Sources:** 8 (target 6–12)
**Scope:** Global and country; enrolment, completion, literacy, teachers and education spending.

## What this unit is

An inventory of open education data sources, not a set of estimates. The emphasis is on who produces the data, from what measurements, at what spatial and temporal resolution, under what access conditions, and where the series break. The unit deliberately mixes harmonised international series, a bulk data catalogue, two national administrative censuses and two report products, because no single source covers the full indicator set.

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

## Coverage map

- **Enrolment / completion / out-of-school:** UIS (001, 002) and World Bank EdStats (003, 004) are the primary global series. UDISE+ (006) and INEP (007) provide administrative counts from recognised school systems; GEM Report (008) discusses participation and equity.
- **Attainment:** OECD EAG 2026 (005) is the strongest attainment/completion source for OECD and partner economies; UIS carries harmonised attainment and completion indicators for a wider country set (001, 002).
- **Literacy:** no standalone open literacy series was found. Literacy is folded into UIS indicators and national census/survey reporting (001, 002, 006, 007). This is the main coverage hole in the unit.
- **Teachers:** UIS (001, 002), EdStats (003, 004), OECD EAG (005) and the two national systems (006, 007) all carry teacher counts, qualifications or shortages. Definitions differ sharply: trained, qualified, certified and paid are not the same variable.
- **Spending:** UIS and EdStats carry government expenditure on education (share of GDP, share of government expenditure, per-student variants); OECD EAG adds finance and governance of systems. National systems report budget execution rather than consolidated education spending.

## Definitional notes

- **Gross versus net enrolment:** gross ratios can exceed 100% because of over-age and under-age enrolment; net ratios restrict to the official age group. Do not compare a gross figure with a net figure without restating the definition.
- **ISCED 2011:** UIS and EdStats harmonise to ISCED 2011, but older series and some national systems use prior classifications. Pre-primary, upper secondary and tertiary boundaries have shifted over time.
- **Teachers:** "trained" usually means pre-service or in-service training completed; "qualified" usually means a minimum pedagogical qualification. OECD teacher-shortage measures are survey-based and not directly comparable to administrative counts.
- **Spending:** expenditure on education as a share of GDP depends on the GDP denominator and on whether the item is government expenditure only or includes private/foreign spending. Per-student figures require enrolment denominators that may be modelled.
- **Administrative versus survey data:** UDISE+ and Censo Escolar are school-reported administrative systems; they count registered institutions. Household surveys (MICS/DHS-type) capture schooling status but not school characteristics. The two are complementary, not interchangeable.

## Gaps and blind spots

- **No global school-level census:** subnational administrative data exist for some countries only; fragile and conflict-affected states are the weakest.
- **Informal and unrecognised providers:** private unrecognised schools, madrasas, open schooling and home education are unevenly captured. Administrative systems see what is registered.
- **Out-of-school children:** they appear in neither school censuses nor all surveys; literacy and attainment estimates for them are model-dependent.
- **Definitional drift:** gross/net, ISCED vintage, teacher qualification and expenditure denominators all move across sources and years.
- **Freshness:** EdStats catalog metadata is from January 2023 while the databank is being revamped; the OECD report page is a publication record, not a live data API.

## Verification log

- **Loaded and confirmed:** UIS Data Browser home (9,737,492 data points, 5,335 indicators, November 2026 release), UIS Bulk Data Download page (SDG 4 and OPRI CSV archives, November 2026), World Bank Data Catalog dataset page (4,000+ indicators, CC BY 4.0, metadata updated 22 January 2023), UDISE+ home (AY 2026-27 data completion, 14.67 million schools, Data Sharing Portal and API developer portal), INEP Censo Escolar microdados page (1995–2025 editions, 2025 updated July 2026), UNESCO GEM Report 2026 page.
- **Programmatic check:** World Bank API returned a valid record for `SE.XPD.TOTL.GD.ZS` with API metadata updated 11 November 2026; the indicator name was read from the response.
- **Partial / caveat:** OECD EAG 2026 page is JavaScript-rendered; the extraction returned only the title. Publication metadata (558 pages, 29 September 2026, DOI 10.1787/b4968bbc-en) came from the OECD publication record. Verified true at page/title level, confidence medium.
- **Blocked:** `apiportal.uis.unesco.org` returned a private/internal-network error from this environment, so the Data API is documented but not exercised.
- **Not found:** a standalone open literacy series. OECD Education and Skills Database page was not verifiable in this environment (tool billing error), so it is not included.

## What I would check next

Test the UIS Data API endpoint and rate limits on `apiportal.uis.unesco.org`, and compare EdStats indicator-level last-updated dates with the 2023 catalog metadata before citing any series. Also confirm the exact licence text for the UDISE+ and INEP microdata, which are recorded here as `unknown`.