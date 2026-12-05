# Unit `governance` — research note

**Family:** Society · **Domain:** governance · **Era:** 3 · **Sources:** 9 (minimum 6)

I mapped the open supply side for governance, corruption, rule of law, elections and public administration, prioritizing producer pages over aggregators. Nine sources cover the main index families: six perception/composite governance datasets (World Bank WGI, V-Dem, TI CPI, WJP, Freedom House, Afrobarometer) and three process/accountability data products (UN E-Government Survey/EKAP, International IDEA Voter Turnout Database, Open Budget Survey). I loaded every landing page and checked the coverage, method and update claims they state (for WGI, the linked 2026 methodology PDF supplied the method and 1996–2025 coverage). I did not download datasets, exercise APIs, or verify file-level licences.

## Sources at a glance

| ID | Source (publisher) | What it measures | Coverage / cadence | Grade | Access and licence status |
|----|--------------------|------------------|--------------------|-------|---------------------------|
| governance-001 | Worldwide Governance Indicators (World Bank Group DECIG) | Six perception-based governance dimensions, including rule of law and control of corruption | 200+ economies, 1996–2025; annual (biennial before 2002; 2025 methodology review) | B | Portal, bulk, API, reproducibility package. World Bank open data terms; verify WGI-specific reuse. |
| governance-002 | V-Dem Dataset v16 (V-Dem Institute, University of Gothenburg) | 531 democracy indicators, 251 indices and 62 external indicators; expert-coded | 202 country units from 1789; v16 March 2026 | B | Bulk downloads (STATA/CSV/R/SPSS), codebook, R package. CC BY-SA 4.0 confirmed. |
| governance-003 | Corruption Perceptions Index 2025 (Transparency International) | Perceived public-sector corruption, 0–100 and rank | 182 countries/territories; 2025 edition (2024 data year), annual | C | Portal and country downloads. Licence unknown on the landing page. |
| governance-004 | WJP Rule of Law Index 2026 (World Justice Project) | Eight rule-of-law factors and subfactors: justice, rights, enforcement, constraints on power | 143 countries/jurisdictions; 2026 edition, annual | C | Portal and data downloads. Licence unknown; verify. |
| governance-005 | UN E-Government Survey 2024 / EKAP (UN DESA, DPIDG) | EGDI from telecommunication, human-capital and online-service components; LOSI for cities | 193 Member States; biennial (2024 is 13th) | A | EKAP data centres, bulk annex tables, comparisons. UN terms of use; verify dataset terms. |
| governance-006 | Voter Turnout Database (International IDEA) | Turnout over registered voters and over voting-age population | National presidential/parliamentary and EP elections since 1945; event-driven, continuously updated | B | Portal, full-database Excel export, advanced search. Licence unknown; verify. |
| governance-007 | Afrobarometer survey data | Attitudes to democracy, governance, corruption, trust, rights and services | Multiple African countries; rounds from 1999, irregular | B | Country/merged/geocoded datasets, codebooks, online analysis tool. Data-use and access policy; free for non-commercial research with attribution. |
| governance-008 | Open Budget Survey (International Budget Partnership with civil society partners) | Budget transparency, public participation and legislative/audit oversight | Multi-country global editions; 2025 edition covered 33 Sub-Saharan African countries; irregular (2–3 years) | C | Portal, custom report and CSV/Excel downloads. Licence unknown; verify. |
| governance-009 | Freedom in the World 2026 (Freedom House) | 25 political-rights and civil-liberties indicators, 0–100 and status | 195 countries and 13 territories (208 assessed); 2026 edition (2025 reporting year), annual | C | Portal, country narratives, data on request. Free for personal/academic/nonprofit; commercial use requires permission. |

## What the set is good for

- **Cross-national comparison of governance perceptions and expert-coded democracy.** WGI, V-Dem, CPI, WJP and Freedom House each provide a country-level series, but they are not interchangeable (see contradictions).
- **Elections.** IDEA's Voter Turnout Database is the only source here that is primarily an electoral-operations dataset; it measures turnout, not integrity or vote choice. V-Dem adds electoral-democracy components.
- **Public administration / digital government.** The UN E-Government Survey is the only explicitly administrative/administrative-framework source; it assesses online service presence and capacity, not delivery outcomes.
- **Budget accountability.** The Open Budget Survey is the only source here focused on the budget cycle (transparency, participation, oversight) rather than general governance.
- **Citizen-level perceptions.** Afrobarometer is the only source here with individual-level survey data and subnational/geocoded samples, though coverage is African and round-specific.

## Where it breaks

