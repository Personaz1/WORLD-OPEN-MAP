# health-surveillance — research note

**Family:** Life · **Domain:** surveillance · **Era:** 5 · **Sources:** 12, all opened and checked on 2026-12-05 · **Contract:** `research/CONTRACT.md`

## What the unit needs

Global and country, event-driven: outbreak reports, case counts, event-based surveillance and IDSR. The useful map separates three things that are often conflated — **event alerts** (something may be happening), **notifiable-disease counts** (cases reported to an authority) and **laboratory detections** (pathogens found in tested specimens) — and makes the latency and reporting bias between them visible. It also has to separate **primary reports** from **aggregators**, because many event feeds draw on the same informal reports and are not independent evidence.

## Source map

| ID | Source | Producer | What it measures | Scale / cadence | Access | Grade |
|---|---|---|---|---|---|---|
| 001 | Disease Outbreak News (DON) | WHO | Confirmed or potential acute public health events meeting IHR 2005 Art. 11.4 disclosure criteria | Global; event-driven, days–weeks lag | Portal; alerts | A |
| 002 | ProMED-mail | ISID | Expert-moderated alerts on suspected/confirmed human, animal, plant, food-safety and environmental events | Global; several per day | Portal archive; no API | C |
| 003 | WAHIS | WOAH | Officially validated animal disease notifications, Listed and emerging diseases, since 2005 | Global; event-driven, immediate notification | Portal, maps/dashboards, extraction | A |
| 004 | FluNet | WHO GISRS / Global Influenza Programme | Influenza virus detections by subtype from National Influenza Centres | Global, country; weekly, since 1997 | Portal, CSV + data dictionary | A |
| 005 | Nextstrain | Nextstrain / contributing labs | Pathogen genomic clusters, lineages and spread in interactive phylogenies | Global; irregular, as sequences arrive | Portal, per-dataset downloads/APIs | B |
| 006 | Surveillance Atlas of Infectious Diseases | ECDC | Reported cases for selected notifiable diseases, from TESSy | EU/EEA and TESSy-reporting countries; cycle not stated | Portal; TESSy direct access by application | B |
| 007 | GLASS | WHO | National AMR isolate and antimicrobial-consumption data, with focused modules | Global, participating countries; report cycle | Portal, dashboard, reports | B |
| 008 | NNDSS Weekly Data | CDC / CSTE | Provisional weekly counts of nationally notifiable US conditions, with 52-week max and YTD fields | US, territories, non-US residents; weekly | API (Socrata/OData), CSV, portal | A |
| 009 | Communicable Disease Threats Report (CDTR) / Public health events | ECDC | Epidemic-intelligence assessments of communicable diseases of concern to the EU, plus global situation updates | EU focus with global context; weekly until Oct 2026, daily since | Portal archive; no bulk API | B |
| 010 | Weekly Epidemiological Record (WER) | WHO | Official weekly epidemiological updates on cases and outbreaks of IHR and other communicable diseases | Global; weekly since 1948 (first issued 1926) | Portal, HTML editions, free PDFs | A |
| 011 | HealthMap | Boston Children's Hospital (Computational Epidemiology Group) | Automated alerts on reported/suspected human and animal outbreaks, assembled from news, eyewitness, expert and official reports | Global; real-time, 24/7/365 | Portal and alert index; no bulk API; personal-use terms only | C |
| 012 | NCBI Pathogen Detection | NCBI / NLM / NIH | Integrated bacterial and fungal pathogen genomes from surveillance and research, with transmission-chain clustering and AMRFinderPlus screening | Global; real-time analyses as sequences deposit | Portal; bulk download not confirmed | B |

## What the sources actually are

**Event-based feeds.** DON is the authoritative narrative channel: it states that its list is *not* an exhaustive list of events WHO is responding to and is limited to events meeting disclosure criteria. That makes it excellent for authoritative event framing and useless as a complete inventory. ProMED is the opposite profile: a large, continuously updated archive of expert-moderated alerts that includes suspected, unconfirmed, animal, plant and food-safety events. Its value is speed and breadth; its weakness is that a post is a tip, not a case count, and the same event can be posted more than once.

