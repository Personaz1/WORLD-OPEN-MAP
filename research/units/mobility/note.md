# Mobility — research note

**Unit:** `mobility` · **Family:** Built · **Era:** 5 · **Domain:** mobility
**Sources:** 8 · **Coverage:** air traffic, shipping/port calls, mobility patterns

## Bottom line

There is no single open global source that joins flights, ships and people. The air stream splits into an official US administrative series, a research ADS-B network and an open airport inventory. The maritime stream is AIS/VMS-derived and partly modelled: port calls and vessel presence are observable, but cargo, port authority records and small craft are not. Mobility-pattern data are rich in the US and UK and thin or absent elsewhere. Eight sources are recorded in `sources.json`; all were opened and verified during this batch.

## Sources at a glance

| Source | What it gives | Access / licence | Grade | Confidence |
|---|---|---|---|---|
| OurAirports | Global airport, heliport and seaplane-base points with runways, navaids and frequencies | Bulk CSV, GitHub; public domain | B | High |
| BTS Airline On-Time | US domestic scheduled-service flight and airport-level times, delays, cancellations | Portal and bulk; unknown (US federal work) | A | High |
| OpenSky Network | Global ADS-B/Mode-S/ADS-C/FLARM/VHF state vectors and tracks | REST API, OAuth2; research/non-commercial, commercial licence | B | Medium |
| IMF PortWatch | Daily port calls and modelled import/export tonnage by port and chokepoint | Portal, bulk, API; unknown | B | High |
| Global Fishing Watch | Global AIS/VMS vessel presence, apparent fishing, port visits, satellite detections | API v3, bulk export, 4Wings; CC BY-NC 4.0 (some Apache 2.0) | B | High |
| MarineCadastre AIS | US coastal one-minute AIS points, recent years in daily CSV.ZST | Portal and bulk; unknown | A | High |
| LEHD LODES | US block-level job flows and residence/workplace characteristics | Bulk state files, tools; public domain | A | High |
| UK National Travel Survey | English household travel patterns, trip rates, mode, distance, car access | Portal and tables; statistics open, microdata licensed | B | High |

## Air traffic

**OurAirports** is the only open source here that is purely infrastructural. It inventories aerodromes, runways, navaids and frequencies at nightly refresh, under a public-domain release. It is excellent for point locations and physical characteristics, and useless for traffic: it has no movements, capacity, routes or schedules. Coverage follows contributor activity, so a missing airport is a gap in the catalogue, not evidence that the airport does not exist.

**BTS Airline On-Time Performance** is the strongest official air series. US certified carriers above the revenue reporting threshold report scheduled and actual gate times, delay causes, cancellations and diversions; BTS provides both aggregated tables and individual flight records, monthly, from 1987 or 1995 depending on which page is read. It is US-only and biased toward large domestic scheduled carriers. Foreign, charter, private and many regional operations are outside the core product. The "on-time" label is a gate-arrival/departure threshold, not a passenger-experience measure.

**OpenSky Network** supplies global, receiver-dependent ADS-B and related broadcasts. Its value is density of coverage and research-grade state vectors; its weakness is that coverage is a function of receiver placement, so Europe and North America are much better than oceans and many regions. It is not an air-traffic-control source and carries no schedule, passenger or cargo data. Historical access is shallow on the public REST API; deeper history runs through the institutional Trino interface or a licence. Commercial use requires permission, so the "free" label is conditional.

## Shipping and port calls

**IMF PortWatch** is the strongest integrated port-level source. It combines satellite and terrestrial AIS from the UN Global Platform with vessel-registry attributes and port boundaries. A port call is defined as a ship entering the port boundary, with very short stays and no draft change filtered out as transit; import/export tonnage is estimated from payload change and deadweight tonnage by ship category. That makes it good for relative activity, chokepoint exposure and disruption, and weaker for precise trade values. It is modelled, not a customs record. AIS can be switched off, satellite and terrestrial coverage varies, and port boundaries and ship attributes change over time. The site's headline port/chokepoint count and the data-page components do not obviously reconcile, so treat component counts as revision snapshots.

**Global Fishing Watch** extends the maritime picture beyond commercial shipping: AIS and government VMS feeds plus SAR and Sentinel-2 detections produce apparent fishing effort, vessel identity, encounters, AIS gaps and port-visit events from 2012 to near real time. The key word is *apparent*. Fishing and port activity are inferred from positions and machine-learning classification, not observed intent or port-authority records. VMS sharing is uneven, AIS-off vessels are invisible, and SAR/optical detections are weather- and coverage-limited. The API is non-commercial (CC BY-NC 4.0), with some datasets and code under Apache 2.0; token registration and rate limits apply.

**MarineCadastre AIS** is the official US coastal record: USCG Nationwide AIS receivers, processed by NOAA and BOEM, with one-minute points in recent years and daily CSV.ZST files. It is excellent for US coastal vessel tracks and volume, and it is a different object from a port-authority call log. Small craft without AIS are missed, earlier records have encrypted MMSI and missing names/call signs, and AIS is a safety broadcast, not a manifest. File volume is large; the historical formats change, so long series need format handling.

## Mobility patterns

**LEHD LODES** is a US block-level administrative product. It links payroll and unemployment-insurance records to tabulate jobs and home-to-workplace flows, with residence and workplace characteristics by age, sex, race, ethnicity, education and earnings bands. The current 8.5 release adds 2024. It counts jobs, not people, and covers payroll/UI employment, so informal and some gig work is undercounted. Missing geography is imputed, and the 2010/2020 census block base changes across vintages. It is a strong source for commuting and spatial labour-market flows, not for all trips.

**UK National Travel Survey** is an England-only household survey with trip diaries and questionnaires, producing annual estimates of trip rates, distance, mode, car availability and licence holding. Published statistics are open; detailed microdata requires a UK Data Service licence and is not for commercial use. It is survey-based and self-reported, so small areas and rare modes are imprecise, and it excludes people outside surveyed households. Mode and purpose definitions differ from other travel surveys, so cross-country comparison needs care.

## Gaps, contradictions and shaky points

- No open source provides global scheduled passenger flights with passenger counts; commercial flight data is proprietary and OpenSky explicitly excludes schedules.
- No open source is a complete global vessel-call record. MarineCadastre is US coastal; PortWatch and GFW depend on AIS/VMS; AIS-off and unequipped vessels are unobserved.
- "Port call" is not harmonised. PortWatch's minimum-stay/no-draft-change rule differs from port-authority and other AIS-derived definitions, so counts are not directly comparable.
- Mobility-pattern coverage is US/UK-centric. LEHD and NTS cannot support global commuting or travel comparisons without national survey or administrative harmonisation.
- OpenSky's public historical access is shallow (about one hour; a 30-day track query is experimental), so historical global air-traffic analysis needs institutional access or a licence.
- BTS's landing page says 1995 onward while its OST_R profile says 1987–present; the difference may reflect which table is described.
- OpenSky's API docs call the 30-day track query experimental while its FAQ says historical flight data are only for previous days; the practical depth is access-tier dependent.
- Licence fields are `unknown` for BTS, PortWatch and MarineCadastre because I did not read their full terms pages. They are US federal or IMF products, but I am not guessing the exact terms.

## What I would check next

Download one LODES OD file and one PortWatch daily port file to confirm field names, vintage and update dates. Read the OpenSky, BTS, PortWatch and MarineCadastre terms/licence pages for exact commercial-use and redistribution language. Then test whether the PortWatch port-call definition can be reproduced from the daily file's arrival and draft-change fields.