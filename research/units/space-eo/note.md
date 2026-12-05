# space-eo — Earth observation missions, sensors, data products and policy

Unit: `space-eo` · Family: Planet · Domain: `earth_observation` · Era 4 · 9 sources (minimum 6)

## What this unit covers

The unit maps the supply of Earth observation data, not measurements: who operates the mission, what sensor and product are actually delivered, at what spatial and temporal scale, under what access rule, and where the chain breaks.

| # | Source | Role in the map |
|---|---|---|
| 001 | Copernicus (EU) — Access to data | Sentinel constellation and the free, full and open policy; CDSE and WEkEO as access paths |
| 002 | USGS — Landsat Collection 2 Level-2 | Long-running optical scene products, surface reflectance and surface temperature, 1982–present |
| 003 | NASA/CNES — SWOT | KaRIn interferometry and nadir altimetry; water surface elevation, extent, storage and discharge products |
| 004 | NASA/ISRO — NISAR | Dual-band L/S-band SAR, 3–10 m, 12-day repeat; L-band global, S-band India/calibration sites |
| 005 | NASA SAR Handbook, Ch. 2 | Sensor and access taxonomy from Seasat to NISAR/Biomass; free/open versus commercial |
| 006 | JAXA — ALOS Data Users Handbook (ASF) | ALOS/ALOS-2 product definitions, data nodes and commercial distribution |
| 007 | NASA CSDA | Commercial EO data as a procurement channel, not a public archive; USG licence tiers |
| 008 | NASA GPM — IMERG V07 | Half-hourly 0.1° precipitation with Early/Late/Final latency tiers |
| 009 | GEO — Revised Data Sharing and Data Management Principles (PB-23.12) | International open-data-by-default policy and data-management lifecycle |

## What the rows agree on

- **Mission ≠ product.** Every usable row separates the mission from the product level: Landsat L1 versus L2, SWOT L1B versus L2, NISAR L0–L3, IMERG L3 runs. A mission being open does not mean every derived product is open, and a product being validated does not mean it is global or timely.
- **Open is a spectrum.** Copernicus and IMERG are openly shared; Landsat has no restrictions on use; NISAR is free and open under the mission policy; ALOS-1 became unrestricted in 2015 while ALOS-2 is commercial; CSDA is a US Government procurement channel with a minimum USG licence. These are not interchangeable claims.
- **Latency is a product attribute.** IMERG's ~4 h, ~14 h and ~4-month runs are the same phenomenon at different maturities; SWOT's nadir IGDR/OGDR and L2 GDR have very different turnaround. A "real-time" claim needs the run and the processing level attached.
- **Coverage is often masked, not complete.** SWOT high-rate land data sit inside a downlink mask, and land products are described for rivers wider than 100 m and lakes of 15 acres or more. Absence inside a mask is not absence of water.
- **Policy is guidance or procurement, not a licence.** GEO's principles are normative and self-assessed; CSDA's EULAs determine what a given researcher may see. Neither substitutes for the dataset's own terms.

## Gaps recorded in `sources.json`

1. **No open access at commercial resolution** (007). Vendors sell; CSDA shows what the US Government can acquire.
2. **Definitional drift in IMERG** (008). The run choice changes the value for the same hour and version changes the record.
3. **Systematic bias in optical coverage** (002). Clouds, night and snow mean clear-sky sampling is not a design sample.
4. **No global high-rate water data** (003). The HR mask plus minimum river/lake size bounds the product.

## Contradictions flagged

- Copernicus' "free, full and open" is qualified by registration, quotas and security exceptions.
- ALOS-1 is unrestricted while ALOS-2 PALSAR-2 is commercial; "ALOS data" is two access regimes.

## Verification log

All nine URLs were loaded with a browser/HTTP extractor during the unit window. Two were partial reads and are marked accordingly: the ALOS handbook PDF was read only in part (its licensing detail leans on the ASF EULA and the SAR Handbook's access table), and the GEO document is guidance rather than data, so it cannot evidence enforcement by any provider.

The Copernicus page loaded successfully from `copernicus.eu`. The EU Space Policy data-access page, which states registration, quota and security-exception language explicitly, returned HTTP 403 to the extractor; that language is reflected in the caveat and gaps but should be re-checked against the live EU page before publication.

No download was executed end to end. Earthdata, EarthExplorer, ASF and Bhoonidhi login flows, OPeNDAP access and licence-tier behaviour are therefore untested. That is the main reason several rows carry `confidence: high` on provenance but no claim about actual file retrieval.

## What I would check next

1. Pull one Sentinel-2 metadata record from the Copernicus Data Space Ecosystem to fix resolution, revisit and processing-level facts; the programme page deliberately omits mission specifications.
2. Run one IMERG Final granule through OPeNDAP to confirm version pinning, file structure and the exact calibrated variable name.
3. Re-check the EU Space Policy data-access page (HTTP 403 here) and one CSDA licence tier page to confirm the registration/quota/security wording and the USG minimum.