# impacts — source inventory

Unit: `impacts` (family Planet, domain climate_impacts, era 5, min_sources 6). Produced 2026-12-05. All ten URLs were opened and read on 2026-12-05; `verified: true` on every row means the page loaded and contained the described content. No row is a guessed URL, and no measurement is used as evidence of a source's quality beyond what the page states.

## Coverage

Ten sources, all primary producers or their own data portals: two event/alert systems (EM-DAT, GDACS), two UNDRR reporting/data platforms (Sendai Framework Monitor, data resources index), three country risk or vulnerability indices (ND-GAIN, INFORM, WorldRiskIndex), one climate/impact synthesis portal (World Bank CCKP), one humanitarian data repository (HDX) and one operational rapid-mapping service (Copernicus EMS).

| ID | Source | Type | Grade | Latest | Access |
|---|---|---|---|---|---|
| impacts-001 | EM-DAT (CRED/UCLouvain) | portal + bulk | A | 1900–present, continuous | portal, bulk, HDX API for subsets |
| impacts-002 | GDACS | portal | B | rolling 4-day window | portal, live map; API/feed unconfirmed |
| impacts-003 | UNDRR Sendai Framework Monitor | portal | A | 2016–2025; 2025 report | portal, dashboards, country data |
| impacts-004 | UNDRR data resources and systems | portal | B | undated index | portal; Datum API linked |
| impacts-005 | ND-GAIN Country Index | portal + bulk | B | annual; 2024 technical report | country explorer, CSV zip |
| impacts-006 | INFORM Risk (Mid 2026) | portal | B | Mid 2026 | XLSX index data, methodology |
| impacts-007 | WorldRiskIndex / WorldRiskReport 2026 | portal + bulk | B | 2026 edition | XLSX/CSV, report PDF |
| impacts-008 | World Bank CCKP | portal | B | no single release date | portal, country/subnational/watershed |
| impacts-009 | OCHA HDX | portal | B | rolling catalogue | portal, dataset downloads, HAPI |
| impacts-010 | Copernicus EMS | portal | B | rolling event activations | portal, activation service; historic maps public |

## What is solid

- **The event base is explicitly bounded.** EM-DAT states its inclusion thresholds (10 fatalities, 100 affected, a state of emergency, or a call for international assistance) and that it is a compilation from UN agencies, NGOs, reinsurers, research institutes and press. That is the single most important caveat for anyone using it as a global disaster total.
- **The three country indices are genuinely different constructs.** ND-GAIN pairs vulnerability with adaptation *readiness*; INFORM measures structural crisis risk including response and coping capacity; the WorldRiskIndex is a geometric mean of exposure and vulnerability. They are not three measurements of one quantity, and the note records that rather than harmonising them.
- **The official reporting channel is visible.** The Sendai Framework Monitor is voluntary national reporting against seven targets and 38 indicators for 2016–2025; its coverage is incomplete by design, and the page says so. That is more honest than a modelled global loss series.
- **Licensing is explicit where it exists.** WorldRiskIndex data are CC BY 4.0; HDX is CC BY 4.0 for site content but flags dataset-level variation; Copernicus states its free and open data policy. The rest are marked unknown rather than assigned a licence.
- **There is a real machine-readable path** for EM-DAT subsets (HDX API), ND-GAIN (CSV zip), INFORM (XLSX), WorldRiskIndex (XLSX/CSV) and HDX (Humanitarian API). The unit therefore does not rely on portal-only browsing.

## What is thin or weak

