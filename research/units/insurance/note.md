# insurance — natural catastrophe risk, insurance and penetration

**Unit:** `insurance` · **Family:** Society · **Domain:** insurance · **Era:** 3
**Sources:** 9 (grades: 1×A, 7×B, 1×C) · **Status:** complete for the timebox; the domain is broad but the high-quality data are concentrated in a few proprietary products.

## What the unit needs

Three different quantities are easily confused: **catastrophe loss** (economic damage), **insured loss** (the share the market actually pays) and **insurance penetration** (premiums written relative to the economy or to exposure). A useful source set has to cover all three, plus the risk models that sit between them. This batch does that unevenly: global loss aggregates are strong, penetration is good for about 67 jurisdictions, and household/subnational cover is absent.

## Sources

| ID | Source | Publisher / producer | Spatial | Temporal | Grade | Access and licence |
|---|---|---|---|---|---|---|
| 001 | sigma No 1/2026 — natural catastrophes in 2025 | Swiss Re Institute | Global, regional/peril | Annual, 1970–2025 | B | Free report; full data via client portal; copyrighted |
| 002 | NatCatSERVICE / TOPICS GEO | Munich Re, Geo Risks Research | Global, 1980– | Event/half-year | B | Proprietary database; published figures free with attribution |
| 003 | EM-DAT | CRED, UCLouvain | Global country events | 1900–, event | B | Open access, non-commercial use |
| 004 | INFORM Risk Index | EC JRC (INFORM partnership) | Global country | Annual/mid-year, from 2014 | B | Free portal and XLSX/PDF; licence unknown |
| 005 | WorldRiskReport / WorldRiskIndex 2026 | Bündnis Entwicklung Hilft + IFHV, model by UNU-EHS | 193 countries | Annual, from 2011 | B | Free; index data CC BY 4.0 |
| 006 | Global Insurance Market Trends 2026 / GIS | OECD | 67 jurisdictions | Annual, 2015–2025 | A | Free report; detailed database via subscription; OECD terms |
| 007 | Facts + Statistics: Industry overview | Triple-I (NAIC / S&P data) | United States | Annual, from 2016 | C | Free; licence unknown; underlying data proprietary |
| 008 | CCRIF SPC parametric products and annual reports | CCRIF SPC (World Bank-developed) | Caribbean/Central America | Event, from 2007 | B | Free; licence unknown; member data on request |
| 009 | ARC Risk Pools — historical pool participation | African Risk Capacity Group (AU Specialized Agency), through ARC Ltd. | 20 African member states; 13 pools since 2014/15 | Event/seasonal, from 2014/15 | B | Free portal; licence unknown; tables and annual reports |

## What each source is good for

- **001 and 002** are the only two sources with a long, consistent global series on *insured* catastrophe losses and the protection gap. They differ in method and event inclusion, so use them as independent checks, not as one series. 001 is stronger on decomposition (exposure vs vulnerability vs hazard vs insurance effects); 002 is stronger on event-level occurrence and the 1980 onward record.
- **003** is the right entry point for disaster frequency and human impact, but it is an impact database, not an insurance statistics series. Its thresholds and damage definitions are the main reason it cannot be merged with 001/002.
- **004 and 005** are composite risk indices, not loss data. They answer "where is structural risk high?" not "how much was insured?". Both are useful for targeting, both are national-aggregate, and both have methodology breaks.
- **006** is the only source here with a genuinely official, recurring country series on premiums and penetration. Its definition (gross direct premiums / GDP) is explicit and comparable across its own years, but it is a premium-flow ratio, not a cover-depth or claims measure.
- **007** is a convenient US industry cross-check. It is US-only, uses direct premiums before reinsurance, and restates proprietary NAIC/S&P data.
- **008 and 009** are the two sources of *actual parametric payouts* at country level: CCRIF for Caribbean and Central American governments/utilities, ARC for African member states and programmes. Both are small, capped and not a measure of total insurable value; basis risk is intrinsic to the product.

## Gaps recorded

1. **No open event-level access** to the two leading loss databases (001, 002).
2. **Definitional drift** between premium-based penetration (006) and loss-based insured share/protection gap (001, 002).
3. **Geographic hole** for household and subnational coverage; 008 is sovereign/utilities only.
4. **Not fresh** for forward-looking AAL/PML; the public UNDRR facility targets release by 2028.
5. **Systematic bias** in event-based records (003, 002) toward large, reported, well-covered events.

## Verification and shakiness

Every URL was loaded during the session. The weakest row is **007** (US-only, proprietary underlying data, grade C). The OECD row is the strongest, but the database behind it is subscription-only; the PDF is free. The Munich Re and Swiss Re pages were loaded successfully; an earlier Munich Re annual-review URL returned 404, so the landing page was used instead.

**What I would check next:** reconcile the 2025 Swiss Re and Munich Re loss totals by peril, and test whether the INFORM and WorldRiskIndex spreadsheets are machine-readable with a usable licence.