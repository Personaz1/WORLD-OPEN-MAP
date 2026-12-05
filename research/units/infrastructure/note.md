# Unit `infrastructure` — research note

**Family:** Built · **Domain:** infrastructure · **Era:** 2 · **Batch:** b2
**Scope:** Global and country; point/network. Road/rail networks, ports, airports and infrastructure stock. Prioritize OSM, Overture, ITF, port and airport inventories; capture completeness, currency, official-vs-open data and topology gaps.

**Result:** 11 sources (minimum 6; target 10-12). No blocker. The unit now covers road/rail and port/airport stock, logistics performance, infrastructure investment and transport connectivity. Only ITF, WPI and the OECD/ITF investment survey give authoritative aggregate data; the network layers are community or consortium-derived.

## Source map

| ID | Indicator | Producer | Level / coverage | Cadence | License | Grade |
|---|---|---|---|---|---|---|
| infrastructure-001 | Global road, rail, port and airport features | OpenStreetMap contributors / OSMF | Network, global | Continuous; weekly planet | ODbL 1.0 | B |
| infrastructure-002 | Global traversable road, rail and ferry segments plus base infrastructure | Overture Maps Foundation | Network, global | Monthly | ODbL 1.0 for transportation/base; per-theme elsewhere | B |
| infrastructure-003 | Generalized global roads, railroads and airports | Natural Earth (NACIS/volunteers) | Network, global | Irregular/versioned | Public domain | B |
| infrastructure-004 | Length of inland road and rail infrastructure | ITF / OECD | Country, ITF members only | Annual, 31 October | unknown (verify) | A |
| infrastructure-005 | World port and harbour inventory with physical/facility attributes | NGA (US DoD) | Point, global | Monthly | Public domain (NGA); FAO lists CC-BY-4.0 | A |
| infrastructure-006 | World airports and aerodromes with runway data | OurAirports contributors | Other (points/lines), global | Daily/nightly | Public domain | C |
| infrastructure-007 | Global anchorage and port locations plus vessel port visits | Global Fishing Watch (academic/NGO consortium) | Point, global | Event/derived | CC BY-NC 4.0 | C |
| infrastructure-008 | Logistics performance and supply-chain connectivity | World Bank, Logistics Performance Indicators team | Country, 224 economies | 2023-2024; 2025 edition | unknown on Data360 (confirm) | B |
| infrastructure-009 | Transport infrastructure investment, maintenance spending and capital value | ITF / OECD | Country, ITF members only | Annual, 31 March, 1995-latest | CC BY 4.0 | A |
| infrastructure-010 | Port liner shipping connectivity (PLSCI) | UNCTAD, Division on Technology and Logistics; MDS Transmodal schedules | Port, about 900 ports | Quarterly, 2006-latest | CC BY 3.0 IGO | A |
| infrastructure-011 | Daily port activity and maritime trade volume | IMF PortWatch (IMF / UN Global Platform / Oxford) | Point, about 2,065 ports plus 28 chokepoints | Daily; updated weekly, 2019- | IMF terms (non-commercial) | B |

## Roads and rail

**OSM (001).** The default global network layer. Tag-based, editable, versioned, with weekly full planet extracts and live query APIs. Best for topology, connectivity and detail where mappers are active. Weakness is not a bug in the data but the nature of volunteered mapping: completeness, attribute quality and tag conventions vary by region and feature. It is not an official road authority, and ODbL share-alike applies to derivative databases.

**Overture (002).** A curated global transportation theme (segments and connectors) plus a base-theme infrastructure type, built from OSM and enhanced with TomTom and other local/regional sources. Monthly releases, STAC-indexed GeoParquet on S3/Azure, per-release changelogs. Its value is schema consistency and merging; its risk is inheriting OSM gaps and adding commercial-source classification errors. Because transportation/base are ODbL and partly OSM-derived, it is not an independent cross-check on OSM.

