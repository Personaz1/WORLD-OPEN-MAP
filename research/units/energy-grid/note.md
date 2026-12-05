# energy-grid — source inventory

Unit: `energy-grid` (family Material, domain energy_grid, era 5, min_sources 6). Produced 2026-12-05. Every URL below was opened and read on 2026-12-05; `verified: true` on every row means the page loaded and contained the described content. Nine sources, of which four are current official/IGO series, one is a regulatory industry consortium, two are frozen or stale reference datasets and two are think-tank/ETL products.

## Coverage

| ID | Source | Type | Grade | Latest | Access |
|---|---|---|---|---|---|
| energy-grid-001 | Global Integrated Power Tracker (GEM) | portal + API + bulk | C | September 2026 release | portal, tracker map/dashboard, API, workbook request form |
| energy-grid-002 | Global Power Plant Database v1.3.0 (WRI) | portal + bulk | C | 2021 (frozen) | portal, CSV, GitHub |
| energy-grid-003 | Electric Power Annual (EIA, US) | portal + bulk + API | A | 2025, released 21 Oct 2026 | portal, XLS/CSV tables, API; EIA-860/923 files |
| energy-grid-004 | International Energy Statistics — Electricity (EIA) | portal + bulk + API | B | 2025, updated 19 Nov 2026 | portal, CSV, API |
| energy-grid-005 | ENTSO-E Transparency Platform | portal + bulk + API | B | current; 15/60-minute data + pre-5.1.15 archive | portal, bulk, API key |
| energy-grid-006 | Ember Electricity Data | portal + API + bulk | C | 20 March 2026 update | portal, explorer, API (sign-up), downloads |
| energy-grid-007 | IRENA Renewable Energy Statistics / Query Tool | portal + bulk + query | A | 2025 capacity, 2024 generation | portal, IRENASTAT, CSV, dashboards |
| energy-grid-008 | IAEA PRIS / OPEX | portal + reports | A | OPEX 2026 (2025 experience); PRIS current | portal, query/analytics, reports |
| energy-grid-009 | Open Power System Data (OPSD) | portal + bulk | C | 2020-10-06 package; data to mid-2020 | portal, ZIP/CSV/XLS, scripts |

## What is solid

- **The inventories and statistics each state their own scope.** GEM gives unit-level capacity, status, technology and ownership with a published methodology and technology-specific inclusion thresholds; EIA publishes national and state capacity and net generation from explicit surveys; ENTSO-E publishes time series by bidding zone and control area; IRENA and IAEA publish their definitions in the release notes. These are enough to tell an operating plant from a planned one and a capacity figure from a generation figure.
- **Primary producers dominate.** EIA, ENTSO-E, IRENA, IAEA and GEM are the producers or the data-submission bodies, not front-end aggregators. Ember is a research compilation but its datasets and API are the primary delivery for its own harmonised series. WRI is the original publisher of the GPPD; GEM is the active tracker.
- **The API paths are real.** GEM's `api.globalenergymonitor.org` documents entity, asset, ownership and catalog endpoints and returns asset records with status, capacity, coordinates and ownership; ENTSO-E's platform is documented as a data collection and publication service with bulk and API access; Ember documents an API with sign-up. OPSD documents its ETL and field structure rather than pretending to be a live API.
- **The frozen rows are labelled honestly.** WRI v1.3.0 (2021) and OPSD (2020-10-06) are not current. They are included because they are stable, openly licensed reference points for cross-checking attributes and methods, and because their stale status is itself a finding about the open-data landscape.

## What is thin or weak

