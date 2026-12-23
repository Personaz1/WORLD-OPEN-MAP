# Six comparable WDI annual indicators — Issue #5

**Live sample: 2026-12-06 UTC** · [verified metadata, sample coverage and hashes](../verification/wdi-indicator-results.json) · [seven attributed example rows](samples/wdi-indicators-minimal.json) · [proposed contract](wdi-multi-indicator-contract.json).

This is a fixed **eight-publisher-economy** sample (ESP, IND, KIR, PSE, BRA, ZAF, NOR, XKX) scoped against the Issue #4 WDI source roster. It is not a worldwide download. The sample preserves the publisher identifiers; no modern geographic assignment or sovereignty claim. Main population-v1 envelope is unchanged.

| Exact WDI source=2 series | Unit and interpretation | Numeric / null in sample | Latest numeric year(s) sampled |
|---|---|---:|---|
| [NY.GDP.MKTP.CD](https://data.worldbank.org/indicator/NY.GDP.MKTP.CD) | Total nominal GDP, current USD (API raw amount, not the chart's millions scaling). Exchange rates and inflation make nominal changes non-comparable to real growth. | 436 / 92 | 2025 |
| [NY.GDP.PCAP.PP.KD](https://data.worldbank.org/indicator/NY.GDP.PCAP.PP.KD) | Real GDP per person at PPP, **constant 2021 international dollars**. Not current USD or nominal GDP per person. Keep base year separate; same code can be rebased. [ICP](https://www.worldbank.org/en/programs/icp/faq). | 266 / 262 | 2025 |
| [SP.DYN.LE00.IN](https://data.worldbank.org/indicator/SP.DYN.LE00.IN) | Years, period life expectancy at birth for both sexes using prevailing mortality rates. Not observed average age at death or a cohort projection. | 490 / 38 | 2024 |
| [SP.URB.TOTL.IN.ZS](https://data.worldbank.org/indicator/SP.URB.TOTL.IN.ZS) | % of total population in urban areas under national definitions. Not percentage of built-up land or a harmonized DEGURBA measure. [UN WUP definitions](https://population.un.org/wup/faqs). | 528 / 0 | 2025 |
| [EG.ELC.ACCS.ZS](https://data.worldbank.org/indicator/EG.ELC.ACCS.ZS) | % of population with electricity access, SDG 7.1.1. Not consumption, installed capacity or uptime. [SDG methodology](https://unstats.un.org/sdgs/metadata/files/Metadata-07-01-01.pdf). | 229 / 299 | 1999 or 2024 |
| [IT.NET.USER.ZS](https://data.worldbank.org/indicator/IT.NET.USER.ZS) | % of the covered population who used the internet in the previous 3 months, anywhere/device. Not subscriptions or physical coverage. Credit ITU. | 229 / 299 | 2018, 2023, 2024, 2025 |

**Actual run:** Requested 1960–2026. Each indicator returned 528 rows, one per 1960–2025 for each of the eight economies. In total 3,168 rows, 2,178 numeric, 990 explicit nulls; 48 requested slots not returned (2026, all six × eight). Native `unit` and `obs_status` were blank throughout; preserve these blanks, derive semantic units from verified titles/metadata and do not infer direct observation or forecast. Code handles explicit F as provider-flagged forecast. Do not mix with WPP. Per-year and per-economy coverage, null years and missing omitted years are in the verification file. For example, XKX's late-available electricity and internet figures in this run were **1999** and **2018** respectively, not modern estimates. Prefer a confirmed common year when comparing, or label dates on each value.

Source vintage reported `2026-11-11`, common across ten complete observation pages. Actual successful run: 18 logical GETs including metadata/rosters, 854,628 successful response-body bytes (724,233 for observation pages), ~25.9 s in the tested cloud. Max three parallel requests, bounded successful bodies to 6 MB, helper at most one retry per request. The combined endpoint returned `sourceid:null` even with explicit source parameter; each individual metadata response independently identifies source 2. First run rejected the null response header; the revised policy preserves it and checks per-indicator source and exact title/base, row membership and unchanged pagination metadata. [World Bank multiple indicators](https://datahelpdesk.worldbank.org/knowledgebase/articles/1886674-new-features-and-enhancements-in-the-v2-api) · [Revision semantics](https://datahelpdesk.worldbank.org/knowledgebase/articles/114939-how-are-revisions-managed).

**Worldwide planning estimate only:** 266 publisher geography codes (including aggregates, as in Issue #4) × 66 returned years × 6 yields ~105,336 rows, ~106 observation pages at 1,000 plus eight metadata/roster GETs, ~24.1 MB observation response bodies at the measured sample rate. Counts can differ if provider coverage/paging changes; 67 requested years would leave up to 106,932 grid cells. No connector price or numerical provider quota/SLA assumed. Keep global retrieval a separately reviewed release-driven batch with backing store and no per-user upstream calls.

**License:** all six exact linked WDI indicator cards display CC BY 4.0. Apply [World Bank dataset terms](https://www.worldbank.org/ext/en/legal/terms-conditions/datasets), attribution to World Bank WDI **and named source agencies**, change notice, source/vintage links and any listed third-party exceptions. For internet, exact WDI license is not a license to [import raw ITU DataHub under the same terms](https://datahub.itu.int/about/) (direct ITU terms distinct, including NC/SA). No raw bulk WDI mirror or blanket release approval in this change. Preserve provider sources and per-indicator methodology/precision when comparing or distributing.

```sh
umask 077
tmp=$(mktemp -d)
python3 research/dot/scripts/fetch_wdi_indicators.py --out "$tmp/wdi-six" \
  --economies ESP IND KIR PSE BRA ZAF NOR XKX --first 1960 --last 2026
```

Local output contains raw page/metadata checksums, normalized sample and frozen provenance archived by digest. Repository carries coverage counts and tiny attributed projections only, not the full numeric sample or a global population replacement.
