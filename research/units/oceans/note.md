# Unit `oceans` — research note

**Unit:** oceans · **Family:** Planet · **Domain:** oceans · **Era:** 4 · **Minimum:** 6 sources · **Delivered:** 9

## What I covered

The unit scope asks for four pillars — ocean observation, fisheries catches, marine areas, and sea temperature — with OBIS, Sea Around Us, Copernicus Marine, and FAO named as priorities. I filled those and added the main independent observation/archive and boundary entries so the set is not just one aggregator per pillar:

| ID | Source | What it supplies | Access | Grade |
|---|---|---|---|---|
| oceans-001 | OBIS integrated occurrences | Species occurrence records (point events) with provenance, depth, and QC | Portal, API, R, AWS GeoParquet | B |
| oceans-002 | Sea Around Us | Reconstructed, sector- and spatially allocated catch, including unreported and artisanal sectors | Portal, CSV, R/API | B |
| oceans-003 | FAO Global Capture Production | National-reported nominal catch by country, species, and fishing area | Portal, CSV/Excel, bulk zip | A |
| oceans-004 | Global Fishing Watch | Apparent fishing events/hours from AIS and VMS | Portal, API/packages, download portal (account) | B |
| oceans-005 | CMEMS OSTIA L4 NRT SST | Daily gap-free 0.05° SST and sea-ice analysis | Portal, API/STAC, NetCDF (registration) | A |
| oceans-006 | NOAA OISST v2.1 | Daily 0.25° SST analysis with anomaly/error fields | Portal, NetCDF, THREDDS/ERDDAP, mirrors | A |
| oceans-007 | Argo (NCEI GADR/GDAC) | Subsurface temperature, salinity, pressure, oxygen profiles | Portal, HTTPS/THREDDS, NetCDF | A |
| oceans-008 | WDPCA via Protected Planet | Marine/coastal protected areas and OECMs | Portal, full download (terms) | B |
| oceans-009 | Marine Regions | Marine gazetteer, EEZ/maritime boundaries, sea areas, regional classifications | Portal, downloads, R package | B |

Every row was loaded during this session and is marked `verified: true`. One row is `confidence: medium` (Marine Regions), where the landing page confirms the gazetteer but not a licence or start date; three rows carry `unknown` licences (FAO, Argo, and Marine Regions), which I recorded rather than invent.

## What the mapping shows

**Observation is not a single product.** The temperature set contains two different kinds of analysis: CMEMS OSTIA (daily, 0.05°, gap-free L4, Met Office/CMEMS) and NOAA OISST (daily, 0.25°, NOAA CDR, blended satellite/ship/buoy/Argo with an error field). Argo is the only pure profile-observation entry and covers the upper ~2,000 m. Treating these as one "sea temperature" dataset would hide the difference between a gap-free analysis and a sample of profiles.

**Fisheries data split by what they measure, not by quality.** FAO is reported nominal catch (administrative, excludes unreported and discarded catch). Sea Around Us is a reconstruction of total catch including unreported and artisanal sectors. Global Fishing Watch is apparent fishing activity from vessel transmissions, not catch. They are not interchangeable, and their divergence is definitional. The same applies to OBIS: an occurrence record is a sampled observation with effort effects, not an estimate of abundance.

**Marine areas are two different geospatial objects.** WDPCA is protected-area/OECM footprints; Marine Regions is a marine place and boundary gazetteer (EEZs, IHO sea areas, regional classifications). They can overlap or disagree without either being wrong, and they should not be merged without naming the layer.

**Coverage is uneven in a systematic way.** Reporting and observing capacity drive where data exist: national fisheries reports, voluntary protected-area submissions, AIS/VMS transmissions, and survey/float deployments all under-represent regions with weaker capacity. Deep sea, international waters, and remote coasts recur as blind spots across several rows.

## Gaps and contradictions recorded

- **Systematic bias** in national reporting and voluntary submission (WDPCA, FAO).
- **Geographic holes** in open coverage (deep sea, IWM, under-surveyed regions; Argo upper-ocean only).
- **No open access** for WDPCA redistribution: non-commercial, no sub-licensing or redistribution without UNEP-WCMC permission.
- **Definitional drift** between reported catch, reconstructed catch, and apparent fishing hours; and between the two SST analyses.
- **Contradictions:** FAO vs Sea Around Us definitional divergence; WDPCA footprints vs Marine Regions boundaries; OSTIA vs OISST method/input differences. None is framed as a simple error.

## Verification and metadata cautions

- **CMEMS OSTIA:** the product page and STAC record confirm 0.05° daily L4, global coverage, and a 2007-01-01 to 2026-12-03 archive window. The STAC `"license"` field says `"proprietary"`, while the product user manual cited in the STAC record says the original products are CC BY 4.0. I recorded the manual's CC BY 4.0 but flagged the conflict; this needs dataset-level confirmation.
- **WDPCA:** the licence page is explicit about non-commercial use and no redistribution/sub-licensing. Protected Planet says the WDPCA merged WDPA and WD-OECM in 2025 and updates monthly; the WDPA spatial database dates to 1981.
- **FAO:** the query page is live and returns 1950–2024 capture production with quality flags. I did not verify a specific dataset licence, so the row says `unknown`.
- **OBIS:** the access page and data policy confirm IOC-UNESCO framing, mixed CC0/CC BY/CC BY-NC (and some NC/ND/SA) dataset licences, and sensitive-record handling. I left `temporal_start` null because the earliest record varies by dataset and I did not establish it.
- **Argo:** the NCEI page confirms the GADR/GDAC archive and NetCDF formats. The 1995 start comes from NCEI's dataset metadata for the GADR (early profiling-float records), not from the landing page itself. No explicit licence is named on the page, so the row says `unknown`.
- **Marine Regions:** the landing page confirms the gazetteer, statistics, and versioned updates, but not a licence or a firm start date; both are `unknown`/`null` in the row.

## What I would check next

Confirm the OSTIA archive window and licence at the dataset level; test the FAO Fisheries bulk zip and the OBIS AWS GeoParquet availability; and check whether Protected Planet requires an account for the full WDPCA download, since the page does not say.