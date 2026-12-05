# identity — research note

**Unit:** identity · **Family:** Society · **Domain:** identity · **Era:** 3
**Sources:** 9 (2 A, 5 B, 2 C) · **Status:** complete for the scope, with a global open-access gap

## What I covered

I mapped the supply of open data on religion, language and ethnicity/identity, from global censuses and surveys to language catalogues and structured knowledge graphs. The nine rows are:

| # | Source | Publisher / producer | Coverage | Grade | Access |
|---|---|---|---|---|---|
| 001 | Global Religious Futures Dataset, 2010-2070 | Pew Research Center | 201 countries/territories, seven religious groups, 2010-2070 | C | Bulk download behind a free Pew account; data explorer; R package |
| 002 | World Values Survey, Wave 7 and 1981-2022 pooled | World Values Survey Association | 64 surveys in 2017-2022; pooled 1981-2022 | B | Bulk files, free registration, non-redistribution licence |
| 003 | European Social Survey, Rounds 1-11 | ESS ERIC / Data Archive | European and neighbouring countries; national samples | B | Data portal, round and integrated files |
| 004 | Afrobarometer rounds and merged/geocoded datasets | Afrobarometer research network | 38 countries in Round 10 (2024-2025), earlier rounds | B | Country, merged and geocoded files; geocoded/early access by application |
| 005 | Census 2021: National identity by religion (RM088) | ONS, UK | England and Wales; national to output area | A | CSV/XLSX, metadata and quality information |
| 006 | 2021 Census: Ethnocultural and religious diversity | Statistics Canada, Canada | Canada; national to census tract/community depending on product | A | Data tables, profiles, PUMF and reference guides |
| 007 | Glottolog 5.4 | Max Planck Institute for Evolutionary Anthropology | World's languoids, bibliographies | B | Web catalogue, CLDF, pyglottolog, GitHub, Zenodo |
| 008 | ISO 639-3 Code Registry | SIL International | Language codes and registration status worldwide | B | Registry lookup, code tables, change records |
| 009 | Wikidata | Wikimedia Foundation / community | Global structured statements, variable coverage | C | Web, SPARQL, API, bulk dumps, CC0 1.0 |

## What each source is actually good for

- **Religion:** Pew is the only global cross-country compositional series in the set, but its 2010 and 2020 values are estimates from censuses and surveys, and 2030-2070 are projections. WVS, ESS and Afrobarometer give country-level survey measures of affiliation, importance and religious commitment; they are not censuses. ONS and Statistics Canada give direct national census counts with subnational detail, but for one country each.
- **Language:** Glottolog and ISO 639-3 are classification and code infrastructure, not usage data. Census and survey items (ONS, Statistics Canada, WVS, ESS, Afrobarometer) capture self-reported mother tongue, main language or language use, with different question wording.
- **Ethnicity and identity:** ONS national identity is the cleanest cross-tab of identity with religion, but it allows multiple identities and covers England and Wales. Statistics Canada separates ethnic or cultural origin, visible minority, religion and language, which is a different conceptual set. WVS, ESS and Afrobarometer include identity items, but only within survey rounds and countries that asked them. Wikidata can link these concepts across entities, but it is not a statistical source.

## Coverage gaps I could not fill

1. **No single open global harmonisation.** World Religion Database and Ethnologue are the obvious global compilations and are subscription products. Pew is open-ish (free account) and global, but it stops at religion and covers 201 countries, not every territory.
2. **Definitional drift is the main obstacle, not missing URLs.** Ethnicity is measured as ethnic group, ancestry, visible minority, tribe or nationality; religion uses different response lists and none options; language is mother tongue, main language, home language or ability. Any pooled analysis has to document mapping.
3. **Language vitality is absent.** Glottolog and ISO 639-3 tell you what languages exist and how they are classified; they do not say how many people speak, use or transmit them. Census language items are self-reported and often mother-tongue based.
4. **Survey and census blind spots.** Afrobarometer's documented universe excludes institutionalised and inaccessible areas; ONS and Statistics Canada apply disclosure controls and coverage adjustments; small-area cells are perturbed or suppressed. These are shared limits, not defects of one source.
5. **Political sensitivity.** Ethnic and religious categories are contested and sometimes politically consequential. Respondents may decline, choose a close category, or answer differently in a census and a survey. Open data rarely captures that variation, and some governments collect or publish these categories selectively.

## Verification log

Every row is `verified: true` because I loaded the URL and confirmed it is the source described:

- Pew dataset page: confirmed 201 countries, 99.98% of world population, seven groups, 2010-2070, and that the dataset download requires a free Pew account.
- WVS documentation: confirmed Wave 7 (2017-2022, 64 surveys), 1981-2022 pooled file, formats and free registration/non-redistribution licence.
- ESS data portal: confirmed the portal, Round 11 edition 4.2 (2 July 2026), and data-alert practice; did not exercise a download.
- Afrobarometer data page, access policy and Round 10 survey documentation: confirmed country/merged/geocoded file types, free use with citation, application requirements for geocoded and early access, and the 38-country Round 10 list with the 2024-2025 fielding window.
- ONS RM088: confirmed the dataset, England and Wales coverage, 21 March 2021 census day, 28 March 2023 release, national-identity/religion definitions, CSV/XLSX and disclosure controls.
- Statistics Canada topic page: confirmed the 2021 ethnocultural and religious diversity product list, PUMF and data-table releases, and the national-to-subnational coverage.
- Glottolog: confirmed the 5.4 catalogue, Glottocode concept, bibliographic database, GitHub curation and Zenodo release.
- ISO 639-3: confirmed the landing page identifies SIL as the Language Coding Agency and the registry's purpose; did not inspect the full code table.
- Wikidata: confirmed the main page, CC0 1.0, machine-readable exports and SPARQL/bulk access; did not run a query.

## Gaps and contradictions

The `sources.json` carries four structured gaps: no global open harmonisation (no_open_access), cross-national category drift (definitional_drift), no language-vitality data (no_data), and the small/remote/institutionalised population hole (geographic_hole).

Two contradictions are recorded: Pew's modelled 2020 estimates vs a national census count; and the non-equivalence of ethnic-group, ancestry, visible-minority and national-identity concepts.

## What I would check next

1. Authenticate a Pew download and compare one country-year with the underlying national census, to see how large the harmonisation gap is.
2. Run one small Wikidata SPARQL query on a cited entity and trace the statement back to its reference.
3. Confirm ISO 639-3's update cadence and reuse terms from the maintenance agency, and check Glottolog's repository licence (GitHub currently lists "Other").