- **No global open grid topology.** Plant and generation data are comparatively plentiful; transmission lines, substations, control-area boundaries and ownership are not available in one open, harmonized global dataset. ENTSO-E is excellent for the pan-European network and neighbouring bidding zones, but it is not global and its open subset excludes several countries and items.
- **Status and capacity are defined differently everywhere.** GEM tracks units/phases with announced, construction, mothballed, retired and abandoned states and technology-specific thresholds; WRI v1.3.0 is a 2021 plant-level inventory with a "primary fuel" classification and 2013-2017 generation; EIA uses in-service/planned generator inventories; IRENA counts net capacity connected at year-end. A capacity sum across these is not a quantity.
- **Plant inventories undercount the small and informal.** GEM's thresholds exclude units below 30 MW (coal), 50 MW (oil and gas), 75 MW (hydro) and 1 MW (geothermal) globally, and its methodology says records do not establish comprehensive coverage below a tracker's threshold. Captive, off-grid, industrial and less-registered generation is therefore thinner than the installed-capacity story suggests, and coverage improves with registration and income.
- **Plant-level generation is the rarest attribute.** WRI provides 2013-2017 generation; GEM is capacity/status only; EIA national and state aggregates are not plant-level in the same release. There is no open, consistent plant-level generation and capacity-factor series, so utilization has to be estimated from mismatched coverage.
- **Two rows are historical, not current.** WRI v1.3.0 predates the recent solar/wind buildout and the GEM consolidation; OPSD's latest package ends in mid-2020. Both are useful as baselines and method references, not as descriptions of today's grid.
- **Some licences are only partly documented.** ENTSO-E's CC BY 4.0 applies only to the listed open-data subset (Georgia, Moldova, Turkey, some Ukrainian items and BritNed data are excluded). OPSD says data may be subject to copyright and to consult the primary data owner, so I did not assert a single licence. IAEA and IRENA dataset terms were not confirmed in this pass, so their `license` fields say `unknown` rather than guessing. GEM is CC BY 4.0 except for records carrying a TZ ID, which carry a CC BY-NC 4.0 exception.
- **IEA is absent because I could not verify access.** IEA's detailed electricity data services are the obvious candidate for an authoritative global series, but I did not open or confirm their current subscription/paywall terms, so I did not add a row. That is a gap in this inventory, not a claim that they are closed.

## Verification notes

- Loaded and read: GEM GIPT tracker page and the GEM Ownership API landing page; WRI GPPD dataset page; EIA Electric Power Annual and EIA International data pages; ENTSO-E Transparency Platform home page; Ember data and API pages; IRENA Data page; IAEA PRIS page; OPSD Data Platform; and the GEM GIPT methodology/wiki page for thresholds, release history and the licence exception.
- The GEM tracker page states the September 2026 release, 200+ country/areas, 180,000+ facilities and 22,000+ GW. The wiki methodology confirms the August/July 2026 constituent releases and the different coal/oil-gas/hydro/geothermal thresholds.
- The WRI page describes a v1.3.0 database of roughly 30,000 plants in 164 countries, generation for 2013-2017, more than 600 sources and an update frequency of "not planned"; the page metadata's 2025 update date is not a new data release.
- EIA's own pages state that the International Energy Statistics series is not generally official US government statistics and is estimated from government and third-party commercial sources; the Electric Power Annual page gives 2025 data and the 21 October 2026 release date.
- ENTSO-E's terms confirm CC BY 4.0 for a listed open-data subset and name the exclusions. The platform itself is in transition to a new site, which is a navigation caveat, not a data-loss finding.
- Ember's data page describes yearly data from over 200 geographies, monthly data for 88 areas and monthly wind/solar capacity for 25 countries; the API page gives the 20 March 2026 update and the sign-up requirement.
- IRENA's Data page gives the March/July release cadence and the questionnaire-plus-desk-research method; the 2026 editions cover 2016-2025 capacity and 2016-2024 generation. IAEA's PRIS page gives the 1969 start, reactor counts by status and the 2026 OPEX/RDS-2/CNPP publications.
- OPSD's platform page lists five packages, the 2020-10-06 time-series version and the 32-country coverage; it also states that data may be subject to copyright and that the primary data owner should be consulted.

## Gaps and contradictions

Five gap rows: no open global grid topology; definitional drift in status/capacity/unit boundaries; systematic undercount of small and off-grid units; the frozen OPSD package; and the absence of an open, consistent plant-level generation/capacity-factor series. The one contradiction string is the WRI-versus-GEM record-count difference, which is a scope and definitional difference (GEM includes planned, construction, mothballed and retired units and uses different thresholds), not evidence that either source is factually wrong. Cross-source totals should not be reconciled without fixing status, capacity basis and unit boundaries first.

## What I would check next

Test the GEM API pagination and rate limits and whether the full GIPT workbook is available without registration; pull one EIA-860/923 plant file and reconcile its capacity and generation against GEM for the same plants. Also confirm the current ENTSO-E open-data list, Ember's monthly coverage, and the current IEA data-services access terms before deciding whether a global plant-level generation series is worth building or only a country-level one.