- **No harmonised subnational loss layer.** Every source is national, gridded or event-specific. ND-GAIN has a US city layer and CCKP has watershed layers, but neither is global subnational loss data. The unit cannot support a global subnational vulnerability-to-loss mapping without importing another data family.
- **Licence metadata is often absent.** EM-DAT, GDACS, UNDRR, ND-GAIN, INFORM, CCKP and EMS pages state free/open access in varying words but not a specific licence. I wrote `unknown` or "specific licence not stated" rather than inventing CC-BY. HDX is the clearest case of a site-wide licence that does not travel to every dataset.
- **ND-GAIN's coverage is internally ambiguous.** The Country Index page says 185 countries; the download page says "more than 180 UN countries". The current country count is not pinned down, and the download includes interpolated raw values, so the index is not a set of independent measurements.
- **CCKP is a synthesis portal, not a dataset.** It aggregates CMIP, WMO and other inputs and derives vulnerability/impact layers. Its landing page does not give resolution, cadence or licence for a specific layer, so the row is deliberately low-confidence on those fields.
- **Event systems are not loss systems.** GDACS alerts and CEMS maps are operational products with different latency, authorisation and coverage from statistical databases. A GDACS alert or an EMS map is evidence of a detected or mapped event, not of a verified death toll or damage estimate.
- **Two pages are probe-hostile.** The JRC INFORM portal fails Python's default TLS certificate verification (it loads in a normal browser/extractor), and HDX returns HTTP 202 on the homepage and dataset listing. `scripts/validate.py --check-urls` may report these as failures even though both pages are live and were read; the JSON records `verified: true` on the basis of the actual page load.

## Verification notes

- EM-DAT: the main page and `doc.emdat.be` both describe 27,000+ records from 1900, non-commercial open access, CRED/UCLouvain and the HDX aggregation/API path. The `public.emdat.be` platform is a JavaScript app and returned only navigation text, so the record-level detail comes from the documentation page.
- GDACS: the homepage loaded and showed a rolling four-day alert map, drought and fire alert logic, and EC-JRC/UN attribution. About/API pages were not readable (403), so operational cadence and licence are marked unknown rather than guessed.
- UNDRR: the SFM page loaded with target progress, the 2016–2025 reporting period and the 2025 Secretary-General report. The data-resources page loaded with the SFM, DELTA, DesInventar and Datum API links; the API endpoint itself was not called.
- ND-GAIN: the home page and download page loaded; the download page confirms annual updates, 180+ UN countries, 45 indicators, 20+ years and the CSV zip contents. No licence text was present.
- INFORM: the portal loaded with the Mid 2026 index, INFORM Climate Change, INFORM Warning (beta), INFORM Severity and the 2014 IASC/EC origins. The TLS failure above is a local verification issue, not an HTTP error.
- WorldRiskIndex: the report page loaded with 193 UN member states, the 2022 100-indicator model, the 2026 storms focus, the XLSX/CSV downloads and the CC BY 4.0 statement.
- CCKP: the landing page loaded and states historical/future climate, vulnerabilities, impacts, country/subnational and watershed data. It does not state a single release date or a specific layer's licence.
- HDX: the homepage loaded with 20,000+ datasets, 200+ organisations, CC BY 4.0 site content and the HAPI link. The 202 status is a normal asynchronous response, not an outage.
- Copernicus EMS: the homepage loaded with recent activations (Nepal floods, Ecuador floods, Portugal mass movement, Balearic oil spill) and the authorised-user/historic-map distinction. Product-level licensing is not stated there.

## Gaps and contradictions

Five gap rows: no global subnational loss data; systematic reporting bias in disaster accounting; indices that are not fresh enough for current events; definitional drift across EM-DAT, Sendai and CEMS; and a geographic hole in subnational coverage. One contradiction: EM-DAT's event thresholds and the Sendai Framework's indicator-based reporting count different sets of events, so their totals are not comparable.

## What I would check next

Test the UNDRR Datum API (`data.undrr.org/api/json`), the HDX Humanitarian API and the EM-DAT bulk-download registration flow; then compare ND-GAIN, INFORM and WorldRiskIndex country rankings for the same reference year before using any of them as a risk proxy. Also confirm whether the UNDRR Datum API and DELTA require registration, and whether the ND-GAIN download licence is stated on a separate file page.
