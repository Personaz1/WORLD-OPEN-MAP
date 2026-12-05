# space-traffic — research note

**Unit:** space-traffic | **Family:** Knowledge | **Domain:** space_traffic | **Era:** 6 | **Batch:** b1 | **Date:** 2026-12-05

## What I covered

Nine open sources, one per layer of the space-traffic supply chain: the object catalog and its legal registration layer (CelesTrak, UNOOSA), the launch-activity and operational-satellite layer (Jonathan's Space Report, UCS), the debris environment and mitigation layer (ESA Space Environment Report 2026, the ESA program page, NASA ODPO), and space weather observation and modeling (NOAA SWPC, NASA CCMC).

The unit's real question is not "how many objects" but "which population is being counted". These sources use five incompatible inclusion rules — every tracked object, operational satellites only, functional objects notified by states, catalogued plus modelled objects, and catalogued objects with estimated sub-threshold populations. The inventory therefore maps the measurement rules as much as the datasets.

## Source map

| ID | Source | Producer | Level | Cadence | Grade | Access / licence |
|---|---|---|---|---|---|---|
| space-traffic-001 | CelesTrak (SATCAT, TLEs, boxscores) | CelesTrak, US 501(c)(3); SATCAT from US Space Force | global catalog | hourly updates | B | portal, API, bulk; licence unknown |
| space-traffic-002 | UCS Satellite Database | Union of Concerned Scientists | global, operational satellites | irregular; frozen since 2023-05-01 | C | portal, bulk; licence unknown |
| space-traffic-003 | UN Register of Objects — Online Index | UNOOSA | global, notified functional objects | irregular (submissions as received) | A | portal; UN terms of use |
| space-traffic-004 | ESA Space Environment Report 2026 (ed. 10.1) | ESA Space Debris Office, ESOC | global, Earth orbit | annual (2025 report, Sept 2026) | A | public report PDF; ESA public-release status |
| space-traffic-005 | ESA — Space Debris (program page) | ESA Space Safety / Space Debris Office | global | irregular | B | portal; ESA content terms |
| space-traffic-006 | NOAA SWPC | NOAA NWS | global geospace | real time | A | portal, API, bulk; US public domain |
| space-traffic-007 | NASA CCMC | NASA GSFC with multi-agency partners | global heliosphere–upper atmosphere | real time (model runs) | B | portal, API; NASA public domain |
| space-traffic-008 | NASA ODPO / ARES | NASA Orbital Debris Program Office | global Earth orbit | irregular | B | portal, bulk; NASA public domain |
| space-traffic-009 | Jonathan's Space Report — Space Statistics | Jonathan McDowell (independent) | global launches | annual | C | portal, bulk; licence unknown |

## The measurement rules

**Catalogues are thresholded sensors, not censuses.** CelesTrak and the US Space Force catalog they redistribute list objects that have been tracked and released. ESA's program page gives the operative limit: catalogues are typically good to about 10 cm in LEO and 0.3–1 m at GEO. Everything below that is modelled, not seen. CelesTrak's own note that 5-digit catalog numbers ran out in July 2026, with new 6-digit objects not carrying GP data in TLE format, is a useful reminder that the catalog is a moving administrative artifact, not a stable frame.

**Registration is a legal act, not an observation.** UNOOSA's Online Index is limited to functional objects — satellites, probes, landers, crewed and uncrewed spacecraft, station elements — notified by states and international organizations under the Registration Convention and GA resolution 1721 B (XVI). It is the only source here that answers "which state is responsible for this object", and the only one that is a treaty record. It excludes spent stages and fragments, depends on voluntary notification, and can lag a launch by a long time. Absence is not evidence of no launch.

**Launch statistics are compilations with judgment calls.** Jonathan's Space Report is the best free historical series and is explicit about its classification rules: orbital attempts versus launches reaching orbit, and special cases for deep-space, partial-failure and marginal-orbit missions. UCS is a different product — one row per satellite judged operational, with operator, purpose and orbit — and the page says plainly that the project has paused updates and that data run only through 1 May 2023. UCS is a useful baseline and a poor current inventory.

**The environment report is an assessment, not a measurement.** The ESA Space Environment Report (edition 10.1, 8 September 2026) is 152 pages of catalogued and asserted object counts by mass and area, fragmentation history, conjunction statistics, end-of-life operations and mitigation compliance. Its own executive summary says the compliance and risk metrics are estimates and that conclusions can vary between editions. That is the honest reading: the report is the best single synthesis, but its numbers inherit every gap in the catalogs it uses.

**Space weather has two different jobs.** NOAA SWPC is operational: real-time observations, forecasts, watches and warnings on the NOAA scale, with product feeds and NCEI archives. NASA CCMC is research and transition: it runs models on demand, continuously, or in long runs, and validates them. SWPC tells you what is happening now and what is expected; CCMC tells you what a physics model produces when you ask it, and why models disagree.

## What the sources miss

- **Sub-threshold debris.** No open source measures the small debris population. The mm-to-cm population is a model output (NASA ODPO's ORDEM/LEGEND line of work, and ESA's non-catalogued-object sections). Those models are only as good as their fragmentation and drag assumptions.
- **Operational conjunction data.** Public elements support screening and education, not real-time collision avoidance. Operator and military/commercial tracking hold the precision and latency that avoidance requires. This is an access gap, not a knowledge gap.
- **Current operational satellite inventory.** UCS froze in May 2023. There is no free, complete, current per-object list of operational satellites. Operator fleets are proprietary; commercial catalogs are paid.
- **Registration lag and silent non-registration.** The UN Register is only as complete as notifications. Some submissions are still "being processed"; objects that are never notified, or notified late, are invisible in a way that no catalog footnote can fix.
- **Model dependence in space weather.** CCMC runs are not observations, and SWPC products are designed for action rather than for homogeneous long-term analysis. A quiet feed is not evidence of a quiet Sun, especially on the far side.
- **Temporal comparability.** Annual reports, paused inventories and real-time feeds cannot be spliced without stating the population and the epoch. Year-on-year changes in object counts mix launch activity, reentries, catalog updates and notification behaviour.

## Gaps (structured)

1. **no_data (global).** No open census of sub-threshold debris; tracking thresholds are a sensor-cost compromise, and the threshold varies by orbit regime.
2. **no_open_access (global).** Operational conjunction screening and high-precision ephemerides are held by operators and commercial/military providers; public TLEs do not replace them.
3. **definitional_drift (global).** Catalog, register, UCS inventory and environment report use four different inclusion rules; their counts are not comparable without the rule named.
4. **not_fresh (global).** No free open source gives a complete, current operational satellite inventory; the best per-object attributes stop in 2023.
5. **no_data (global).** No single open product fuses in-situ solar wind, magnetospheric and ionospheric observations with validated forecasts at operational latency; the ingredients are open, the integrated service is not.

## Contradictions observed

- UCS's operating-satellite count and CelesTrak's catalogued-object count are different populations: operational only versus all tracked objects including stages and fragments. The gap is dominated by inclusion rules, not disagreement about a fact.
- ESA's "catalogued and asserted objects" and UNOOSA's notified functional objects cannot be reconciled: one is sensor-catalogue based and includes modelled objects, the other is a voluntary state notification list restricted to functional objects. A rising register count may reflect better notification, not more launches.
- Jonathan's classification of an orbital attempt versus a launch reaching orbit can differ from operator and regulatory success counts. Annual launch totals must name the classification rule before they are compared.

## Verification status

All nine URLs were loaded on 2026-12-05 and each was confirmed to be the source described. `verified` is `true` for all nine. I verified landing pages, the searchable UNOOSA index, the ESA report PDF and the Jonathan's statistics page; I did not open every downloadable TLE/SATCAT file or every model-run endpoint. Licences are marked `unknown` where the page states no licence (CelesTrak, UCS, Jonathan's), rather than guessed. NASA and NOAA rows use US federal public-domain status, which is the correct default for agency works but does not cover individual software or model terms. No measurement was extracted or estimated beyond figures explicitly printed on the pages I loaded (for example UCS's own operating-satellite count and its 1 May 2023 data cutoff, and CelesTrak's note on the catalog-number transition); the note describes supply, definitions and limits.

## What I would check next:

1. Test the CelesTrak API and the NOAA `services.swpc.noaa.gov` product feeds for current schema and rate limits, and confirm whether the ESA report's data annexes are separately licensed from the PDF.
2. Read the file-level licence on the UCS Excel/text downloads and the ODPO model tools, and check whether any national space-agency or statistical office publishes an open, dated launch-and-object registry that could serve as a non-commercial cross-check on UCS and CelesTrak.
3. If the parent needs launch totals rather than a source map, recompute them from Jonathan's linked plain-text tables and reconcile one year against operator filings to see where the classification rule changes the answer.