# Unit `cyber` — cyber attacks, censorship, surveillance, digital rights

**Family:** Society · **Domain:** cyber · **Era:** 5 · **Min sources:** 6 · **Delivered:** 12 (complete)

This unit maps what open data exists for cyber attacks, censorship, surveillance and digital rights: who
produces it, at what spatial and temporal resolution, how often it updates, under what terms, and where it
breaks. It is a source inventory, not a dataset of incidents; no measurement levels are quoted beyond the
coverage and cadence statements printed on the pages I opened.

## Coverage

| # | Source | Producer | What it gives | Resolution / cadence | Grade |
|---|--------|----------|---------------|----------------------|-------|
| 001 | OONI | Open Observatory of Network Interference (nonprofit) | Volunteer measurements of website/app/domain blocking, throttling and interference, with test target and network | Country/network, continuous since 2012, irregular publication | B |
| 002 | Censored Planet | University of Michigan research team | Remote, multi-vantage-point sensing of DNS/TCP/HTTPS-level censorship and filtering | Country/global, campaign-based since 2018, irregular | B |
| 003 | NetBlocks | NetBlocks (independent nonprofit) | Real-time detection of internet disruptions, platform restrictions and cyber-attacks on critical infrastructure, with incident reports | Country/ISP, real-time | C |
| 004 | Access Now #KeepItOn / STOP | Access Now with the #KeepItOn coalition | Case-level record of shutdowns: full shutdowns, throttling, platform blocking, with perpetrator and justification | Country, event-based from 2016; 2025 report published 31 Mar 2026 | C |
| 005 | Google Transparency Report | Google LLC | Government requests for user data and content removal, Safe Browsing threat statistics, security reports | Country/global, semi-annual for request reports | C |
| 006 | Freedom on the Net | Freedom House (NGO) | Country internet-freedom index: access obstacles, content limits, user-rights violations, score and narrative | Country, annual; 38 countries | C |
| 007 | CISA KEV Catalog | US CISA | Catalog of CVEs with evidence of exploitation in the wild, with due dates and ransomware flags | Global software, continuous; entry dated 2026-12-04 | A |
| 008 | NIST NVD | US NIST | CVE records enriched with CVSS v3.1, CWE, CPE applicability and references | Global software, continuous; ~1 hour to ingest a CVE | A |
| 009 | OSV.dev | OSV (OSSF/Google-led) | Open-source vulnerability advisories in a shared schema, aggregated from many upstream databases | Global software ecosystem, event-driven; schema 1.9.2 (Oct 2026) | B |
| 010 | Have I Been Pwned | Troy Hunt (independent) | Searchable catalogue of breaches and paste records by email address, with a lookup API | Global account records, irregular ingestion | C |
| 011 | IODA | Georgia Tech / CAIDA (NSF, DHS S&T, OTF funded) | Near-real-time detection of macroscopic internet outages affecting an AS or large part of a country | Country/AS, real-time | B |
| 012 | ENISA Threat Landscape | ENISA (EU Agency for Cybersecurity) | Annual synthesis of the EU threat landscape: threat types, targeted sectors, ransomware, hacktivist DDoS, AI-enabled attacks | EU, annual; 2026 edition covers 2025 | B |

The set deliberately separates **measurement** (001, 002, 003, 011), **documentation** (004, 005), **expert
assessment** (006, 012) and **catalogues** (007, 008, 009, 010). Those are not interchangeable: only the first
group observes network behaviour, and even they observe different things (a failed test, a connectivity change,
a detected outage).

## Gaps

- **No global attack census.** Vulnerability catalogs cover flaws, not attacks; breach catalogues cover disclosed
  compromises; outage detectors cover connectivity; threat-landscape reports synthesize. Each source maps a
  different slice, and there is no cross-source incident registry with a common definition.
- **Definitional drift.** Access Now's shutdown definition includes throttling and service-based blocking;
  OONI records per-test interference; NetBlocks detects connectivity change; Google reports requests and
  removals. The same national event can be a shutdown, a measured block, a connectivity disruption or nothing
  in a given dataset.
- **No open surveillance census.** State or commercial spyware deployment and targeting is not catalogued
  openly; it is documented by investigations, disclosures and rights assessments. Freedom House covers
  violations of user rights and Google covers requests received, but neither measures deployment or targeting.
- **Sampling and disclosure bias.** OONI is volunteer-sampled, HIBP ingests what it obtains, incident sources
  reflect who reports, and outage detection has a scale threshold. Coverage and detection are not proportional
  to activity; absence is not evidence of absence.

## Contradictions / definitional cautions

- A shutdown can be counted as a shutdown (Access Now), a measured block (OONI), a connectivity change
  (NetBlocks) or a legal request (Google) depending on the dataset; the counts answer different questions.
- CISA KEV is a curated subset of vulnerabilities with evidence of exploitation, while NVD and OSV cover
  broader vulnerability records. A CVE missing from KEV is a selection difference, not a contradiction; it
  must not be read as evidence that the flaw was never exploited.

## What is shaky

- **Licences are mostly "unknown".** I did not read reuse terms for ENISA, CISA KEV, OSV, HIBP or OONI, so I
  did not guess CC-BY or similar. Only the OSV schema documentation states an open format; that is not the same
  as a licence for the database contents.
- **No API or bulk path was exercised.** Every source advertises machine access (OONI S3 bucket and API, NVD
  2.0, OSV API, IODA dashboard, HIBP API tier), but I ran no query and tested no key, pagination or rate limit.
  Access fields describe what the pages state, not a working integration.
- **Freshness is uneven and sometimes undated.** The Freedom House landing page does not state its edition year;
  the CISA KEV page shows a 2026-12-04 entry; ENISA's 2026 edition covers calendar 2025. I did not verify any
  feed's last-update timestamp beyond the dates visible on the pages loaded.
- **Two sources are single-vendor.** Google Transparency Report and HIBP are one company's disclosure or
  ingestion. They are useful precisely because they are large, but they are not independent of the operator's
  reporting and ingestion choices.
- **NetBlocks and IODA are detection systems, not censuses.** Both have thresholds and require corroboration;
  brief, local or application-specific events fall outside them, and neither attributes cause.

## What I would check next

Run one OONI API query and one NVD API call to confirm authentication, rate limits and field shapes; read the
ENISA, CISA KEV and OSV reuse/licence pages; and check whether the Access Now STOP tracker is now published as
a current machine-readable file rather than only as annual reports. Also worth testing: whether the OSV
ecosystem exports are complete enough for a country-level analysis of a specific package ecosystem, since the
global aggregate is not the question a country analyst will ask.