**Natural Earth (003).** A public-domain, cartographically generalized 1:10m/1:50m/1:110m vector collection. Useful for basemaps, regional views and contexts where a stable, non-proprietary global line layer is needed. It is a map compilation, not a survey: minor roads, tracks, service ways and many rail spurs are omitted or simplified, and attributes are sparse. The landing page was loaded; individual transport layers were not separately inspected.

**ITF/OECD (004).** The strongest stock source in this unit: an annual, official, member-country survey of the length of road and rail infrastructure (and navigable inland waterways), with rail track/electrified and motorway/all-road splits, delivered through OECD SDMX. Data start in 1970 and are published each 31 October. It is aggregate, country-reported and only partially harmonized — the metadata itself warns that cross-country comparison requires care, because countries use different rules (route-km vs 2-lane equivalent, open operational railways vs all, motorway classification). It has no geometry, ownership, condition or usage.

**Road/rail performance gap.** The unit still has no global road/rail throughput or performance dataset. ITF gives aggregate length; OSM/Overture/Natural Earth give geometry; OECD/ITF gives investment and maintenance spending, not freight tonne-km. A Eurostat-style regional source would fill the performance gap for EU/EFTA but is not global, so it is not in the unit.

## Ports

**World Port Index (005).** NGA's global navigational database of ports, harbors and shipping/oil terminals, with location, UN/LOCODE, country, harbor size/type/use, depths, entrance width, tidal range, maximum vessel size and known facilities. Official CSV, plus GeoPackage/JSON/Shapefile/File GDB; updated monthly, with crowdsourced additions reviewed before publication. It is an authoritative *navigational* reference, not a statistical register: NGA selects places by criteria, many attributes are "Unknown", and there is no throughput, ownership, operator or condition data. License wording differs across NGA, FAO and Esri listings, so verify before redistribution.

**Global Fishing Watch (007).** An activity-derived port/anchorage product: stationary-vessel AIS observations are converted into anchorage points on a global grid, grouped into port-associated locations, and matched to vessel port visits. It answers "where do vessels congregate and call?", not "what assets exist?". It is noncommercial (CC BY-NC 4.0), requires an API key/account for programmatic access, and is dominated by fishing/support vessels. It overlaps the mobility/port-calls topic and should not be treated as independent of other AIS-derived sources.

**UNCTAD PLSCI (010).** A schedule-based measure of how well a port sits in the global liner-shipping network. The index combines six components — scheduled calls per week, deployed TEU capacity, regular services, shipping companies, the largest deployed ship in TEU, and the number of directly connected ports — normalized to the Q1 2023 global average and averaged. It covers about 900 ports, is published quarterly (mid-March, June, September and December), and runs from 2006; the 2024 rescaling set the Q1 2023 average to 100 and applied the new scale back through Q1 2006. It is an IGO product with a transparent methodology and CC BY 3.0 IGO terms. It measures connectivity, not port stock or condition: a high score means better liner-network integration, not a larger or better-maintained port. It excludes non-container and ferry traffic, and schedule data can lag actual service changes.

**IMF PortWatch (011).** An AIS-derived, near-real-time port activity and trade-volume platform. Satellite signals from about 90,000 vessels are processed into daily port calls, vessel-type counts and estimated import/export volumes for about 2,065 ports, plus daily transit calls and transit trade volume for 28 chokepoints. Data are updated weekly on Tuesdays and cover 2019 onward. Access is a keyless ArcGIS REST API and CSV/GeoJSON/Shapefile downloads; the platform cites IMF Copyright and Usage terms, which are free for non-commercial/research use and require written permission for commercial reuse. It is activity, not assets: it shows vessel calls and estimated flows, not port infrastructure, capacity, condition or ownership. Trade volumes are preliminary estimates, not customs data, and are subject to revision. It overlaps the unit's other AIS-derived port/activity rows and is not independent of them.

## Airports

