# minerals — research note

**Unit:** minerals (family Material, domain minerals, era 2)
**Scope:** mine production, reserves and resources, mine-level inventory, critical-minerals definitions, and supply/demand data relevant to clean-energy and transition minerals.
**Result:** 8 sources, all URLs opened and checked on 5 December 2026. One grade A, six B, one C.

## Source map

| ID | Source | Producer | What it gives | Access | Grade |
|---|---|---|---|---|---|
| 001 | Mineral Commodity Summaries 2026 | USGS National Minerals Information Center | 90+ nonfuel minerals/materials; 2025 U.S. salient statistics and world production, reserves and resources | report, portal | A |
| 002 | MCS 2026 Data Release | USGS National Minerals Information Center | CSV extracts of U.S. salient statistics and world production, with metadata | bulk, CC0 | B |
| 003 | Minerals Yearbook, Volume I (and II-III) | USGS National Minerals Information Center | ~90 commodity chapters and 180+ country area reports, annual | portal | B |
| 004 | Mineral Resources Data System (MRDS) | USGS Mineral Resources Program | Mine/deposit/occurrence records with location, commodity, production, reserves, resources; WMS/WFS, CSV, shapefile | portal | C |
| 005 | 2025 List of Critical Minerals | USGS Mineral Resources Program / U.S. Department of the Interior | 60 minerals (15 rare earth elements), methodology and three-year review cycle | portal | B |
| 006 | World Mineral Production 2020-2024 | British Geological Survey (UKRI) | 70+ commodities by country, 2020-2024; 1970-onward Excel/JSON and API | portal | B |
| 007 | IEA Critical Minerals Dataset 2026 | International Energy Agency | Demand projections for 37 minerals under scenarios, plus mining/refining supply for several; CC BY 4.0 | bulk | B |
| 008 | Annual Statistics of Mineral Production, Canada 2024 | Natural Resources Canada, Minerals and Metals Statistics Division | Production by commodity, province and territory; PDF and CSV | portal | B |

## What the coverage shows

- **The USGS Mineral Commodity Summaries are the backbone.** They are the earliest government publication to furnish estimates for the nonfuel mineral industry, annual and free. Their strength is breadth (90+ commodities), world coverage of production and reserves/resources, and explicit U.S. salient statistics. Their weakness is that world figures are often estimates, company-reported or specialist-derived rather than audited national counts.
- **The data release turns the report into an open machine-readable product.** The DOI record lists individual CSVs and a ZIP, is released under CC0-1.0, and is dated 6 February 2026. It inherits every definitional caveat of the report; it is a delivery path, not an independent measurement.
- **The Minerals Yearbook adds depth and country chapters.** Volume I covers roughly 90 commodities; Volume III covers more than 180 countries with production tables, industry structure, policy and outlook. It is slower and less uniform than the MCS, and the page I loaded is a stable series record (2024 volume) rather than the current volume.
- **MRDS is the only open mine-level inventory, and it is a legacy asset.** It describes deposits and mines worldwide with location, commodity, production, reserves and resources, and offers WMS/WFS plus CSV/shapefile downloads. USGS ceased systematic updates in 2011 and says it is building a new database focused on the conterminous U.S.; Alaska has a separate continuing file. It is excellent for locational and historical work and poor as a current production register.
- **The 2025 critical-minerals list is a definitional instrument, not a dataset.** It contains 60 minerals (15 rare earth elements), was published 6 November 2025, and must be reviewed at least every three years. It explains U.S. policy criteria and the 2025 methodology change; it does not measure production, reserves or trade, and absence from the list does not mean a mineral is unimportant.
- **BGS supplies an independent long-running compilation.** World Mineral Production 2020-2024 covers more than 70 commodities for five years, with historical data from 1970 in Excel/JSON via an API and a 2024 treemap. It is a strong secondary-to-primary compilation of national statistics, but the five-year edition and heterogeneous source reporting limit year-to-year precision.
- **IEA is the transition-demand and supply-projection layer.** The 2026 dataset covers 37 clean-energy-critical minerals under scenarios and technology cases, with long-term mining and refining supply for several. It is openly licensed (CC BY 4.0) and annual, but it is a model output: it should not be read as reserves or current production.
- **Canada adds a national subnational series.** The 2024 annual statistics publish production by commodity, province and territory, with PDF and CSV downloads. It is official and machine-readable, but single-country and metadata-stale: the page still carries a 2019 "Date modified" value.

## Known gaps and biases

1. **No consistent mine-level annual production series globally.** MRDS is the only open inventory and stopped updates in 2011; MCS and the Yearbook report country-commodity aggregates.
2. **No open global exploration-expenditure or exploration-stage project dataset.** MRDS records prospect/occurrence status and some reserves, not exploration spend.
3. **Definitional drift across the main sources.** Reserves are geological-economic classifications; BGS reports compiled national production; IEA reports scenario supply projections. Mine versus refined versus contained product, and the reference year, must be checked before combining rows.
4. **Under-coverage of informal, artisanal, illegal and conflict-affected mining**, and of small operations that may not appear in company reporting. World totals are modelled compilations, not a census of extraction.
5. **U.S. weighting in the MCS and Yearbook**, and the absence of a current open USGS recycling/material-flow series on the NMIC page (its annual recycling publications stop at 2020).

## Contradictions and definitional cautions

I did not find a verified numeric conflict between these sources and did not attempt a full reconciliation. The risks are definitional and temporal rather than a single documented disagreement: overlapping MCS and BGS country-commodity years can differ through compilation source, rounding, mine-versus-refined coverage and edition vintage; a reserve or resource figure is not a supply projection; and the critical-minerals list is a U.S. policy instrument, not a global ranking.

## Verification and limits

All eight URLs were loaded and their titles/content matched the descriptions. The data release was opened through the DOI; the CSV file list and CC0-1.0 statement were confirmed, but not every attached file was parsed. The Minerals Yearbook record is a persistent series page, so the latest volume and chapter files still need to be checked before citing a specific year. The Canada page presents 2024 data but its metadata timestamp is stale; treat the page date with caution. Licenses are recorded as `unknown` where the page did not state a dataset-level licence; that is deliberate rather than a claim that no licence exists. No paywalls, logins or scrapes were used.

**What I would check next:** run the MCS 2026 and BGS 2020-2024 extracts side by side for a small set of country-commodity years, then confirm whether the IEA dataset contains historical actuals or only projections and reconcile the Canadian page's stale 2019 metadata with its 2024 tables.