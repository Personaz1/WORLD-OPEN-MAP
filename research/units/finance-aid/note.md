# finance-aid — sources and notes

**Unit:** finance-aid · **Family:** Economic · **Domain:** finance_aid · **Era:** 3
**Scope:** FDI, aid, debt, remittances, financial development — global and country, annual.
**Files:** `sources.json` (8 sources: 8 verified by direct load) · **Status:** complete for the contract's 6-source minimum.

## What is covered

| # | Source | Indicator | Producer | Grade | Verified |
|---|--------|-----------|----------|-------|----------|
| 001 | World Development Indicators (DataBank) | FDI net inflows, plus ODA received, remittances and debt indicators | World Bank | A | Yes |
| 002 | International Debt Statistics (DataBank) | External debt stocks/flows by debtor, creditor, sector, counterpart | World Bank + IMF | A | Yes |
| 003 | UNCTADstat / UNCTAD Data Hub | FDI inward and outward by host and source economy | UNCTAD | B | Yes |
| 004 | AidData data catalogue | Project-level official development finance, geocoded | AidData (William & Mary) | B | Yes |
| 005 | Global Findex Database 2025 | Account ownership and digital payments | World Bank | B | Yes |
| 006 | World Bank Open Data API | Machine-readable indicator metadata and series | World Bank | A | Yes |
| 007 | BIS Debt Securities Statistics (BIS Data Portal) | Public and private sector debt securities outstanding by issuer sector | BIS | A | Yes — replaced IMF GDD |
| 008 | OECD Data Explorer — CRS: Creditor Reporting System (flows) | Activity-level aid flows (commitments/disbursements) by donor, recipient, sector | OECD DAC | A | Yes — via Data Explorer |

## Gaps mapped

1. **Definitional drift** — FDI is BoP-based in WDI/IMF but survey/firm-based elsewhere; aid is commitments, disbursements/ODA received and project-level finance in different sources.
2. **Geographic hole** — debt and FDI reporting is weakest in low-income, fragile and conflict-affected states, where components are modelled or missing (IDS external debt, BIS national securities reporting).
3. **No open complete aid accounting** — AidData is strong on disclosed official/Chinese finance, not on NGO, South-South or private flows.
4. **Systematic remittance bias** — sender-side BOP recording misses informal/agent channels; source and destination records can disagree.

## Contradictions recorded

- WDI FDI (BoP) vs UNCTAD/national direct-investment survey data.
- Aid commitments vs disbursements vs net ODA received vs project values — different concepts, not additive.
- IDS external debt (loans, trade credit, official and private) vs BIS debt securities (securities only, government/financial/non-financial issuers, domestic and international markets) — overlap on public and corporate bond issuance, but different scope, so totals diverge by construction.

## Verification status and limits

Eight sources were actually loaded: the two DataBank databases, the UNCTAD Data Hub, the AidData catalogue, the Global Findex page, the World Bank API catalogue (live JSON), the BIS Data Portal topic and data pages (146,117 series in the browser, issuer sectors S11/S12/S13, quarterly to 2026-Q1), and the OECD Data Explorer CRS (flows) dataset page.

**Row 007 was replaced during this pass.** It held the IMF Global Debt Database, which is the right producer for a public/private sector debt indicator but could not be loaded: `https://www.imf.org/en/Data/Debt` returned HTTP 403 Access Denied (Akamai `edgesuite`, reference #18.27231102.1796442825) and the same is true of the site root and `data.imf.org`, while the browser was served a "🐴 Just a moment..." / "Blob not found" interstitial. That is edge blocking, not a paywall, and it is a limit of this session's egress — not evidence about the database. The row therefore now carries BIS Debt Securities Statistics, a loadable official source for the same broad indicator (public and private sector debt), with full metadata and `verified: true` / `confidence: high`. The BIS series are narrower than total debt: they cover debt securities only, so the caveat and gap fields say so explicitly rather than implying a like-for-like substitute. The IMF GDD should be re-tested through a non-bot route when one is available.

**Row 008 was replaced during this pass.** The original row pointed at the `oecd.org` topic page for official development assistance, which returned a Cloudflare "Just a moment..." challenge (HTTP 403 to `curl`, the same interstitial in the browser) and could not be loaded. The row now carries the OECD Data Explorer dataset **CRS: Creditor Reporting System (flows)** (`DSD_CRS@DF_CRS`, agency `OECD.DCD.FSD`, version 1.7), loaded directly: topic *Development > Official Development Assistance (ODA) > Flows on individual projects (CRS)*, last updated 8 October 2026 (files `v20261006`), with related files from 1973-94 through 2025 (per-year dotStat format plus combined and reduced Parquet) and an SDMX RESTful Developer API. It is `verified: true` / `confidence: high` / grade A. The dataset is activity-level project data, so its default view (filtered to disbursements in constant prices) is narrower than the full dataset; the page states no explicit data licence, and the Terms & conditions link behind it is itself Cloudflare-blocked.

No data values were audited. Per-database licences were checked for the BIS row from its own terms page (permitted-use terms: attribution required, no misleading use, no extra charge in commercial products, no warranty, terms alterable) and left `unknown` elsewhere; the IDS time range, API rate limits and SDMX/IDS endpoints were not tested. One caveat worth repeating: WDI is an aggregation of many producers, so the portal is not a single measurement system.

## What I would check next

Load the CRS grant-equivalent and aggregate ODA datasets on the same Data Explorer to check the commitment/disbursement split and the aggregate reconciliation; read OECD's terms of use through a non-bot route to fill the licence field; test the SDMX query builder and bulk downloads on one donor–recipient pair; confirm the IDS coverage start and latest vintage; then test the World Bank API rate limits.