**OurAirports (006).** A public-domain, nightly-refreshed CSV catalogue of airports and aerodromes with identifiers, locations, runway data, frequencies and navaids. Good for discovery, rough global inventory and joining to other aviation data. It is community-maintained, not an official aeronautical register: coverage and attributes vary, duplicates/conflicts occur, and condition/traffic/operator/ownership are absent. Use ICAO/FAA/national AIPs for certification or safety-critical work.

## Logistics performance and infrastructure investment

**World Bank LPI 2.0 (008).** The 2025 redesign replaces the survey-based Logistics Performance Index with 21 economy-level indicators (six core plus fifteen supplementary) of supply-chain speed, connectivity and reliability, built from shipment- and vessel-level tracking data across maritime, air and postal logistics. The dataset covers 2023-2024 and 224 economies; the LPI site and World Bank Data360 provide downloads, data, metadata and API access. It is a strong diagnostic of observed trade-logistics performance and infrastructure bottlenecks, but it is not an asset register: it says nothing about road/rail/port/airport condition, ownership, construction or stock. The 2025 redesign is not on the same scale as the earlier survey-based LPI, so the two should not be trended together. The Data360 page does not print a license; confirm the current LPI data terms before redistribution.

**OECD/ITF transport infrastructure investment and maintenance spending (009).** An annual questionnaire survey of ministries of transport, national statistical offices and other designated official sources, covering investment spending, maintenance expenditure and capital value for road, rail, inland waterway, maritime port and airport infrastructure. Data are collected in national currency and published in euros in current and constant 2015 prices, with total inland investment also as a share of GDP. Series start in 1995 and run through the current year-2 or the latest available; the OECD Data Explorer publishes the dataset on 31 March and exposes an SDMX RESTful API. It covers ITF member countries, not the world. It is official and methodologically clear, but self-reported and only partially harmonized: public vs private spending, maintenance vs investment and asset boundaries differ by country. It is a flow/capital-value source, not an asset register, and it does not include road/rail condition or usage.

## Cross-source relationships

- **OSM vs Overture:** partly the same underlying data. Overture adds commercial and local authoritative sources and a unified schema, but it is not an independent measurement of the world's roads.
- **Network layers vs stock series:** OSM/Overture/Natural Earth describe geometry; ITF describes aggregate length. They answer different questions and cannot be reconciled without definitions.
- **Investment vs stock:** OECD/ITF investment and maintenance spending are annual flows (with a capital-value variable), while ITF road/rail length is a stock. They answer different questions and should not be compared directly.
- **Inventory vs activity:** WPI/OurAirports describe assets; GFW/PortWatch describe use. Do not use port-visit or call counts as capacity or asset counts.
- **Connectivity vs stock:** UNCTAD PLSCI measures schedule-based liner-network integration; WPI and PortWatch describe port facilities and vessel calls. A high PLSCI does not mean a larger, deeper or better-maintained port.
- **Official vs open:** ITF, WPI and the OECD/ITF investment survey are official but aggregate or navigational; OSM/Overture/OurAirports/UNCTAD/PortWatch are open and detailed but not authoritative. The map needs both, with the trade-off explicit.
- **AIS-derived rows are not independent:** GFW, PortWatch and any other AIS product share the same underlying vessel-position limitations; agreement between them is not a validation of the asset inventory.

## Gaps recorded

1. **No global authoritative asset register** — no open source combines every road/rail/port/airport asset with ownership, condition and usage.
2. **Geographic hole in network completeness** — OSM/Overture density falls sharply in low-mapped and informal/peri-urban areas; no coverage-completeness map is published.
3. **Definitional drift in ITF** — country-specific length rules make sums/rankings unsafe without metadata.
4. **No fully open near-real-time port-call access** — commercial AIS dominates. GFW is free but noncommercial and activity-derived; IMF PortWatch is free and keyless but noncommercial, estimate-based and AIS-derived. PortWatch narrows the gap but does not close it.
5. **No current-year global stock or investment snapshot** — LPI 2.0 covers only 2023-2024, and the OECD investment series runs through the current year-2. Use these for structure and trend analysis, not a 2026 map.

