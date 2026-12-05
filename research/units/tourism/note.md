# Unit tourism — research note

**Unit:** tourism · **Family:** Society · **Domain:** tourism · **Era:** 2 · **Sources:** 9 · **Batch:** b1

## Scope covered

The unit asks for open data on tourism arrivals, receipts, heritage and the creative economy. This batch covers:

- **Arrivals and receipts:** the UN Tourism Data Dashboard (global/regional/national, monthly and annual) and the UN Tourism Key Tourism Statistics workbooks for inbound and outbound tourism; the World Bank WDI arrivals series as a long-run harmonized benchmark; Eurostat's accommodation-arrival series for the EU/EFTA.
- **Heritage:** the UNESCO World Heritage List and the Intangible Cultural Heritage List, both on the UNESCO DataHub with bulk exports.
- **Creative economy:** Eurostat's creative-occupation employment series and UNCTAD's creative-goods trade matrix.

The batch deliberately mixes access types: dashboards, direct Excel bulk downloads, REST APIs, and catalogue pages with CSV/JSON/GeoParquet exports.

## Source map

| ID | Source | What it covers | Access | Grade | Verified |
|---|---|---|---|---|---|
| tourism-001 | UN Tourism Data Dashboard | Arrivals, receipts, export share, seasonality, GDP contribution, air transport, occupancy, short-term rentals, travel sentiment; global/regional/national; monthly and annual | Portal | A | Yes |
| tourism-002 | UN Tourism Key Tourism Statistics — inbound | Inbound arrivals and expenditure by origin region, purpose, transport mode and accommodation type; Excel workbooks | Portal + bulk xlsx | A | Yes |
| tourism-003 | UN Tourism Key Tourism Statistics — outbound | Outbound departures and expenditure by destination/purpose; Excel workbooks | Portal + bulk xlsx | A | Yes |
| tourism-004 | World Bank WDI ST.INT.ARVL | International inbound arrivals, 1995 onward, country and aggregates | API/bulk | B | Yes |
| tourism-005 | Eurostat tour_occ_arnat | Arrivals at tourist accommodation establishments, 1990–2025, EU/EFTA | API/bulk | A | Yes |
| tourism-006 | Eurostat cult_emp_art | Persons employed in creative and performing occupations, 2011–2025, EU/EFTA | API/bulk | B | Yes |
| tourism-007 | UNESCO DataHub whc001 | World Heritage List properties, point geometry, criteria, inscription year | Portal + bulk export | A | Yes |
| tourism-008 | UNESCO DataHub ich001 | Intangible Cultural Heritage elements, country and inscription year | Portal + bulk export | B | Yes |
| tourism-009 | UNCTADstat CreativeGoodsValue | Creative-goods exports/imports by economy, partner, product and flow, 2002–2024 | Portal/data interface | B | Yes |

## What is strong

**UN Tourism is the primary producer.** The key tourism statistics workbook set (page title: "145 key tourism statistics") is the closest thing to a canonical global tourism statistics package: it distinguishes inbound and outbound, disaggregates by origin/destination, purpose and transport, and is published as open Excel files with no login. The dashboard adds the cross-cutting indicators (receipts, export share, GDP contribution, seasonality) that a simple arrivals table cannot provide.

**Eurostat is the best machine-readable complement.** Both `tour_occ_arnat` and `cult_emp_art` are reachable through the JSON-stat/SDMX API, have clear update dates and cover EU-27 plus EFTA/cooperating countries. They are narrow by design, which makes them honest: one is accommodation arrivals, the other an occupation-based employment proxy.

**UNESCO's DataHub is genuinely open.** Both heritage datasets are CC BY-SA 4.0 and expose bulk CSV/JSON/GeoParquet exports plus an API console. The WHC extract is point geometry; the ICH extract is a country-level list, not a spatial grid.

**UNCTAD adds the trade lens.** The creative-goods matrix separates exports and imports by partner and product and reports shares of world and total merchandise trade, which is more informative than a single aggregate "creative economy" number.

## What is shaky, and the gaps

1. **The World Bank WDI tourism series is stale.** The API metadata is dated 11 November 2026, but 2020 is the latest year with non-null values (132 economies), and 2021–2024 are empty. This is useful for history, not for current arrivals. It should not be used as a current-arrivals source without saying so.
2. **Arrival definitions are not comparable across sources.** The WDI explicitly falls back to visitor counts — same-day visitors, cruise passengers and crew — when tourist data are missing. UN Tourism's inbound series is built on international tourist arrivals. A country that relies on the WDI fallback is not measured the same way as one that reports overnight tourists.
3. **The heritage rows are inventories, not impact data.** They tell you what is inscribed, where, and when. They do not tell you visitor numbers, condition, economic impact or conservation spending. Inscription is also a juridical and political selection: absence from the list is not evidence that a heritage asset is absent.
4. **The creative economy is split across two different measurement traditions.** UNCTAD measures trade in product-classified creative goods; Eurostat measures employment in a set of ISCO occupation codes. Neither covers the whole creative economy, and they cannot be added together without a common framework. Both miss informal, digital and platform-mediated activity to varying degrees.
5. **No open global tourism satellite account was found.** A TSA would connect arrivals and receipts to GDP, employment and value added; the open sources here stop at arrivals, receipts and related indicators. Full satellite accounts are national, commercial or subscription-based.
6. **Subnational detail is thin.** The main global series are national aggregates. City-level data come from individual destination statistics, not a consistent global open panel. The UN Tourism dashboard is not a city dataset.
7. **Heritage lists update irregularly.** They are event-driven by Committee sessions, so their "freshness" is tied to the inscription cycle, not to a statistical calendar. The DataHub refresh dates (2 and 5 December 2026) are the right way to date the extracts.

## Observed contradiction

The World Bank WDI's own definition says it reports visitor counts, including same-day visitors, cruise passengers and crew, when tourist-arrival data are unavailable, while UN Tourism's inbound series is based on international tourist arrivals. In countries that rely on the WDI fallback, the two sources are not measuring the same concept. This is recorded in `contradictions` rather than reconciled.

## What I would check next

- Whether the UN Tourism dashboard exposes a JSON/CSV API, and what its refresh lag is relative to the Excel workbooks.
- How UN Tourism treats passenger transport in inbound expenditure, and how that compares with the OECD/EBOPS receipts framework. The OECD Data Explorer was rate-limited during this batch, so that comparison remains unverified.
- Whether UNCTAD has a comparable creative-services dataset and whether its API exposes the same dimensions as `CreativeGoodsValue`.
- Whether a national tourism satellite account (for example a European or OECD member state) is openly downloadable and uses the same expenditure boundaries as UN Tourism.

## Files

- `research/units/tourism/sources.json` — 9 source rows, 5 gap rows, 1 contradiction, next checks.
- `research/units/tourism/note.md` — this note.