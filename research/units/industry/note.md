# Unit `industry` — research note

**Unit:** industry · **Family:** Material · **Domain:** industry · **Era:** 2  
**Scope:** manufacturing output, industrial production, construction and industrial structure; global and country where available.  
**Result:** 7 sources, all with `verified: true`. No blockers. The batch is strongest on definitions, access and producer provenance; the weakest point is that no open source provides a global, harmonised construction production series.

## What I covered

I mapped the producer-side supply of data rather than producing any measurements: official industrial-statistics databases (UNIDO), activity-level national accounts (OECD STAN), a compiled value-added series (World Bank WDI), labour force statistics (ILOSTAT), EU construction output (Eurostat), a regional construction share of GDP series (UNECE), and firm-level surveys (World Bank Enterprise Surveys). This deliberately separates **value added** (net of intermediate consumption) from **gross output / production indices**, and **formal establishments** from **informal/micro firms**, because those distinctions are the main failure modes in this domain.

## Sources at a glance

| ID | Source | What it gives | Coverage | Cadence | Access | Grade |
|---|---|---|---|---|---|---|
| industry-001 | UNIDO INDSTAT Rev. 4 | Output, value added, wages, employment, female employment, establishments, GFCF, IIP indices (2015=100) | About 110 economies; ISIC Rev. 4 Sections B–E; 2–3 digit detail | Annual (2005–2020 per description; portal lists 2023 revisions) | Portal, bulk, API | B |
| industry-002 | OECD STAN 2025 | Output, value added and components, labour input, investment, capital stock by ISIC Rev. 4 activity | OECD countries; 1970– | Annual | Data Explorer, SDMX API, bulk | B |
| industry-003 | World Bank WDI | Manufacturing value added (current/constant USD, constant LCU, % GDP); industry incl. construction value added | 200+ economies; world/regional aggregates; 1960–2025 | Annual | Portal, API, bulk | B |
| industry-004 | ILOSTAT LFS | Employment by branch of economic activity (ISIC C manufacturing; ISIC F construction), by sex | Global; national data plus ILO modelled estimates | Annual | Portal, SDMX API, bulk | B |
| industry-005 | Eurostat `teiis500` | Monthly construction production volume index (NACE F): buildings, civil engineering, specialised activities; base 2021=100 | EU27, euro area and 20+ reporting countries | Monthly | API, bulk, Data Explorer | A |
| industry-006 | UNECE Data Portal | Construction share of GDP and contribution to GDP growth (1993/2008 SNA) | UNECE region (Europe, CIS, Southeast Europe); not global | Annual | Portal, PXWeb API, CSV/TSV/JSON | B |
| industry-007 | World Bank Enterprise Surveys | Firm-level business environment and performance (finance, corruption, infrastructure, regulation, innovation, performance) | 160+ economies; formal firms with 5+ employees in manufacturing/construction plus selected services; separate informal/micro surveys | Irregular; 2026 releases | Portal, data portal, bulk | C |

## What each source is good for — and where it breaks

**industry-001 — UNIDO INDSTAT.** The best free structural industrial database: it collects official statistics from national/regional statistical offices, covers ISIC Rev. 4 Sections B–E, and includes output, value added, wages, employment, establishments and GFCF, plus industrial production indices with a 2015 base. Its own database description says annual data run **2005–2020 for about 110 economies**, updated annually, while the portal lists INDSTAT 4 revisions through **2023**. That mismatch is a metadata/revision problem, not a reason to assume full 2023 coverage. It has no construction (Section F) and no services, and many countries have selected indicators rather than a balanced panel. Current-price values describe nominal size; only the indices describe real growth.

**industry-002 — OECD STAN.** The best activity-level account of output, value added, labour, investment and capital stock from 1970 onward, built mainly from SNA 2008 national accounts by activity. It is an analytical database, not a statistical release: many cells are OECD estimates and flags, not official member submissions, and construction appears only where national accounts by activity report it. Use the estimate flags before treating a series as official.

**industry-003 — World Bank WDI.** The broadest compiled series: manufacturing value added in current US$, constant 2015 US$, constant LCU, annual growth, % of GDP, plus the broader industry-including-construction value-added series. The indicator page shows 1960–2025. WDI is a delivery/compilation layer, not an independent producer: values inherit national-accounts definitions, revisions and gaps, and low-income series are often estimates or missing. It is useful for country panels and cross-country comparison, not as a primary measurement of manufacturing output.

**industry-004 — ILOSTAT.** Employment by branch of economic activity, using ISIC Rev. 3 or Rev. 4 categories as available, disaggregated by sex, with ILO modelled estimates where national data are missing. This is the strongest open source for **manufacturing and construction employment** (SDG 9.2.2 is manufacturing employment as a share of total employment). It is not output or value added, and the industry classification vintage varies by country and year; modelled estimates are not observations.