**Event-based aggregation.** CDTR adds a systematic EU epidemic-intelligence layer: ECDC staff assess reports from multiple sources and publish a periodic summary, with a global situation section and diseases targeted for eradication. It is a bulletin for professionals, not a case series, and since October 2026 the public-facing route has shifted from a weekly report to daily updates on the Public health events page. HealthMap is a different mechanism again — automated natural-language processing of online news, eyewitness reports, expert discussions and official reports, geolocated and classified in real time. It is the only source here built for continuous machine-readable-style browsing rather than editorial or expert review, and it is explicitly an aggregator: its terms permit personal information use only and prohibit systematic retrieval, so it informs a map or a human reader rather than a reproducible bulk analysis.

**Official periodic reporting.** WER is the long-running official record: first issued in 1926, entrusted to WHO in 1948, published every week since, with free electronic editions and PDFs each Friday. It covers IHR diseases and other communicable diseases of public health importance, including emerging and re-emerging infections. Its value is historical depth and official framing; its weakness is that it is a publication, not a surveillance system, and each edition reflects what was reported and judged newsworthy at the time.

**Animal health.** WAHIS is a genuine intergovernmental notification system, not a news aggregator: Veterinary Services report, WOAH validates, and the data cover Listed and emerging terrestrial/aquatic diseases in domestic animals and wildlife since 2005. It is the best open route into zoonotic and livestock event data, but it is animal health only and inherits reporting completeness gaps.

**Virological, genomic and laboratory surveillance.** FluNet is a laboratory reporting system, not a case registry: it counts influenza viruses detected by subtype, weekly, from GISRS National Influenza Centres. Nextstrain is a different product again — phylogenetic analyses of submitted genomes. NCBI Pathogen Detection is a repository and analysis layer over bacterial and fungal genomes from food, environmental and patient sources, clustering related sequences to propose transmission chains and screening for resistance, stress-response and virulence genes. Together the three distinguish *what was detected in a specimen* (FluNet), *how a pathogen is related to others* (Nextstrain) and *what has been sequenced and what resistance genes it carries* (NCBI). None of them measures incidence.

**National reporting systems.** ECDC's ATLAS assembles Member State TESSy data into tables and maps; it is regional, curated and report-cycle based. NNDSS is the US national notifiable-disease system, now published as a weekly provisional dataset with an OData/Socrata API and CSV export. GLASS is a voluntary WHO system for AMR isolates and consumption, with focused modules for emerging resistance, fungi, gonorrhoea and One Health.

## Access mechanics

- DON and ProMED are narrative/web products; no confirmed bulk API. ProMED has a long archive but no open schema.
- WAHIS offers interactive maps/dashboards and extraction; the extraction route is not a documented open bulk download in the landing-page text.
- FluNet explicitly offers a full CSV dataset plus a data dictionary, and uploads are for registered users only — the reading path is open, the writing path is not.
- Nextstrain publishes per-dataset analyses; code is open source, but sequence and metadata come from GISAID/ENA and other repositories under their own terms.
- ATLAS is an interactive tool; direct TESSy access is by application, so "open" depends on which data slice you need.
- GLASS is a portal/dashboard/report system; the landing page does not document a bulk API.
- NNDSS is the most machine-readable of the set: Socrata/OData, CSV, and a documented 16-column schema with flag codes. The dataset page is JavaScript-rendered, so the schema was read from its `about_data` page.
- CDTR is a publication archive plus a live public health events page; it has no bulk API and the publication route changed from weekly to daily in October 2026, so a time series built from the archive and from the current page are not the same series.
- WER offers HTML editions and free PDFs but no confirmed bulk API; the archive is deep but the current landing page is a portal to the latest issue.
- HealthMap has a searchable alert index and map but no documented open API or bulk download, and its terms prohibit systematic retrieval. It is a reading tool, not a dataset.
- NCBI Pathogen Detection provides integrated analyses and sequence data, but the landing page does not confirm a stable bulk-download endpoint; the access path should be treated as portal-only until tested.

## Latency and the "no report" problem

