# Foundation audit — 2026-12-06

Status: initial read-only repository review; no runtime or network tests executed.
Base: 94fbce7bc834488ee9c4a3874a3da32629c75ccc.

## Retain
The existing static globe, MIT code license, Natural Earth geometry, WDI/OWID extraction, raw research units, generated registry and quality/gap methodology are valuable. Preserve all in Git; treat the existing UI as a reference prototype, not a required final design.

## Observed registry snapshot
The aggregated data/sources.json was parsed directly: 474 rows, 474 unique source IDs, 454 unique URL strings. Declared costs: free 465, freemium 7, paid 1, unknown 1. URL types: portal 351, API 34, bulk 51, report 36, map 2. Researcher verification flags: true 473, false 1. Authentication flags: false 416, true 58. These are stored claims, not independent verification.

The old gate checks research coverage and shape; it does not prove executable access or redistribution rights. A URL may point to a portal rather than a data endpoint. HTTP 401/403/405 count as success in the existing probe. Cached results have no expiry. The gate does not enforce free usage, structured quotas or redistribution permission. Duplicate URL strings are not necessarily duplicate datasets.

## Other findings
- scripts/fetch_wb.py keeps only latest non-null observations, uses a fixed 2015:2024 range and writes even when a WDI fetch fails. The cache's complete flag is checked but not written.
- EG.FEC.RNEW.ZS is renewable energy consumption as a share of total final energy consumption, not renewable electricity share. Correct labels before expanding that layer.
- app.js is a ~43 KB single-file Three.js prototype. Do not rewrite blindly; compare candidate renderers on common fixtures.
- DATA-LICENSES.md explicitly leaves exact series/asset terms to be checked. Do not publish the private repository or redistribute extracts automatically.

## Admission model
Separate discovery (catalogued), link reachability, data access, schema validation, cost/limits, license review and public redistribution. None implies another. A source may be retained for research while disabled for ingestion or publication. All newly imported legacy records default to candidate status. Paid or unresolved cost sources are not eligible for production. Freemium is eligible only when documented free limits cover the intended workload and no charge is possible. A source with unknown redistribution rights remains non-publishable.

## Next acceptance gates
- Run a reproducible offline registry audit; distinguish claimed verification from evidence.
- Define versioned source/endpoint/dataset and observation contracts, including explicit null/unknown states and timestamps.
- Import Dot results without losing original provenance; deduplicate dataset identities, not just URLs.
- Compare renderers with representative country boundaries, gridded observations and aggregate flows; record performance, accessibility and offline/self-hosting constraints.
- Preserve a runnable prototype until the replacement passes smoke tests. No destructive migration or paid dependencies approved.
