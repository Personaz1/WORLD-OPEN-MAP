# Unit `conflict` — research note

**Unit:** `conflict` · **Family:** Society · **Domain:** conflict · **Era:** 3
**Scope:** conflict events, casualties, terrorism, military spending, arms and military data.
**Sources:** 10 (contract minimum 6, target 6–12). All URLs were loaded on 2026-12-05; no login, paywall or access bypass was used.
**Files:** `sources.json` (10 rows, 5 gaps, 3 contradictions).

## What is covered

| # | Source | Indicator | Coverage | Access / license | Grade | Main blind spot |
|---|--------|-----------|----------|------------------|-------|-----------------|
| 001 | ACLED | Political violence and conflict events | Global, 1997 start with uneven country dates; event-level | myACLED account, access-tier gated; free; TOU/attribution | B | Reported minimum fatalities; reporter-dependent coverage; includes protests/riots |
| 002 | UCDP GED 26.1 | Georeferenced organized-violence events | Global, 1989–2025, village-level where possible | Free bulk/API, no registration; CC BY 4.0 | B | UCDP's organized-violence definition only; fatality estimates, not counts |
| 003 | UCDP/PRIO Armed Conflict 26.1 | State-based conflict episodes and conflict-years | Global, 1946–2025 | Free bulk/API, no registration; CC BY 4.0 | B | Intensity threshold; state-based only; not event counts |
| 004 | GTD (1970–2020) | Terrorist incidents | Global, 1970–2020, final release 2022 | EULA acceptance; free for non-commercial research only; no redistribution | C | Stops in 2020; media bias; 1993 missing; analytic 'terrorist' label |
| 005 | SIPRI Military Expenditure | Military expenditure | Global, 1949–2025; world totals from 1988 | Free bulk Excel; non-commercial with attribution; commercial licensed | B | Open-source estimates; definition differs from NATO; sparse countries |
| 006 | SIPRI Arms Transfers | Major conventional arms transfers | Global, 1950–2025 supplier-recipient dyads | Free bulk; non-commercial with attribution; commercial licensed | B | Major arms only; TIV is not contract value; agreements vs deliveries |
| 007 | UNROCA | Declared arms transfers and holdings | Global, 1991–present, reporting states only | Free portal/database; UNODA terms; voluntary declarations | B | Voluntary and unverified; many missing years/categories; not a total |
| 008 | UNODC intentional homicide | Intentional homicide victims | Country/city/regional/global, 2015–2024 table, imputations to 2000 | Free portal/bulk; UNODC terms | B | Crime data, not conflict data; imputation; reporting differences |
| 009 | NATO defence expenditure | Core defence expenditure and investment | NATO members, 2014–2026 (later years estimates); 1949+ series available | Free Excel/PDF; NATO terms | A | Members only; agreed definition differs from SIPRI; 2025–26 projections |
| 010 | GDELT 2.0 events | Automated news event coding | Global, 1979 (1.0) / 2015 (2.0) to present, 15-minute updates | Free bulk/BigQuery/Analysis Service; open-data terms | C | Algorithmic false positives/negatives; mentions are not verified events |

## What is strong

- **UCDP is the best base for organized violence.** Versioned releases (26.1), explicit codebook, CC BY 4.0, no registration, and a documented API. The separation into GED, one-sided violence, non-state conflict and conflict-year datasets lets a researcher avoid the common error of adding event counts to conflict counts.
- **SIPRI is the best base for military spending and arms flows.** Consistent annual series, open-source method stated on the page, bulk Excel, and a clear commercial-use boundary. The Milex page also states the 1988 world-total limitation, which is exactly the kind of caveat that prevents bad aggregation.
- **NATO is the strongest intergovernmental row.** Official Allied reporting, annual updates, historical coverage, free bulk tables. Its narrow membership is a feature for its question (Alliance burden-sharing), not a flaw.
- **UNODC adds a crime-and-violence lens** that the conflict-event datasets do not provide, with ICCS coding and disaggregation by mechanism, relationship and demographics.
- **ACLED is the most useful subnational, near-real-time event layer**, with admin2/city attributes and a documented API. Its access tier is the main friction.

## What is shaky

1. **GTD is a historical archive, not a current source.** It ends in 2020; any post-2020 terrorism analysis needs a different source and should not claim continuity. Its EULA also forbids redistribution, so it is not suitable as an open derived dataset.
2. **ACLED access is tiered.** The public landing page is free, but the API and export depth depend on the myACLED account level. I verified the landing and download pages, not a live authenticated query.
3. **UNODC imputes missing country values.** The metadata explicitly imputes at the country rate when a country has no data for a year. That is reasonable for regional aggregates but can create a smooth series where local reality is spiky.
4. **UNROCA is a transparency instrument.** UNODA states 175 Member States have reported at least once, and estimates that the Register captures about 90% of the volume of the global arms trade — but that is an estimate about reporting coverage, not a verified total. Many states report only some years or partial categories.
5. **NATO 2025–2026 are estimates.** The page labels them estimates; any 2026 ranking is a projection.
6. **GDELT is a news-mention layer.** It is excellent for scale and exploratory trend work, but CAMEO-coded events and mention counts are not ground truth. It should not be presented as a casualty or conflict dataset.
7. **IISS Military Balance is absent by design.** It is the obvious force-structure reference but is paywalled. I recorded it as a `no_open_access` gap rather than an unverified row.

## Gaps recorded

- `systematic_bias` — the four event/violence sources measure different constructs; none is an all-cause verified violence death series.
- `no_open_access` — IISS Military Balance force-structure data are commercially published; no open equivalent.
- `not_fresh` — GTD ends in 2020 with no open equivalent of comparable definitional breadth.
- `geographic_hole` — UNROCA's voluntary reporting leaves systematic holes, especially in states with weak reporting capacity.
- `definitional_drift` — NATO and SIPRI defence expenditure definitions differ; SIPRI itself warns its data may not match NATO.

## Contradictions recorded

- NATO vs SIPRI definitions and methods; SIPRI states the series may not match.
- GTD's 2020 endpoint vs ACLED/UCDP's continuation: a structural break at the 2020/2021 boundary.
- UNODC homicide includes criminal homicide and is not a conflict-fatalities series.

## What I would check next

1. Re-check ACLED's country/time-period coverage page and API access tier; the 2022 coverage PDF is old and the platform has changed.
2. Run a SIPRI-versus-NATO comparison for the same countries and year (2025) to size the definitional gap, and decide whether a reconciliation note or a single-series rule is needed.
3. If the unit grows, look for an open post-2020 terrorism source and an open force-structure/personnel source; both are the largest remaining holes.

## Verification log

- Loaded and read: ACLED download data and download data-files pages; UCDP Dataset Download Center; GTD about and download/EULA pages; SIPRI Military Expenditure and Arms Transfers pages; UNODA UNROCA page; UNODC intentional homicide data portal; NATO defence expenditure topic page; GDELT data page.
- Not verified: live authenticated ACLED API query, live UNROCA database query, and any bulk file download (licensing/account requirements). Those are recorded in the relevant caveats, not as `verified: true` claims about data content.
- No numeric indicator values were copied into this note; only coverage years, versions and access mechanics that the pages state explicitly.