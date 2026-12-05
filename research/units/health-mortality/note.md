# health-mortality — research note

**Unit:** health-mortality (family: Life; domain: mortality; era: 3)
**Scope:** global, country and where available subnational — life expectancy, under-5 and maternal mortality, cause-of-death estimates.
**Produced:** 2026-12-05 (UTC). **Sources:** 9, all opened and verified in this session.
**Contract:** research/CONTRACT.md v1.0. This is a source inventory, not a statistics product: no data values are reported here.

## What I covered

Nine primary or near-primary producers, chosen to cover each part of the brief rather than to maximise count:

| ID | Source | Indicator covered | Spatial | Temporal | Grade | Verified |
|---|---|---|---|---|---|---|
| 001 | WHO data.who.int — MMR (AC597B1), UN MMEIG | Maternal mortality ratio | Country, 183 countries/areas | 1999–2022; 3–5 year rounds | A | yes |
| 002 | WHO Mortality Database | Raw cause-of-death VR records | Country, reporting areas only | Annual; ICD-7 to ICD-10 | A | yes |
| 003 | WHO Global Health Estimates 2023 | Cause-specific mortality, life expectancy | Country and aggregates | 2000–2023 | A | yes |
| 004 | IHME GBD 2023, GBD Results Tool | Cause of death, life expectancy, risk factors | 204 countries + 811 subnational | 1990–2023 | B | yes |
| 005 | UN IGME (CME Info) | Neonatal, infant, under-5, stillbirth, child/adolescent cause of death | Country, all countries | Annual; 2025 round | A | yes |
| 006 | UN WPP 2024 | Life expectancy, age-specific mortality, life tables | 237 countries/areas | 1950–2023, projections to 2100 | A | yes |
| 007 | World Bank WDI | Life expectancy and standard mortality indicators | Country | 1960–2024 | B | yes |
| 008 | Human Mortality Database | Period/cohort mortality, life tables | 41 developed countries | 1751–2025 | B | yes |
| 009 | The DHS Program | Survey-based child, adult and maternal mortality | Country, 90+ countries | Survey rounds | B | yes |

## How I verified

Each URL was loaded directly, not taken from a search snippet. The pages supplied the fields that matter most: coverage, temporal range, compilation method, licence and update cadence. The WHO MMR page gave explicit metadata (indicator code AC597B1, 183 countries, 1999–2022, 10 April 2025 update, every 3–5 years, CC BY 4.0 with a binding addition). The WHO Mortality Database page confirmed the raw-file structure, ICD revisions, the non-commercial clause and the completeness/coverage caveat. The GHE 2023 page confirmed the 2000–2023 window, the 2026 release and the explicit statement that the series is not comparable with earlier rounds. The IGME page confirmed the 2025 round (18 March 2026) and the stillbirth/adolescent extension. WPP confirmed 237 countries, the 2024 revision and the 1950–2100 span. WDI confirmed CC BY 4.0, the API and the 1960–2024 span. HMD confirmed the 41-country developed-country sample, the 1751 start and the zipped bulk files. DHS confirmed registration, the BR/SR recodes used for mortality, and the academic-research licence.

I did not test every API endpoint or download a file; `access` describes what the landing page documents, not a successful pull.

## What the supply looks like

**Two generation methods, not one.** Vital registration (MDB) records deaths as they are certified. Everything else — GHE, GBD, IGME, WPP mortality, DHS estimates — is modelled, synthesized or survey-retrieved. A map that mixes a raw VR layer with modelled layers without labelling them will imply a consistency that does not exist. MDB is the only row here that is primarily a record of events rather than an estimate, and even it is adjusted by WHO for incompleteness and coverage.

**Cause of death is the weakest link.** MDB is only as good as national coding and as complete as registration; ill-defined and unknown codes vary systematically across countries and over time. GHE and GBD redistribute garbage codes by model, which is defensible but not transparent at the level of a single country-cause cell. There is no open source that gives complete, annual, cause-specific mortality for every country.

**Maternal mortality is the hardest indicator in the set.** MMR depends on a 42-day window, on identifying pregnancy-related deaths at all, and on a denominator of live births. Where registration is weak, the estimate is driven by surveys, sibling histories and model priors. The WHO indicator metadata explicitly reports no confidence intervals for the downloadable series; that is a material limitation for mapping and should be checked before use.

**Child mortality is the best-instrumented part of the domain.** IGME combines VR, censuses and household birth histories with Bayesian models and publishes uncertainty. It is the natural reference for under-5 and neonatal mortality, with the caveat that it revises the whole series each round and that cause-of-death estimates are published separately.

**Life expectancy is reliable at country level, fragile at the margins.** WPP and GHE both produce period life expectancy from harmonized inputs; they differ in method, inputs and revision history. WDI is a convenient API delivery layer, not an independent measurement. HMD is excellent for the 41 countries it covers and useless for the rest.

## Licensing and reuse — read before building anything

- **GBD (004)** is the most capable dataset and the least free for a commercial map: IHME's free-of-charge non-commercial user agreement. Commercial use needs separate permission.
- **WHO Mortality Database (002)** is research-use only, with no implied redistribution rights.
- **DHS (009)** requires registration and is free for legitimate academic research; HIV and GPS data carry special terms.
- **HMD (008)** follows open data principles but its terms still need checking for redistribution and commercial use.
- **WHO data.who.int (001)** is CC BY 4.0 plus a binding addition (arbitration, no endorsement implication) — not a plain CC BY.
- **WPP (006)** and **WDI (007)** are the most straightforward: UN attribution terms and CC BY 4.0 respectively.

For an open map, the practical fallback is WPP/WDI for country aggregates and IGME for child mortality, with GBD used for analysis under its terms rather than redistributed as map tiles.

## Gaps recorded

1. **No open access for annual cause-specific global mortality** — GBD is non-commercial; WHO rounds are research-use or periodically released.
2. **Subnational hole** — HMD covers 41 developed countries; GBD 811 locations is uneven; there is no global subnational VR file.
3. **Systematic bias** — registration is weakest where mortality is highest, so VR-based views understate burden.
4. **Definitional drift** — 42-day MMR window, varying stillbirth/neonatal definitions, and probability-versus-count for under-5 mortality.
5. **Not fresh** — MMR every 3–5 years, GHE roughly every 5–6 years; only WPP/WDI/HMD/surveys give annual or event-based currency.

## Contradictions to respect

- GHE 2023 explicitly says its 2000–2023 estimates are **not comparable** with previously released WHO estimates. Do not splice rounds.
- GBD 2023 and GHE 2023 are independent models of the same period and will differ. Pick one series per map and name the producer and round.

## What I would check next

1. Pull the actual `data.who.int` API/CSV for AC597B1 and confirm whether uncertainty intervals exist outside the report — the metadata's "no confidence intervals" is the single most consequential open question for this unit.
2. Test IHME GBD Results Tool downloads for login/account requirements and confirm the commercial-use boundary in writing.
3. Confirm the exact country/territory count and download file list in GHE 2023 (the landing page does not state them).

## Caveats

- I verified landing pages and metadata, not data values, licensing files or API responses beyond what the pages state.
- The IGME and GHE licence fields are described from general UN/WHO open-data practice; per-download terms should be confirmed.
- No access was attempted behind any login, paywall or geo-block; DHS registration is the only gated access and was not exercised.