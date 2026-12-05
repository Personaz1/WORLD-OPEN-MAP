# Unit coasts — research note

**Scope:** coasts, sea level, erosion and marine heatwaves (Planet family, era 5).
**Result:** 11 verified sources; no blocker. Coverage is strong for global mean/absolute sea level and for marine heatwaves, good for relative sea level and U.S. coastal change, and thin for a current global erosion record.

## What the sources cover

- **Tide gauges / relative sea level.** PSMSL is the global long-record bank of monthly and annual mean sea level from gauges and bottom pressure recorders, in the RLR datum. NOAA CO-OPS supplies the operational U.S. network through its data retrieval API (6-minute to monthly means, predictions, many meteorological variables) and the Sea Level Trends and Extremes product, which adds relative trends, change since the 1983–2001 National Tidal Datum Epoch, extreme water levels and vertical land motion.
- **Satellite altimetry / absolute sea level.** NASA's portal is the entry point for altimetry-based global and local sea level and projections. C3S's sea level indicators give a global mean series plus European regional trends, and the CMEMS Ocean Monitoring Indicator provides the downloadable global mean time series and trend maps. These are the absolute, geocentric counterpart to the gauge data.
- **Coastal change and erosion.** USGS's Coastal Change Hazards Portal is the main U.S. source for shoreline positions, storm-scenario change, sea-level-rise inundation and probabilistic erosion. The JRC Global long-term shoreline evolution database is the only openly downloadable global shoreline-change record found here, but it stops in 2015. NOAA Digital Coast is a portal/aggregation layer for U.S. coastal data, tools and training, not a primary measurement.
- **Marine heatwaves.** NOAA Coral Reef Watch supplies both the bleaching heat-stress suite (SST, HotSpot, Degree Heating Week, alert areas, 5 km, daily from 1985) and the separate general Marine Heatwave Watch classification (Hobday et al. 2018 categories, experimental).

## Quality at a glance

| Grade | Sources |
|---|---|
| A | PSMSL; NOAA CO-OPS API; NOAA Sea Level Trends and Extremes; NASA portal; C3S sea level; CMEMS OMI; CRW bleaching suite; USGS Coastal Change Hazards Portal |
| B | CRW Marine Heatwave Watch (experimental); JRC global shoreline evolution (frozen 1984–2015, update frequency unknown); NOAA Digital Coast (portal/aggregation) |

The A grades are for provenance and method, not for global coverage: several are U.S.-only or single-network sources. The B grades reflect freshness/experimental status or portal aggregation, not unserious provenance.

## Gaps and contradictions worth flagging

- **No current global erosion record.** The JRC global dataset ends in 2015 and lists no update frequency; U.S. products are not global. Modern Landsat/Sentinel archives can be processed with CoastSat-style tools, but that is analysis, not an open global product.
- **Relative vs absolute sea level.** Gauge trends include vertical land motion and use local datums; altimetry gives absolute sea surface height. Mixing them without stating the datum and reference frame is the most likely error in this unit.
- **Coverage bias.** Gauge density and coastal altimetry sampling are uneven; the Global South is undersampled, so global averages can hide local trends.
- **Definitional split inside CRW.** Bleaching heat stress (Degree Heating Week vs maximum monthly mean) and the Marine Heatwave Watch (Hobday 90th percentile) label the same SST field differently. Both are legitimate; they answer different questions.

## What I would check next

Test the Copernicus Marine Toolbox and a CRW NetCDF request for authentication, rate limits and current latency; then compare the C3S and CMEMS global mean sea level series for version differences and check whether JRC has a newer shoreline release.