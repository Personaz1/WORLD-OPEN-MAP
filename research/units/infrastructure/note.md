# Unit `infrastructure` — research note

**Family:** Built · **Domain:** infrastructure · **Era:** 2 · **Batch:** b1
**Scope:** Global and country; point/network. Road/rail networks, ports, airports and infrastructure stock. Prioritize OSM, Overture, ITF, port and airport inventories; capture completeness, currency, official-vs-open data and topology gaps.

**Result:** 7 verified sources (minimum 6). No blocker. The unit is mapped across all four asset classes, but only ITF and WPI give authoritative aggregate or inventory data; the network layers are community or consortium-derived.

## Source map

| ID | Indicator | Producer | Level / coverage | Cadence | License | Grade |
|---|---|---|---|---|---|---|
| infrastructure-001 | Global road, rail, port and airport features | OpenStreetMap contributors / OSMF | Network, global | Continuous; weekly planet | ODbL 1.0 | B |
| infrastructure-002 | Global traversable road, rail and ferry segments plus base infrastructure | Overture Maps Foundation | Network, global | Monthly | ODbL 1.0 for transportation/base; per-theme elsewhere | B |
| infrastructure-003 | Generalized global roads, railroads and airports | Natural Earth (NACIS/volunteers) | Network, global | Irregular/versioned | Public domain | B |
| infrastructure-004 | Length of inland road and rail infrastructure | ITF / OECD | Country, member countries only | Annual, 31 October | unknown (verify) | A |
| infrastructure-005 | World port and harbour inventory with physical/facility attributes | NGA (US DoD) | Point, global | Monthly | Public domain (NGA); FAO lists CC-BY-4.0 | A |
| infrastructure-006 | World airports and aerodromes with runway data | OurAirports contributors | Other (points/lines), global | Daily | Public domain | C |
| infrastructure-007 | Global anchorage and port locations plus vessel port visits | Global Fishing Watch (academic/NGO consortium) | Point, global | Event/derived | CC BY-NC 4.0 | C |

## Roads and rail

**OSM (001).** The default global network layer. Tag-based, editable, versioned, with weekly full planet extracts and live query APIs. Best for topology, connectivity and detail where mappers are active. Weakness is not a bug in the data but the nature of volunteered mapping: completeness, attribute quality and tag conventions vary by region and feature. It is not an official road authority, and ODbL share-alike applies to derivative databases.

**Overture (002).** A curated global transportation theme (segments and connectors) plus a base-theme infrastructure type, built from OSM and enhanced with TomTom and other local/regional sources. Monthly releases, STAC-indexed GeoParquet on S3/Azure, per-release changelogs. Its value is schema consistency and merging; its risk is inheriting OSM gaps and adding commercial-source classification errors. Because transportation/base are ODbL and partly OSM-derived, it is not an independent cross-check on OSM.

**Natural Earth (003).** A public-domain, cartographically generalized 1:10m/1:50m/1:110m vector collection. Useful for basemaps, regional views and contexts where a stable, non-proprietary global line layer is needed. It is a map compilation, not a survey: minor roads, tracks, service ways and many rail spurs are omitted or simplified, and attributes are sparse. The landing page was loaded; individual transport layers were not separately inspected.

**ITF/OECD (004).** The strongest stock source in this unit: an annual, official, member-country survey of the length of road and rail infrastructure (and navigable inland waterways), with rail track/electrified and motorway/all-road splits, delivered through OECD SDMX. Data start in 1970 and are published each 31 October. It is aggregate, country-reported and only partially harmonized — the metadata itself warns that cross-country comparison requires care, because countries use different rules (route-km vs 2-lane equivalent, open operational railways vs all, motorway classification). It has no geometry, ownership, condition or usage.

## Ports

**World Port Index (005).** NGA's global navigational database of ports, harbors and shipping/oil terminals, with location, UN/LOCODE, country, harbor size/type/use, depths, entrance width, tidal range, maximum vessel size and known facilities. Official CSV, plus GeoPackage/JSON/Shapefile/File GDB; updated monthly, with crowdsourced additions reviewed before publication. It is an authoritative *navigational* reference, not a statistical register: NGA selects places by criteria, many attributes are "Unknown", and there is no throughput, ownership, operator or condition data. License wording differs across NGA, FAO and Esri listings, so verify before redistribution.

