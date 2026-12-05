# Unit `emissions` — GHG emissions, air quality, carbon

**Family:** Planet · **Domain:** emissions · **Era:** 5 · **Min sources:** 6 · **Delivered:** 9 (complete)

This unit maps what open data exists for greenhouse gases and air pollutants: who produces it, at what
spatial and temporal resolution, how often it updates, under what terms, and where it breaks. It is a
source inventory, not a dataset of emission levels; no measurements are quoted here beyond coverage
counts and resolution taken from the landing pages I opened.

## Coverage

| # | Source | Producer | What it gives | Resolution / cadence | Grade |
|---|--------|----------|--------------|---------------------|-------|
| 001 | Global Carbon Budget | Global Carbon Project (Univ. of Exeter) | Global carbon budget: fossil CO2, land-use change, atmospheric growth, sinks; country/regional totals | Global, annual; 2026 edition | B |
| 002 | EDGAR | EU Joint Research Centre | Anthropogenic GHG and air pollutants by country, sector and 0.1° grid; 1970–2025 in the 2026 release | Grid + national, annual (some monthly/hourly) | B |
| 003 | OpenAQ | OpenAQ (nonprofit) | Aggregated ground-monitor concentrations of PM, O3, NO2, SO2, CO, black carbon | Point/near-real-time, global but uneven | C |
| 004 | US EPA GHGRP | US EPA | Facility-reported direct/indirect GHG emissions, by gas and source | Point, annual, US only | A |
| 005 | Climate Watch | World Resources Institute | Country GHG by sector and gas, LULUCF, historical and scenario pathways | Country, annual | B |
| 006 | NOAA GML (CCGG) | NOAA Global Monitoring Laboratory | Atmospheric CO2, CH4, N2O, CO from the global reference network; CarbonTracker | Point, daily | A |
| 007 | Climate TRACE | Climate TRACE coalition | Asset-level emissions for power, industry and other sources, aggregated to country/city | Point, monthly | C |
| 008 | CAMS | Copernicus / ECMWF | Atmospheric composition models: air quality, GHG, emissions/fluxes, forecasts and reanalyses | Grid, hourly | A |
| 009 | Global Methane Tracker 2024 | IEA | Anthropogenic methane by country, sector and source, incl. undocumented leaks/flaring | Country, annual | B |

The set deliberately separates **production-side estimates** (001, 002, 004, 005, 007, 009) from
**concentration-side observations** (006) and **modelled atmospheric fields** (008, 003 is an
aggregation of observations). Mixing those without labelling the basis is the main failure mode in
this domain.

## Gaps

- **Facility-level globally: no open data.** Every global facility figure is a modelled allocation;
  the only primary facility dataset here is US-only and threshold-based (004).
- **Monitoring geography: hole, not coverage failure.** OpenAQ (003) can only publish where a network
  feeds it; thin coverage in parts of Africa and South Asia means absence of data is not clean air.
- **Concentration vs emission: definitional drift.** 006 and 008 measure or model the atmosphere;
  001/002/004/005/009 report emissions. Reconciling them needs inverse modelling and an explicit
  statement of basis.

## Contradictions / definitional cautions

- EDGAR (002) is explicitly independent of and compared with national UNFCCC submissions; differences
  are methodological, not errors.
- Climate Watch (005) blends several underlying datasets (it names Climate Watch, PRIMAP-hist, UNFCCC
  and GCP), so a country total need not match any single inventory or that country's own report.
- OpenAQ (003) reports concentrations. A low reading can reflect siting, background mixing or a
  low-cost sensor, not low local emissions.

## What is shaky

- **Licences are mostly "unknown".** The pages opened state access and freshness but not per-dataset
  terms, so I did not guess CC-BY or similar. Only the IEA report states a licence (CC BY 4.0) in its
  citation block, and the Copernicus licence is stated at programme level, not per product.
- **No API or bulk path was exercised.** EDGAR, OpenAQ, GHGRP and CAMS all advertise machine
  access, but I read landing pages only. Field names, pagination, rate limits and registration
  requirements are unverified.
- **Freshness is asymmetric.** EDGAR's 2026 edition covering through 2025 is the most current
  product I saw; GHGRP's latest highlighted release is 2023 while RY2025 reporting was still in
  flight (deadline extended to March 2027), and the September 2025 proposal to remove 46 source
  categories creates real forward uncertainty about coverage.
- **Climate Watch's temporal coverage is dataset-dependent**, so I did not assign a start year.

## What I would check next

Run one small EDGAR query and one OpenAQ query to confirm API shape, pagination and rate limits, and
read the licence page for the Global Carbon Budget dataset and the Climate TRACE data terms before
citing either. Then test whether the EDGAR gridded files reconcile with the national totals, since
that is where proxy-based spatial allocation usually shows up.