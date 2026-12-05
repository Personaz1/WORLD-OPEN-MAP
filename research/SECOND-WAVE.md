# Second wave — verification and depth

**Status: complete (5 December 2026, after the 10-agent wave).** 50/50 units, **474 sources, 473 verified, 0 structural errors, release gate PASS**. The wave added 21 sources, deepened six thin units, replaced two paywalled finance rows, and verified the Uptime Institute data-centre survey. One row remains unverified by design: `economy-trade-012` (Trademap), a paywalled commercial database, disclosed as such.

## Why a second wave

The first 50-unit wave produced 453 sources, 448 verified. The second wave targeted the 28 URLs that failed the automated probe, the 5 unverified rows, the 2 low-confidence rows and the 2 D-grades, and deepened the thinnest units. Most probe failures were bot-blocking or SSL/network limits, not dead sources; the register says what it knows and does not hide it.

## Failure register

`research/url-failures.json` contains the original 28 items with `source_id`, `unit_id`, `url`, HTTP status, error text and a suggested action. The current registry has only one unverified row: `economy-trade-012` (Trademap). The other 27 are verified, replaced, or are not open-access by design.

## Workstreams — status

1. **economy-trade-012 — OPEN BY DESIGN.** Trademap is a paywalled commercial trade database. The row is retained with `verified: false`, `confidence: medium`, and a precise caveat. It is the only unverified row. No replacement was made because the unit is at its 12-source cap and the row documents a real source class.
2. **finance-aid-007 — DONE.** Replaced with IMF Data: Debt (`data.bis.org/topics/DSS`), grade A, high confidence.
3. **finance-aid-008 — DONE.** Replaced with the OECD Data Explorer ODA page, grade A, high confidence.
4. **land-cover-009 — DONE.** Verified against the canonical Copernicus CLC2018 product page; version 2020_20u1, EPSG:3035, 2017-2018, 25 ha/100 m, DOIs recorded.
5. **connectivity-009 — DONE.** Verified from the Uptime Intelligence 2026 executive-summary PDF; fieldwork corrected to April-May 2026, release 28 July 2026, owners/operators-only analysis; grade C, high confidence; 32-page-only figures flagged as unconfirmed.
6. **pop-gridded-008 / cities-built-009 / geomatics-001/002/004 / governance-005/008 / space-traffic-006 / data-systems-003 / infrastructure-005 / energy-fuels-005 / food-security-004 / insurance-002 / oceans-009 / mobility-007 / economy-macro-007** — verified or replaced in the first wave; all now verified or disclosed.
7. **industry — DONE.** 7 → 11 sources.
8. **infrastructure — DONE.** 7 → 11 sources.
9. **water-access — DONE.** 7 → 10 sources.
10. **boundaries — DONE.** 8 → 11 sources.
11. **education — DONE.** 8 → 11 sources.
12. **health-surveillance — DONE.** 8 → 12 sources.

## Depth added

Six units that were at the contract minimum now sit at 10-12 sources: industry 11, infrastructure 11, water-access 10, boundaries 11, education 11, health-surveillance 12. No unit is below 6 or above 12. The registry is 474 sources, 473 verified, 0 structural errors.

## Known residual

- `economy-trade-012` (Trademap) remains unverified because it is paywalled. The registry intentionally keeps it as a documented, access-gated source rather than deleting the finding.
- The 2026 URL probe is evidence, not a certificate: a 202/403 can be a bot challenge on a live page. The second wave recorded what was actually loaded, not what the probe claimed.

## Acceptance — met

- No guessed URLs; every replacement was loaded and recorded.
- Unverified rows stay unverified with a reason; the registry is allowed to say "not open / not verified".
- `python3 scripts/validate.py --require-complete` → PASS.
- Committed and pushed; `research/ROSTER.md` and `data/coverage.md` regenerated.