**Global Fishing Watch (007).** An activity-derived port/anchorage product: stationary-vessel AIS observations are converted into anchorage points on a global grid, grouped into port-associated locations, and matched to vessel port visits. It answers "where do vessels congregate and call?", not "what assets exist?". It is noncommercial (CC BY-NC 4.0), requires an API key/account for programmatic access, and is dominated by fishing/support vessels. It overlaps the mobility/port-calls topic and should not be treated as independent of other AIS-derived sources.

## Airports

**OurAirports (006).** A public-domain, nightly-refreshed CSV catalogue of airports and aerodromes with identifiers, locations, runway data, frequencies and navaids. Good for discovery, rough global inventory and joining to other aviation data. It is community-maintained, not an official aeronautical register: coverage and attributes vary, duplicates/conflicts occur, and condition/traffic/operator/ownership are absent. Use ICAO/FAA/national AIPs for certification or safety-critical work.

## Cross-source relationships

- **OSM vs Overture:** partly the same underlying data. Overture adds commercial and local authoritative sources and a unified schema, but it is not an independent measurement of the world's roads.
- **Network layers vs stock series:** OSM/Overture/Natural Earth describe geometry; ITF describes aggregate length. They answer different questions and cannot be reconciled without definitions.
- **Inventory vs activity:** WPI/OurAirports describe assets; GFW describes use. Do not use GFW visit counts as capacity or asset counts.
- **Official vs open:** ITF and WPI are official but aggregate/navigational; OSM/Overture/OurAirports are open and detailed but not authoritative. The map needs both, with the trade-off explicit.

## Gaps recorded

1. **No global authoritative asset register** — no open source combines every road/rail/port/airport asset with ownership, condition and usage.
2. **Geographic hole in network completeness** — OSM/Overture density falls sharply in low-mapped and informal/peri-urban areas; no coverage-completeness map is published.
3. **Definitional drift in ITF** — country-specific length rules make sums/rankings unsafe without metadata.
4. **No open near-real-time port-call access** — commercial AIS dominates; the main free derived product is noncommercial and activity-derived.

## Contradictions / non-comparabilities

- ITF road length is route distance under its survey rule; OSM/Overture sum mapped way lengths. Different quantities.
- Overture's transportation theme is partly OSM-derived, so it is not an independent check on OSM.

## Verification log

- Loaded `planet.osm.org` and `openstreetmap.org/copyright`; confirmed ODbL 1.0 and the OSM/planet delivery model.
- Loaded `docs.overturemaps.org`, `/getting-data/cloud-sources/` and the attribution page; confirmed monthly releases, S3/Azure GeoParquet, STAC, and ODbL for transportation/base.
- Loaded the Natural Earth 1:10m cultural vectors page; confirmed version 5.1.1, public domain and the transportation/airport section.
- Loaded the ITF transport statistics landing page and the OECD SDMX dataflow metadata; confirmed member-country coverage, the 1970 start, the 31 October publication, and the road/rail/waterway length variables.
- Loaded the NGA World Port Index page on retry (first attempt returned HTTP 503); confirmed Pub 150, the official CSV, monthly update, 100+ attributes and crowdsourced additions.
- Loaded `ourairports.com/data/`; confirmed public-domain terms, nightly CSV refresh and the airport/runway/navaid file set.
- Loaded the Global Fishing Watch anchorages/ports page; confirmed the method and the noncommercial CC BY-NC 4.0 terms via its API license page.

First WPI attempt returned HTTP 503; the page loaded on retry. No other blockers.

## What I would check next

- Download a current WPI CSV and query the ITF SDMX dataflow endpoint; confirm row counts, update dates, field completeness and whether any required attribute is systematically "Unknown".
- Compare Overture transportation segment counts with OSM for one country, using the same filter and release date, to quantify derivation overlap and classification differences.
- Test whether the GFW bulk download portal exposes the anchorage layer without an account, and whether the intended use fits the noncommercial license.

**Status:** complete for the unit's minimum (7 sources). The largest remaining risk is not missing a source but treating any single network layer as an authoritative asset register.