## Contradictions / non-comparabilities

- ITF road length is route distance under its survey rule; OSM/Overture sum mapped way lengths. Different quantities.
- Overture's transportation theme is partly OSM-derived, so it is not an independent check on OSM.
- LPI 2.0 measures observed shipment-tracking outcomes, while the earlier survey-based LPI measured perceived logistics performance; the two are not on the same scale and should not be trended together.

## Verification log

- Loaded `planet.osm.org` and `openstreetmap.org/copyright`; confirmed ODbL 1.0 and the OSM/planet delivery model.
- Loaded `docs.overturemaps.org`, `/getting-data/cloud-sources/` and the attribution page; confirmed monthly releases, S3/Azure GeoParquet, STAC, and ODbL for transportation/base.
- Loaded the Natural Earth 1:10m cultural vectors page; confirmed version 5.1.1, public domain and the transportation/airport section.
- Loaded the ITF transport statistics landing page and the OECD SDMX dataflow metadata; confirmed member-country coverage, the 1970 start, the 31 October publication, and the road/rail/waterway length variables.
- Loaded the NGA World Port Index page on retry (first attempt returned HTTP 503); confirmed Pub 150, the official CSV, monthly update, 100+ attributes and crowdsourced additions.
- Loaded `ourairports.com/data/`; confirmed public-domain terms, nightly CSV refresh and the airport/runway/navaid file set.
- Loaded the Global Fishing Watch anchorages/ports page; confirmed the method and the noncommercial CC BY-NC 4.0 terms via its API license page.
- Loaded `lpi.worldbank.org/en/indicators/lpi-2-0` and the World Bank Data360 LPI 2.0 dataset page; confirmed 21 indicators, 224 economies, 2023-2024, six core plus fifteen supplementary indicators, and the downloads/data/metadata/API access. The Data360 page does not print a license, so the row records `unknown` and flags the need to confirm terms.
- Loaded the OECD Data Explorer page for `DSD_INFRINV@DF_INFRINV` (Transport infrastructure investment and maintenance spending); confirmed 47,342 unfiltered data points, annual observation, 31 March publication, 1995 start, current and constant 2015 prices, and investment/maintenance/capital-value variables for road, rail, inland waterways, maritime ports and airports. The first attempt hit a Cloudflare "verifying user" wall; it loaded on retry.
- Loaded the UNCTADstat PLSCI metadata page; confirmed the six components, Q1 2023 = 100 rescaling, about 900 ports, quarterly publication in mid-March/June/September/December, the 2006 start, and the MDS Transmodal schedule source.
- Loaded the PortWatch data and methodology page; confirmed 2,065 ports plus 28 chokepoints, about 90,000 tracked vessels, weekly Tuesday updates, 2019 start, keyless ArcGIS REST API/downloads, and the IMF copyright/usage link. The first data-page attempt had a transient browser error; the page loaded on retry.

First WPI attempt returned HTTP 503; the page loaded on retry. No other blockers.

## What I would check next

- Download a current WPI CSV and query the ITF SDMX dataflow endpoint; confirm row counts, update dates, field completeness and whether any required attribute is systematically "Unknown".
- Compare Overture transportation segment counts with OSM for one country, using the same filter and release date, to quantify derivation overlap and classification differences.
- Test whether the GFW bulk download portal exposes the anchorage layer without an account, and whether the intended use fits the noncommercial license.
- Query the OECD SDMX dataflow for a recent year to confirm row counts, units and the current year-2 endpoint; test the PortWatch ArcGIS REST layer for a known port and confirm the noncommercial terms; and compare LPI 2.0 indicators with the earlier survey-based LPI for overlapping economies to document that the two are not trended together.

**Status:** complete for the unit's target (11 sources, within the 10-12 range). The largest remaining risk is not missing a source but treating any single network layer as an authoritative asset register.