**industry-005 — Eurostat.** A monthly price-adjusted volume index of construction output (NACE Rev. 2 Section F), split into buildings, civil engineering and specialised activities, base 2021=100, with m/m and m/m-12 changes. I loaded the SDMX API and confirmed the dataset label, the 2026-12-04 update stamp, the September 2026 period, the NACE F dimension and the 2021 base. It is an index of production, not a level: it says whether construction output changed, not how large the sector is. Some member states do not supply monthly data, and cells can be confidential, forecast or unreliable.

**industry-006 — UNECE.** A regional national-accounts series for construction's share of GDP and its contribution to GDP growth, compiled to 1993 or 2008 SNA. The table runs from 2005 to 2025, but the portal displays a notice that economic statistics have **not been updated since 1 May 2026** because of database restructuring. It is a regional source (Europe, CIS, Southeast Europe), not global, and it has no construction output, volume or firm-level detail. It is useful for historical shares and contributions, not current trends.

**industry-007 — World Bank Enterprise Surveys.** Nationally representative firm-level surveys of business environment and performance, with formal firms of 5+ employees in manufacturing and construction plus selected services, and separate informal and micro surveys. The methodology confirms the universe: all manufacturing sectors, construction, and services such as retail, wholesale, transport, storage, communications and IT; public utilities, mining, financial intermediation, education/health and public administration are excluded. The value is firm-level and informal-sector evidence that official statistics miss; the limitation is that responses are self-reported perceptions and reported performance, not measured output or value added, and the survey calendar is irregular.

## Gaps recorded

1. **No global construction output series.** Construction is covered by a regional national-accounts share (UNECE), EU monthly volume indices (Eurostat), employment (ILOSTAT) and firm surveys (WBES), but there is no open, harmonised global construction production series. This is a structural supply gap.
2. **Value added vs gross output vs production index.** UNIDO explicitly notes that annual industrial growth rates generally refer to changes in manufacturing value added, while its IIP reflects gross output. These are not interchangeable growth concepts.
3. **Informal/micro coverage.** The formal 5+ employee frame is deliberate; informal and own-use construction is undercovered by official registers. WBES informal/micro modules exist but are not always comparable with formal surveys and cover only some economies.
4. **Staleness.** UNECE's portal is frozen since 1 May 2026; UNIDO's official description stops at 2020. Neither can support the latest period.

## Contradictions / conflicts observed

- UNECE's construction series is frozen at 1 May 2026, while Eurostat is current to September 2026 and ILOSTAT carries a 2026 vintage; any cross-source time series ends at different dates.
- UNIDO's INDSTAT description says 2005–2020, but the portal lists INDSTAT 4 revisions for 2023. Resolve the latest-year claim before citing it.

## Verification log

- **industry-001:** opened `https://stat.unido.org/` and `https://stat.unido.org/data/database-descriptions`. The description page confirms Sections B–E, the indicator list, the 2005–2020/110-economy statement, annual updates and the 2015 base for IIP indices.
- **industry-002:** opened the OECD STAN dataset page. It confirms 1970 onward, output/value added/labour/investment/capital stock, ISIC Rev. 4, the OECD-country indicator coverage, and that many values are estimates and flags.
- **industry-003:** opened the WDI indicator page for `NV.IND.MANF.CD`. It confirms the current/constant LCU/constant 2015 US$/growth/% of GDP definitions and 1960–2025 coverage.
- **industry-004:** opened the ILOSTAT LFS database description. It confirms employment by branch of economic activity, the ISIC Rev. 3/Rev. 4 correspondence, modelled estimates with no geographic limitation, and the ICLS basis.
- **industry-005:** loaded the Eurostat SDMX API for `teiis500`, `time=2026-09`. The JSON returned `"label": "Production in construction"`, `"source": "ESTAT"`, `"updated": "2026-12-04T11:00:00+0100"`, NACE `F` (Construction), base 2021 index units, and monthly frequency.
- **industry-006:** opened the UNECE PXWeb table for `IndicatorCode=8`. It shows "Share of construction in GDP", percent, 2005–2025 columns, the 1993/2008 SNA note, and the 1 May 2026 non-update notice.
- **industry-007:** opened the Enterprise Surveys home page. It confirms 160+ economies, formal and informal sector surveys, and the December 2026 publication of 22 panel datasets. The methodology page (search result) confirms the manufacturing/construction/services universe and the 5+ employee formal frame.

## What I would check next

Test the UNIDO Data API for a consistent INDSTAT 2023 extract and confirm which years and indicators are actually available. Then check whether any non-commercial global construction output series exists (for example an OECD or satellite/construction-activity product) before adding an eighth source. Also verify the exact reuse licence for UNIDO, OECD, ILOSTAT and UNECE, which I recorded as `unknown` rather than inventing a CC-BY label.