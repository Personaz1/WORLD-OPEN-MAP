# food-security — source inventory

**Unit:** food-security · **Family:** Life · **Domain:** food_security · **Era:** 3
**Scope:** hunger, food insecurity, commodity prices, IPC phases and famine classification. Global, country and subnational where measured.
**Sources:** 9 (minimum 6). All nine were loaded; every `verified: true` means I opened the URL and confirmed the page is the source described.

## What the inventory covers

The domain splits into four measurement families, and they should not be collapsed:

1. **Prevalence and experience of hunger.** FAOSTAT's *Suite of Food Security Indicators* is the harmonised entry point, compiling components produced by UNICEF, the World Bank, WHO and national surveys along the four food-security dimensions, under CC-BY-4.0 with an explicit third-party exception. SOFI (FAO with IFAD, UNICEF, WFP, WHO) is the annual synthesis and the place to read how those estimates are constructed. The Global Hunger Index is a separate composite of four components (undernourishment, child stunting, child wasting, child mortality), peer-reviewed and downloadable.
2. **Acute food insecurity and famine.** The IPC Global Platform is the operational classification: five phases, with Phase 3+ as acute food insecurity and Phase 5 as famine/catastrophe, produced by consensus analysis at subnational level. FEWS NET supplies alerts and outlooks for monitored countries, including explicit famine-risk statements. WFP HungerMap LIVE provides modelled near-real-time prevalence for 95+ countries. These three are not interchangeable: IPC is consensus classification, FEWS NET is risk-based assessment with projections, HungerMap is a nowcast model.
3. **Prices.** The FAO Food Price Index is international export/import quotation for a weighted basket of five commodity groups, monthly from 1961 (annual) and 1990 (monthly detail), with CSV and Excel downloads. GIEWS FPMA adds domestic wholesale and retail prices for 90+ countries. The World Bank Food Security Update ties domestic food inflation (food component of CPI) to food security conditions, with a country annex and forward-looking projections.
4. **Synthesis and context.** The World Bank brief and SOFI supply interpretation, drivers and policy framing rather than new measurement.

## What I did not do

I did not download a single dataset or call an API. Access mechanics are therefore recorded from what the pages state, not tested end to end. No paywalls, logins or bulk scraping were involved; all sources are free and mostly open.

## Where the supply is weak

- **Coverage is a monitoring footprint, not a census of need.** IPC, FEWS NET and HungerMap cover countries with analyses or systems. Large regions have no subnational food security observation at all, so global aggregates rest on selected geographies.
- **Microdata is the real gap.** The open layer is aggregated indicators. Household food consumption, coping-strategy and dietary-diversity data sit behind registration or approval, so the evidence behind the published series is rarely reproducible.
- **Construct drift is the biggest trap.** Dietary-energy prevalence, experience-based access measures, IPC phases and a composite index are four different things. Overlapping "hunger" headlines are not comparable populations and should never be added.
- **Freshness is page-level, not dataset-level.** The FAOSTAT metadata record was last revised in July 2024 (coverage to 2024), and the IPC landing page still carried 2022 news items while the platform is live. Landing pages lag; the data behind them may not.

## What looks shaky

- **HungerMap mixes modelled nowcasts with partner-report framing** in one interface. The number shown for a country should be traced to its source before reuse; the model internals are not inspectable from the map.
- **World Bank commodity indices are not the FAO FFPI.** Different baskets, bases and weights; levels are not comparable. The same applies to the brief's "risk of famine" phrasing, which is partner assessment language rather than a World Bank classification.
- **FAO's own suite is a compilation.** FAO states many components are produced elsewhere and only marginally processed. CC-BY-4.0 does not override third-party restrictions, so component-level licensing needs checking before redistribution.

## Next checks

Test the FAOSTAT API/CSV endpoint and confirm the current coverage year; check whether ipcinfo.org publishes a documented API for phase and population tables; and confirm redistribution terms for IPC, FEWS NET, HungerMap and the World Bank brief before republishing any derived data.