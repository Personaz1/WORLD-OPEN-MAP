# data-systems — research note

**Unit:** data-systems · **Family:** Knowledge · **Domain:** data_systems · **Era:** 5
**Scope:** statistical systems, open data portals, SDMX, metadata and data governance
**Minimum:** 6 sources · **Delivered:** 12 sources (8 grade A, 4 grade B), all `verified: true`

## What the unit covers

The unit maps the supply of statistical and metadata infrastructure rather than any indicator level. It covers three different kinds of object, which the contract's schema treats as sources but which are not interchangeable:

1. **Producers and portals** — UN SDG Global Database and Metadata Repository, OECD Data Explorer API, IMF Data, Eurostat Data Browser, World Bank Data API, UK ONS API, UNdata, the European Data Portal, PARIS21's tools/data, and the World Bank Microdata Library.
2. **Standards** — SDMX, the data-and-metadata exchange standard used by many of the portals above.
3. **Descriptive capacity material** — PARIS21's NSDS Observatory and Academy, which document national statistical strategies and capacity-building rather than measurements.

## Source inventory

| ID | Source | Type | Role in the layer | Grade | Verified |
|---|---|---|---|---|---|
| data-systems-001 | UN SDG Global Database | portal | 200+ SDG indicators by country/area/region, with aggregates | A | yes |
| data-systems-002 | UN SDG Metadata Repository | portal | Tier I/II definitions, methodology, disaggregation, tiers | A | yes |
| data-systems-003 | PARIS21 Tools and Data | portal | NSDS Observatory, PARIS21 Academy, capacity and strategy material | B | yes |
| data-systems-004 | OECD Data Explorer API documentation | api | SDMX-based data and structure queries; rate-limited; OECD terms | A | yes |
| data-systems-005 | SDMx | portal | Standard specification and community guidance | A | yes |
| data-systems-006 | UNdata | portal | Aggregates of UN agency databases; bulk CSV/PDF | B | yes |
| data-systems-007 | World Bank Data API | api | Country/date indicator observations and metadata; lastupdated visible | A | yes |
| data-systems-008 | Microdata Library | portal | Survey/census microdata catalogue and access conditions | B | yes |
| data-systems-009 | ONS API | api | UK beta API for datasets, published data, taxonomy, export | A | yes |
| data-systems-010 | European Data Portal | portal | European dataset/metadata catalogue; metadata-quality and maturity tools | B | yes |
| data-systems-011 | IMF Data | portal | Macro/financial datasets, Data Explorer, release calendar | A | yes |
| data-systems-012 | Eurostat Data Browser | portal | EU statistical database with dataset-level browsing | A | yes |

All 12 URLs were loaded during this batch. The OECD row is an API documentation page, not a live query; the Eurostat row is the data-browser shell, not a populated dataset; the World Bank row is the API endpoint itself. Those limits are recorded in each `caveat`.

## What the inventory shows

**Standards are not data.** SDMX specifies how data and metadata are exchanged; it says nothing about whether values are accurate, complete or comparable. The OECD API page is a useful example of the separation: it documents data queries and separate "structure" queries for dimensions and attributes, i.e. the standard's structural metadata is a distinct object from observations.

**A portal is a delivery layer, not a statistical authority.** UNdata, the European Data Portal, PARIS21 and the Microdata Library all aggregate or index material produced elsewhere. Their value is discovery and access; their provenance and method vary by item. The Microdata Library is the clearest case: it indexes surveys and censuses contributed by statistical offices and research organisations, but access is governed dataset by dataset.

**Metadata is a first-class asset, but it is explicitly partial.** The UN SDG Metadata Repository covers Tier I and Tier II indicators and describes itself as a work in progress. That is a useful caution: missing metadata can mean a reporting backlog, a Tier III indicator, or simply a metadata gap — not an unmeasured indicator.

**Access mechanics are heterogeneous.** Some sources expose APIs (World Bank, OECD, ONS), some offer bulk CSV/PDF (UNdata, Eurostat, the World Bank), some are registration- or permission-gated (Microdata Library), and some are portal-first (PARIS21, data.europa.eu). A single "open data" label hides large differences in what can be queried, at what rate, and under what licence.

**Capacity and strategy are descriptive, not measured.** PARIS21's NSDS Observatory and Academy document plans, strategies and training. Presence there is evidence of a formal process, not of data quality, completeness or use. This is the main place where a casual reader could mistake activity for performance.

## Gaps recorded

- **Geographic hole:** statistical capacity and NSDS reporting is weakest in low-income, fragile and small island states — the places where statistical systems matter most. Absence of a published strategy is not evidence of no statistical system.
- **Definitional drift:** World Bank, OECD, IMF and UN aggregates harmonise national definitions; the same concept can carry different values across producers.
- **Not machine-readable:** much PARIS21 capacity/NSDS work and much statistical-system metadata is descriptive or PDF rather than a queryable series. A catalogue record is not a dataset.
- **No open access:** some microdata and national statistical products are released only on request or under a data-sharing agreement; the Microdata Library does not guarantee open access.
- **Definitional drift (SDMX):** versions and implementation profiles can make technically compatible-looking messages non-interchangeable.

## Contradictions recorded

1. The UN SDG Metadata Repository covers only Tier I and Tier II indicators and is a work in progress; absence of metadata is not evidence that an indicator is unmeasured.
2. Composite capacity measures and NSDS inventories describe formal strategies and capacity-building activity; they are not observed measures of data quality, completeness or use, and should not be treated as interchangeable with indicator reporting.
3. SDMX 2.1 and 3.0 and different implementation profiles can produce technically incompatible messages; a file that validates in one exchange may not validate in another.

## Verification and coverage limits

- **Loaded:** UN SDG Global Database, UN SDG Metadata Repository, PARIS21 Tools and Data, OECD API documentation, SDMx, UNdata, World Bank Data API, Microdata Library, ONS API, European Data Portal, IMF Data, Eurostat Data Browser.
- **Blocked or not used:** the World Bank main site and ILOSTAT returned Cloudflare bot checks to the automated browser, so the World Bank row uses the API endpoint instead and ILOSTAT is not represented. This is a real coverage gap in the unit: ILOSTAT would be a strong ILO statistical-system source, but it could not be verified here. The parent should treat ILOSTAT as a candidate for a later pass, not as a source in this file.
- **Not exercised:** searches, bulk downloads, API pagination, rate limits, live data queries and dataset-level licences. Those are listed in `what_i_would_check_next`.
- **No measurements were used.** This note maps supply; it does not report indicator values.

## What I would check next

1. Exercise the World Bank and OECD API paths on a known series to confirm pagination, versioning and rate limits.
2. Confirm the UN SDG data platform's documented API and access tiers, including whether "Advanced Access" is required for bulk or API use.
3. Check dataset-level licences and access conditions for the ONS API, Microdata Library and European Data Portal.
4. Add ILOSTAT if the Cloudflare block can be bypassed with a normal browser session, since it would strengthen the labour-statistics side of the unit.