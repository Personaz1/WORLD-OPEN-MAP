# Unit `cables` — research note

**Family:** Society · **Domain:** cables · **Era:** 5 · **Batch:** b1
**Scope:** submarine cables, internet infrastructure and outages — static inventory, topology/measurement, and event detection.
**Output:** `sources.json` (9 sources, 5 gap rows, 2 definitional notes).

## What I covered

| ID | Source | Type | Access | Grade | What it is good for |
|---|---|---|---|---|---|
| cables-001 | TeleGeography Submarine Cable Map | map/portal | free, interactive map; no documented bulk API | B | The closest public per-system inventory: owners, suppliers, RFS, length, landing points, in-service vs planned |
| cables-002 | IODA (Georgia Tech / CAIDA) | API/portal | free, no key on API reference | B | Near-real-time macroscopic outages by AS/country, with time-series signals |
| cables-003 | Cloudflare Radar (Outage Center) | portal/API | free portal; API needs a free Cloudflare token | C | Traffic anomalies and outage records with location, ASN, scope and cause notes |
| cables-004 | PeeringDB | API/portal | free; API key for authenticated access | C | ASNs, IXPs, facilities and interconnection ports — a directory, not a measurement |
| cables-005 | CAIDA AS Relationships | bulk | free under CAIDA AUA | B | Long-run monthly AS-level provider/peer/sibling graph (serial-1 from 1998; serial-2 from 2015) |
| cables-006 | CAIDA AS-to-Organization | bulk/API | free under CAIDA AUA | B | Quarterly AS-to-organization mapping from RIR/NIR WHOIS dumps |
| cables-007 | RIPE Atlas | API/portal | free; custom measurements need a free RIPE NCC account and credits | B | Active connectivity measurements (ping, traceroute, DNS, TLS, HTTP, NTP) from a global probe network |
| cables-008 | ITU submarine cable resilience backgrounder | report | free web page | B | Intergovernmental framing, scale, vulnerability and resilience policy; second-hand figures |
| cables-009 | ICPC Media Enquiries & FAQ | report | free web page | C | Industry view on fault rates, causes and repair; explicit admission that route/fault data are confidential to owners |

The nine give one of each leg of the unit: a static cable inventory (001), two independent outage-detection systems (002, 003), three internet-infrastructure datasets at different levels of aggregation (004–007), and two institutional sources on fault/repair context and its limits (008, 009).

## What the sources actually give — and where they stop

- **Cable-level static data.** Only TeleGeography is close to a per-system register, and it is a map/portal, not a downloadable table. It has no capacity, latency, utilisation, ownership-financing or outage field. The free map is the practical entry point; the fuller commercial reference (SubTel Forum's *Submarine Cable Almanac*, Issue 58 in 2026) is subscription-only. I did not verify any operator-level disclosure, and no open operator feed was found.
- **Outages.** IODA and Cloudflare Radar are the two usable open event feeds, but neither is a cable-attributed outage database. IODA infers macroscopic AS/country outages from BGP, probing and traffic analysis; Cloudflare Radar adds traffic-based anomalies and manually verified records with cause notes. Both are biased toward what they can see: BGP monitor density, probe placement, and traffic that crosses the provider's network. Neither can say "cable X broke" from the event alone.
- **Internet infrastructure.** PeeringDB is a self-reported directory (useful for who registers where; not evidence of a real path). CAIDA's AS relationships and AS2Org are modelled/inferred graphs with long, documented histories and clear AUA terms. RIPE Atlas is active measurement from volunteer probes — excellent for reachability from many vantage points, but it measures the path used at that moment, not the cable route, and can miss failures behind shared or anycast targets.
- **Fault/repair context.** ITU and ICPC give the institutional narrative and aggregate numbers. ICPC is the more honest about limits: it says route and fault data are confidential to owners and not shared, and it does not hold sabotage data. These are context sources, not event datasets.

## Gaps recorded

1. **No open per-cable inventory** combining route geometry, capacity, ownership and landings in machine-readable form (001).
2. **No public fault-level database** from ICPC; route/fault data stay with owners (009). This is the main structural barrier to a cable-attributed outage layer.
3. **Geographic holes in outage detection** where monitor/probe/traffic coverage is thin; absence of an event is not absence of failure (002).
4. **Definitional drift** between "fault", "repair" and "service-affecting incident" across ITU, ICPC and the outage providers; counts are not stackable (008).
5. **Legacy crowd-sourced maps are not a fallback**: `cablemap.info` no longer serves the cable map (checked 2026-12-05; the domain returns unrelated sports content), and Wikipedia-derived inventories age quickly as systems are decommissioned or renamed.

## Definitional cautions

- **Faults vs repairs.** ITU's April 2026 backgrounder cites 170+ repairs worldwide in 2025 (citing ICPC); ICPC's FAQ frames roughly 150–200 faults per year. These are different metrics — a fault can require a repair, and not every fault is publicly reported — so they should not be subtracted or presented as a discrepancy.
- **Cable counts by vintage/definition.** TeleGeography tracks 600+ active and planned systems in 2026; ITU cites "more than 500" as of 2024. Most of the gap is time plus the active-vs-planned definition, not a direct contradiction.
- **Access vs usage.** None of these sources measures cable capacity or utilisation. A cable can be up and still carry little traffic; a route can be congested without a single cable failing.
- **Commercial/operational bias.** Cloudflare's view is strong for Cloudflare-routed traffic and weak elsewhere; IODA is stronger on routing-level reachability than on physical cause. Neither is a neutral census.

## Verification log

Loaded and confirmed: `submarinecablemap.com` (last updated 9 April 2026; free, regularly updated, TeleGeography), IODA API reference (`api.ioda.inetintel.cc.gatech.edu/v2/`), Cloudflare Radar Outage Center and the Radar outages API reference (API token required), `peeringdb.com`, CAIDA AS Relationships and AS-to-Organization catalog pages (both AUA), RIPE Atlas, the ITU backgrounder (April 2026 update), and the ICPC media/FAQ page (20 May 2026 update).

Not usable: `cablemap.info` now returns unrelated sports content, so it is recorded only as a gap, not as a source. The CAIDA catalog URL `/dataset/as2org` returned 404; the working AS-to-Organization page is `/catalog/datasets/as-organizations/`. The IODA dashboard and Cloudflare portal are JavaScript apps and returned thin text on extraction, but their API/documentation pages loaded and describe the same services.

## What I would check next

1. Exercise the IODA v2 and Cloudflare Radar endpoints against a known event window to confirm rate limits, time zone/format conventions, and exactly how `cause` and `scope` are encoded.
2. Ask TeleGeography and SubTel Forum whether any historical per-cable table, route geometry, or bulk extract is available for licensed redistribution; if not, decide whether the free map is the only static layer or whether a licensed almanac purchase is justified.

**Bottom line:** 9 sources, no blocker. The domain is not thin in *supply* — there are good outage and topology feeds — but it is thin in *open, cable-attributed, machine-readable* data. A map of what exists is solid; a map of what is downloadable is not.