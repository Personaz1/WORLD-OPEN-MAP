# Unit `connectivity` — research note

**Unit:** connectivity · Family: Knowledge · Domain: connectivity · Era 4 · Min sources: 6
**Delivered:** 9 sources (6–12 range), all schema-validated.

## What I covered

The domain splits into five sub-themes and I tried to hit each with a different *kind* of source, not five versions of the same survey:

| Sub-theme | Sources | Type of evidence |
|---|---|---|
| International penetration | ITU DataHub (002), World Bank WDI (003) | Administrative/registry data, compiled |
| Measured performance | Ookla Speedtest Global Index (004) | Crowdsourced measurements |
| Real-time reachability / outages | Cloudflare Radar (005) | Passive network observation |
| National deployment | FCC National Broadband Map (006) | Provider-reported footprints, census-block |
| Household/individual use | Eurostat (001) | Official EU survey |
| Mobile | GSMA The Mobile Economy 2026 (007) | Industry modelling |
| Data centres (energy) | IEA (008) | Bottom-up modelling |
| Data centres (industry) | Uptime Institute 2026 (009) | Annual industry survey |

Nine rows: two A/B official statistical authorities for national/regional use, one primary global producer (ITU), one delivery path (World Bank) explicitly flagged as such, two commercial measurement sources (Ookla C, GSMA C), one real-time network observer (Cloudflare B), one intergovernmental energy model (IEA B), and one industry survey that is paywalled (C, unverified).

## Quality grades, honestly applied

- **A (2):** Eurostat and ITU. Both are official statistical producers with regular cycles and open access. Eurostat is A for *EU household/individual use only* — it says nothing about speed, and it stops at age 16–74.
- **B (3):** World Bank (B because it is a delivery path, not a producer), Cloudflare Radar (B: excellent for events, a single-vantage sample for levels), IEA (B: strong modelling with wide uncertainty, aggregated to global/regional).
- **C (3):** Ookla (volunteer sample, proprietary terms), GSMA (industry self-report and modelling), Uptime Institute (self-reported, voluntary sample, paywalled).
- **D:** none. Nothing in this domain is crowd-sourced or legacy enough to warrant it — the failure mode here is *definitional*, not provenance.

## Verification

Eight sources were loaded directly and confirmed to be what I describe. One could not be loaded: the Uptime Institute 2026 survey PDF returned a billing/paywall error on the fetch side, so `connectivity-009` is `verified: false`, `confidence: medium`, and its caveat says so explicitly. The row is still defensible because the report's existence, 16th-edition status, July 2026 date, 800+ respondent counts and paywall structure come from the publisher's own indexed report and press materials — but the parent should treat its numbers as unconfirmed.

## What looks shaky

1. **The definitional layer is the real problem.** "Internet access" here means population coverage in one source, household connectivity in another, unique subscribers in a third, and measured median speed in a fourth. These are not variants of one indicator and should never be charted on the same axis without a stated definition.
2. **Reference populations differ** (all ages vs 16–74), as do reference windows (point-in-time subscriptions vs three months of use vs twelve months of use) and units (SIMs vs unique subscribers vs connections). ITU subscription counts in particular can exceed population because of multi-SIM use.
3. **No global, open, facility-level data centre dataset exists** that I could verify. Uptime is the industry standard but subscription-gated; IEA is modelled energy only. Anyone claiming an open global data centre map is probably selling one or modelling one.
4. **Only the US has a census-block deployment layer** at scale. For most low-income countries the stack is operator-reported aggregates plus a volunteer speedtest sample.

## Structured gaps

Four: no open access to a facility-level data centre inventory (`no_open_access`, source 009); definitional drift across coverage/access/adoption/performance (`definitional_drift`, source 002); a geographic hole outside the US for verified deployment (`geographic_hole`, source 006); and volunteer-sample bias in speed rankings (`systematic_bias`, source 004).

## Contradictions recorded

One, and it is definitional rather than a factual dispute: ITU mobile-cellular *subscriptions* can exceed population while GSMA's *unique subscriber* penetration cannot. Differencing them produces a false "multi-SIM premium" that is really a units error.

## What I would check next

Test the ITU DataHub API base URL (`api.datahub.itu.int/v2`) for real pagination and rate limits on a multi-country indicator, and confirm whether any licence-free facility-level data centre inventory exists outside Uptime's subscription survey before treating that as a genuine gap.

## Method note

Followed the contract's producer-first rule: ITU, FCC, Eurostat, GSMA, IEA and Uptime are the producers; World Bank and Ookla are delivery/analysis layers. Every URL was opened except the one flagged. No measurements were quoted in `sources.json` beyond what the pages themselves display, and no metadata was invented — unknown licenses and start years are written as `unknown`/`null` rather than filled in by guess.