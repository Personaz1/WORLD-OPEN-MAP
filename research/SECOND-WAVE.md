# Second wave — verification and depth

**Status:** blocked by the harness's per-turn subagent cap (50) after the first 50 units completed. The first wave is complete: 50/50 units, 453 sources, 448 verified, 0 structural errors, release gate PASS. This wave is enrichment, not a release blocker.

The registry is already usable. This wave is for the 28 URLs that did not pass the automated probe, the 5 unverified rows, the 2 low-confidence rows and the 2 D-grade rows. Most probe failures are bot-blocking or SSL/network limits, not dead sources; the register says what it knows and does not hide it.

## Failure register

`research/url-failures.json` contains all 28 items with `source_id`, `unit_id`, `url`, HTTP status, error text and a suggested action:

- 20 retry with a real browser — likely bot-blocking, TLS handshake limits or network reachability from the fetcher.
- 5 verify with a browser — bot challenge or access gate (202/401/403/405), including Humanitarian Data Exchange, ITU DataHub and Figshare.
- 3 retry — transient 502/503/504.

One 404 was fixed directly: `coasts-002` now points at the canonical NOAA CO-OPS API root (`https://api.tidesandcurrents.noaa.gov/api/prod/`, HTTP 200).

## Workstreams

One agent per workstream, ~20 minutes, editing only the assigned rows. Do not invent metadata. `verified: true` only if the page was actually loaded and the record matches; otherwise leave it false with a precise reason in `caveat`. If a source is wrong, replace it with a better verifiable source for the same indicator and keep the same unit; do not delete the finding silently.

1. **economy-trade-012** — Trademap; verify or replace for trade statistics.
2. **finance-aid-007 + 008** — IMF Debt and OECD ODA; verify or replace both.
3. **land-cover-009** — CORINE Land Cover 2018; verify via browser (the probe got 503).
4. **connectivity-009** — Uptime Institute data-center survey; verify the public page or replace.
5. **pop-gridded-008** — AfriPop (D); replace with a stronger gridded-population product or justify the D.
6. **cities-built-009** — Geofabrik (D); a download mirror, not a producer — replace or reclassify.
7. **coasts-002** — **done**: canonical NOAA CO-OPS API root patched and re-aggregated.
8. **geomatics-001/002/004** — Earthdata LP DAAC and Copernicus DEM; verify via browser.
9. **pop-core-002 / pop-urban-007 / pop-gridded-004** — UN WPP Data Portal and SEDAC GRUMP/GPW; verify.
10. **governance-005/008, space-traffic-006, data-systems-003, infrastructure-005** — UN eCAP, Open Budget Survey, NOAA SWPC, PARIS21, NGA WPI; verify/fix.
11. **energy-fuels-005, food-security-004** — IRENA statistics PDF and IPC Info; verify/fix.
12. **insurance-002, oceans-009, mobility-007, economy-macro-007** — Munich Re, MarineRegions, Census LEHD, FRED; verify/fix.

## Acceptance for the second wave

- No guessed URLs; every replacement is opened and recorded.
- Unverified rows stay unverified with a reason; the register is allowed to say "not checked in this session".
- Re-run `python3 scripts/validate.py --check-urls` and `python3 scripts/aggregate.py`; commit the updated `data/sources.json`, `data/map.json`, `data/coverage.md` and `research/ROSTER.md`.
- Update `research/url-failures.json` and this file with what was resolved, what remains, and why.