- **Perception is the dominant measurement model.** WGI, CPI, WJP and Freedom House are built from surveys, expert assessments or analyst judgment. V-Dem is expert-coded and modelled. None directly observes corruption, administrative capacity or service delivery. Treating their scores as incidence or performance would be a category error.
- **No global administrative-capacity dataset.** There is no open source here for procurement integrity, tax administration, civil-service capability or public-service delivery at consistent global scale. Public administration is mostly documented in country reports, audits and administrative records that are not machine-comparable.
- **Subnational coverage is thin.** WGI and V-Dem operate nationally; Afrobarometer is the only subnational/geocoded source, and only for some countries and rounds. National indices cannot support subnational claims.
- **Definitions and vintages differ.** Scales range from 0–100 perceptions to 0–1 factor scores to expert-coded latent indices. Method reviews (notably WGI 2025) and edition changes break time series. Cross-source country comparisons require a common panel and explicit vintage.
- **Election data are narrow.** IDEA provides turnout only; it has no vote choice, party results, fraud or integrity measures, and no voter disaggregation. V-Dem's electoral components are expert-coded, not administrative records.
- **Access and licensing are uneven.** All nine are free to view/download, but only V-Dem's CC BY-SA 4.0 is confirmed. CPI, WJP, IDEA, OBS and Freedom House either do not state reuse terms on the landing page or restrict commercial use (Freedom House explicitly). The WGI data-catalog page returned only navigation metadata, so its edition vintage is the least certain field here.
- **Network access issues.** The World Bank publication page and `un.org/e-government` returned HTTP 403 to automated fetches; I used the World Bank Data Catalog page and the UN EKAP report page instead. The WGI 2026 methodology PDF was loaded successfully and supplies the method and 1996–2025 coverage.

## Structured gaps

1. **Systematic bias (global):** every source measures perceptions, expert assessments or analyst judgment rather than observed behaviour; source selection and coder/analyst bias are inherited.
2. **No data (global):** no open source measures administrative capacity, procurement integrity, tax administration or service delivery at consistent global scale; e-government assesses online presence, not performance.
3. **Geographic hole (subnational):** most series are national; Afrobarometer is the only subnational/geocoded source and not for every country or round.
4. **Definitional drift (global):** different constructs and scales (0–100 perceptions, expert-coded indices, 0–1 factor scores) plus method/weight revisions; cross-index comparisons are not like-for-like.

## Contradictions / non-comparabilities

- The CPI's 0–100 perception score and the WGI's Control of Corruption (normal units or 0–100 absolute scale with confidence intervals) are not interchangeable: CPI is a composite of expert and business sources on perceived public-sector corruption, while WGI aggregates citizen, firm and expert surveys on a different scale and model.
- V-Dem's liberal democracy index and Freedom House's 0–100 freedom score are different constructs built from different evidence: V-Dem is expert-coded indicator data with a measurement model, while Freedom House is analyst-assigned scores from 25 indicators. Agreement is not expected at the level of every country-year.

## Verification log

- Loaded and confirmed: `https://datacatalog.worldbank.org/dataset/worldwide-governance-indicators` (dataset page; method and 1996–2025 coverage confirmed on the linked 2026 methodology PDF).
- Loaded and confirmed: `https://www.v-dem.net/data/the-v-dem-dataset` (v16, March 2026, 531 indicators/251 indices/62 external, CC BY-SA 4.0).
- Loaded and confirmed: `https://www.transparency.org/en/cpi` (2025 edition, 182 countries/territories, 0–100).
- Loaded and confirmed: `https://www.worldjusticeproject.org/rule-of-law-index` (2026 edition, 143 countries/jurisdictions).
- Loaded and confirmed: `https://ekap.desa.un.org/Reports/Detail/1` (2024 Survey, 193 Member States, EGDI/LOSI).
- Loaded and confirmed: `https://www.idea.int/data-tools/data/voter-turnout-database` (since 1945, national and EP elections, Excel export, VAP/registration caveats).
- Loaded and confirmed: `https://afrobarometer.org/data/` (country/merged/geocoded datasets, codebooks, online analysis tool, data-use policy).
- Loaded and confirmed: `https://www.openbudgetsurvey.org/` (three dimensions, 2006 launch, 2025 edition's 33-country Sub-Saharan Africa round, download page).
- Loaded and confirmed: `https://freedomhouse.org/report/freedom-world` (195 countries/13 territories, 208 assessed, 25 indicators, data-use and commercial-permission terms).
- Not loaded (403): World Bank publication page and `un.org/e-government`; noted rather than cited as sources.

## What I would check next

Test the WGI Data Catalog API and the IDEA export endpoint for current parameters and rate limits; then confirm the current CPI and WJP data-reuse terms and whether the Open Budget Survey has a global 2025/2026 round beyond the 33-country Sub-Saharan Africa edition.