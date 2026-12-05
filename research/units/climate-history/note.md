# climate-history — source note

Unit `climate-history` (family Planet, domain `climate_history`, era 4). Task: map what open data exists for temperature, precipitation, extremes and climate normals — station to reanalysis — at what resolution, cadence, licence and with what blind spots. This is supply mapping, not measurement.

## What I covered

Nine sources, all opened and confirmed:

| # | Source | Producer | Coverage | Access |
|---|--------|----------|----------|--------|
| 001 | GISTEMP v4 | NASA GISS | Global land+ocean grid and mean, 1880–, monthly | free, no login |
| 002 | HadCRUT5 (5.2.0.0) | Met Office Hadley Centre + CRU UEA | Global 5° grid and regional means, 1850–, monthly | free, OGL v3 |
| 003 | Berkeley Earth data | Berkeley Earth | Global land/ocean, national/regional, local; 1850– (land to 1750) | free, CC BY-NC 4.0 |
| 004 | ERA5 single levels | ECMWF / Copernicus C3S | Global 0.25° grid, 1940–, hourly | free with CDS account |
| 005 | GHCN-Daily | NOAA NCEI | >100,000 stations, 180 countries/territories, daily | free, public domain |
| 006 | GPCC precipitation analyses | DWD / WMO | Global land 0.25°–2.5°, 1891–2019 full data; monitoring to present | free, unrestricted |
| 007 | CHIRPS v3 | UC Santa Barbara CHC | 60°N–60°S, 0.05°, 1981–, daily/pentad/monthly | free, CC BY 4.0 |
| 008 | Climate at a Glance | NOAA NCEI | Global/hemisphere/region temperature and precipitation, monthly; U.S. state/county/city | free, public domain |
| 009 | U.S. Climate Normals 1991–2020 | NOAA NCEI / NWS | ~15,000 U.S. stations, 30-year normals, multiple statistics | free, public domain |

The temperature side is deliberately redundant: GISTEMP, HadCRUT5 and Berkeley Earth are independent reconstructions with different inputs, baselines and coverage, so they are the right set for testing whether a global anomaly signal is robust. GHCN-Daily is the underlying archive rather than a finished product; GPCC and CHIRPS are the two gauge-based precipitation routes (one long historical, one high-resolution recent); ERA5 is the model-based completeness layer that fills gaps the gauges leave.

## What the pages actually say

- **GISTEMP v4** is updated around the 10th of each month from GHCN v4 and ERSST v5, with late reports and corrections; it ships as plain text, netCDF, Zarr and subbox grids plus an uncertainty ensemble. The overview page does not state a licence.
- **HadCRUT5** blends CRUTEM5 land and HadSST4 sea-surface temperatures, is gridded at 5° with a 1961–1990 reference, and exists in non-infilled and infilled forms with a 200-member ensemble. Version 5.2.0.0 landed on 18 September 2026; it is OGL v3.
- **Berkeley Earth** says its global data begin in 1850 and some land-only records reach 1750, and that newer products use machine learning for resolution. Licence is the main constraint: CC BY-NC 4.0, commercial on request.
- **ERA5** is a 1940–present hourly reanalysis on 0.25°, with a 10-member ensemble at 0.5° and daily updates; ERA5T is available in about five days and final about two to three months later, and can be revised.
- **GHCN-Daily** holds records from more than 100,000 stations in 180 countries/territories, roughly 20,000 updating in any 30 days; about half report only precipitation and only over 25,000 report Tmax/Tmin. It is deliberately **not homogenized**, and international records often stopped decades ago (Brazil/South Africa precip in the late 1990s, India in 1970).
- **GPCC** runs under WMO auspices. Full Data Monthly V.2020 covers 1891–2019 from up to 53,000 stations at 0.25°–2.5°; Monitoring V.2020 covers 1982–present with 7,000–9,000 stations at 1°/2.5°; First Guess is about five days behind. The gauge analyses are not bias-corrected for gauge errors, and the full-data record ends in 2019.
- **CHIRPS v3** spans 60°N–60°S from 1981 at 0.05°, built from pentad satellite-plus-station estimates with daily products partitioned using ERA5 or IMERG. The pentad and monthly products are fundamental; the daily record uses a date-label convention. CC BY 4.0.
- **Climate at a Glance** is a near-real-time analysis layer (NOAAGlobalTemp + GPCP CDR) with CSV/JSON/XML output; recent months are preliminary.
- **U.S. Climate Normals** are official 30-year normals for almost 15,000 stations, released every ten years (1991–2020 in May 2021, v1.0.1 in 2023 for 23 sites), with 15-year supplemental normals and contiguous-U.S. gridded normals. NCEI explicitly warns that the 1981–2010 and 1991–2020 sets were homogenized in different vintages, so station-level comparisons between them are unreliable.

## Where it is thin, and why

The honest gaps are coverage and homogeneity, not access. Open access is excellent: every source here is free, and eight require no account. What is missing is (a) dense gauges over Africa, Antarctica and much of South America, which gridded products paper over by interpolation; (b) any equivalent official global normals product — the normals coverage is U.S.-only; (c) homogenization in the raw station archive, so GHCN-Daily is not directly comparable in trend terms to adjusted products; and (d) a single canonical global precipitation series, since GPCC and CHIRPS differ in station set, period and baseline.

Two further limits are structural rather than missing data. Reanalyses and gridded products are estimates, not measurements, so they smooth point-scale extremes; and normals are a fixed-period baseline, not a trend record. The unit's "extremes" angle is only partly served: GHCN-Daily supplies Tmax/Tmin and daily precipitation with quality flags and is the basis for WMO extreme verification, but there is no dedicated open global extremes index in this batch.

## Quality judgement

Grades are provenance + method + openness + freshness, not the publisher's self-description. GISTEMP, HadCRUT5, ERA5, GHCN-Daily, GPCC, Climate at a Glance and the U.S. normals are A: official or intergovernmental producers with regular revision and open access. Berkeley Earth and CHIRPS are B: strong academic/consortium method with good access, but a non-commercial licence (Berkeley) or an estimate-based monitoring design (CHIRPS) keeps them below the official-authority bar. None is D.

## What I would check next

Test whether ERA5 native-resolution or non-gridded products need a separate registered or paid CDS tier, and compare GPCC Full Data Monthly with CHIRPS v3 final over 2024–2025 to see whether their global precipitation anomalies agree beyond their shared gauge inputs. Also worth testing is whether the NOAA Climate at a Glance global temperature series and GISTEMP agree closely enough to be used interchangeably for a specific decade, or whether the difference is baseline and method.