None of these sources has a coverage estimate. A missing event report can mean no disease, no notification, no reporter, a disclosure decision, or a lag. DON is days to weeks after notification and selected; ProMED is multiple updates per day but depends on moderator and reporter networks; WAHIS notifies immediately for exceptional events but validation and dashboard updates follow; FluNet is weekly with variable laboratory reporting lag; NNDSS is weekly provisional and later revised; ATLAS and GLASS are report-cycle products; CDTR moved from weekly to daily in October 2026; WER is weekly with a lag after the epidemiological week; HealthMap is real-time but inherits the timing of its source reports; NCBI Pathogen Detection updates as sequences are deposited. Any map that treats these as one timestamp will invent an epidemiological signal.

## Definitional traps

- **Event vs case vs detection vs isolate.** A DON item is an event; a NNDSS row is a provisional case count; FluNet is a positive laboratory detection; GLASS is a reported isolate; an NCBI cluster is a proposed genetic link. These are not the same unit.
- **Confirmed vs suspected vs potential.** ProMED carries all three; DON is limited to confirmed or potential events under its criteria; WAHIS validates before publication; HealthMap alerts are not adjudicated.
- **Provisional vs final.** NNDSS explicitly warns that 2024–2025 counts are provisional and that later weeks may reflect revisions. The codes `U` (unavailable), `N` (not reportable) and `-` (no reported cases) are different and must not be pooled as zero.
- **Geography and scope.** NNDSS is US + territories + a non-US-resident residual; ATLAS is EU/EEA plus TESSy reporters; CDTR is EU-focused with global context; WAHIS is animal health; NCBI Pathogen Detection is bacterial and fungal only; the rest are global but event-selected.
- **Counts vs rates.** 52-week maximum and year-to-date counts are not incidence rates and cannot be compared across jurisdictions without denominators.
- **Independent vs derived.** HealthMap, ProMED and DON can all surface the same outbreak from overlapping informal or official reports. Agreement between them is not independent confirmation unless the underlying sources differ.

## Gaps and contradictions

The unit's main gap is **no open, machine-readable global incident-level IDSR dataset**: national systems are fragmented, voluntary and differently formatted, and event feeds publish only what reaches a reporter or disclosure channel. HealthMap's personal-use-only terms make the freely accessible aggregator unusable for bulk research, and CDTR's publication-route change breaks a simple weekly series. That is recorded as a `no_open_access` gap with NNDSS as the one national machine-readable counter-example.

Two observed definitional conflicts are recorded: DON's confirmed/potential scope versus ProMED's broader suspected and non-human/plant scope, and WAHIS's animal-event pathway versus DON's human-event pathway for the same zoonosis. Neither should be "resolved" by summing counts.

## Verification log

All twelve landing pages were opened on 2026-12-05. Confirmed on the pages: DON's non-exhaustive selection statement and 3 December 2026 item; ProMED's live archive and 4 December 2026 posts; WAHIS's 2005 start and validated-notification model; FluNet's 1997 launch, weekly country-level CSV and data dictionary; Nextstrain's live pathogen analyses; ECDC ATLAS's TESSy provenance and 11 November 2026 data date; GLASS's 22 October 2015 launch and module structure; NNDSS's provisional US/territory/non-US-resident schema and flag codes; the CDTR archive page, including the statement that updates moved to daily Public health events posts before October 2026 and its latest listed weekly item of 10 July 2026; WER's 1926 origin, weekly publication since 1948, and current issue Vol. 101 No. 48 with HTML and PDF editions; HealthMap's about page (2006 founding, 24/7/365 NLP processing, fifteen languages, four source classes), live alert index (1,908 results, 1,581 from the past week) and full terms of use; and NCBI Pathogen Detection's description of bacterial/fungal genome integration, real-time transmission-chain clustering and AMRFinderPlus screening under NDARO. The NNDSS canonical dataset page is JS-rendered; the schema was read from its `about_data` page. ECDC ATLAS/GLASS data-access terms, Nextstrain per-dataset terms, WER bulk availability and NCBI bulk-download availability were not fully tested, which is why those rows are `confidence: medium`.

## What I would check next

Pair one CDTR and one WER item for the same outbreak and compare event status, case definitions and publication lag; test whether the NCBI Pathogen Detection and FluNet bulk/download endpoints are stable and licensed for reuse; and confirm ECDC ATLAS/GLASS dataset-specific reuse terms and update cycles. If HealthMap is needed for anything beyond reading alerts, obtain written permission for systematic retrieval rather than scraping the index.
