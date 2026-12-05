# finance-aid — sources and notes

**Unit:** finance-aid · **Family:** Economic · **Domain:** finance_aid · **Era:** 3
**Scope:** FDI, aid, debt, remittances, financial development — global and country, annual.
**Files:** `sources.json` (8 sources: 6 verified by direct load, 2 flagged unverified) · **Status:** complete for the contract's 6-source minimum.

## What is covered

| # | Source | Indicator | Producer | Grade | Verified |
|---|--------|-----------|----------|-------|----------|
| 001 | World Development Indicators (DataBank) | FDI net inflows, plus ODA received, remittances and debt indicators | World Bank | A | Yes |
| 002 | International Debt Statistics (DataBank) | External debt stocks/flows by debtor, creditor, sector, counterpart | World Bank + IMF | A | Yes |
| 003 | UNCTADstat / UNCTAD Data Hub | FDI inward and outward by host and source economy | UNCTAD | B | Yes |
| 004 | AidData data catalogue | Project-level official development finance, geocoded | AidData (William & Mary) | B | Yes |
| 005 | Global Findex Database 2025 | Account ownership and digital payments | World Bank | B | Yes |
| 006 | World Bank Open Data API | Machine-readable indicator metadata and series | World Bank | A | Yes |
| 007 | IMF Global Debt Database | Public/private sector debt, credit-register based | IMF | B | No — bot wall |
| 008 | OECD DAC Creditor Reporting System | Aid commitments/disbursements by donor, recipient, sector | OECD DAC | A | No — Cloudflare |

## Gaps mapped

1. **Definitional drift** — FDI is BoP-based in WDI/IMF but survey/firm-based elsewhere; aid is commitments, disbursements/ODA received and project-level finance in different sources.
2. **Geographic hole** — debt and FDI reporting is weakest in low-income, fragile and conflict-affected states, where components are modelled or missing.
3. **No open complete aid accounting** — AidData is strong on disclosed official/Chinese finance, not on NGO, South-South or private flows.
4. **Systematic remittance bias** — sender-side BOP recording misses informal/agent channels; source and destination records can disagree.

## Contradictions recorded

- WDI FDI (BoP) vs UNCTAD/national direct-investment survey data.
- Aid commitments vs disbursements vs net ODA received vs project values — different concepts, not additive.
- IDS external debt vs IMF Global Debt Database public/private debt — different coverage and definitions.

## Verification status and limits

Six sources were actually loaded: the two DataBank databases, the UNCTAD Data Hub, the AidData catalogue, the Global Findex page, and the World Bank API catalogue (live JSON). The IMF and OECD entries are well-known producers but their pages could not be fetched (JavaScript blob / Cloudflare challenge); they carry `verified: false`, `confidence: low` and the reason in the caveat, per the contract.

No data values were audited. Per-database licences, the IDS time range, API rate limits and the SDMX/IDS endpoints were not tested; those fields are marked unknown rather than inferred. One caveat worth repeating: WDI is an aggregation of many producers, so the portal is not a single measurement system.

## What I would check next

Load the IMF GDD and OECD DAC CRS catalogue pages through a non-bot route or documented request; confirm the IDS coverage start, latest vintage and per-database licence; then test the World Bank API rate limits and the IDS/SDMX endpoint.