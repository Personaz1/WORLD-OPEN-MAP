# soil — research note

**Unit:** `soil` · **Family:** Planet · **Domain:** soil · **Era:** 6
**Batch:** b1 · **Generated:** 2026-12-05T04:50:00Z

## What I covered

Eight open sources, all verified by loading the canonical page during this batch:

1. **WoSIS (ISRIC)** — global point archive of standardised soil profiles: 230,000+ profiles, 174 countries, ~900,000 layers, 6+ million records by mid-2025. Public service distributes the permitted subset; about 110,000 additional shared profiles are held back by restrictive provider licences.
2. **SoilGrids 2.0 (ISRIC)** — global 250 m grid of 14 soil properties at six depths (0–200 cm), CC BY 4.0, uncertainty per pixel. A digital soil mapping product, not a measurement grid.
3. **GSOCmap v1.5 (FAO GSP/ITPS)** — country-driven global soil organic carbon map, harmonised from national contributions. The GSP page documents the approach and contributors but not the raster's resolution, depth or licence.
4. **OpenLandMap-soildb (OpenGeoHub)** — 30 m ML predictions (2000–2022) for SOC density/content, bulk density, pH, texture and USDA soil types, plus a 1 km long-term SOC density series (1982–2018). Quantile regression random forest with 68% prediction intervals; deserts and permanent ice excluded.
5. **Web Soil Survey / SSURGO–STATSGO2 (USDA NRCS)** — official US soil survey mapping units and tabular properties, with annual database refresh (2024 refresh, 1 October 2024). Public domain as a US government work, subject to state/local survey terms.
6. **Soil degradation indicators in EU (JRC/ESDAC, EUSO)** — 19 indicators plus an overall sum at 500 m for 2010–2020, binary healthy/unhealthy, EU only, download via request form.
7. **HWSD v2.0 (FAO/IIASA)** — global 1 km inventory linking ~29,538 soil mapping units to seven depth layers (0–200 cm) using ~21,000 profiles; revised September 2023.
8. **WOCAT Global SLM Database** — 2,127 documented practices in 110 countries, standardised field-level descriptions of degradation, management, costs and impacts; qualitative, not a measurement grid.

## What I missed / where it is shaky

- **No global direct-measurement grid exists.** Every global product is either a point archive (WoSIS) or a model prediction (SoilGrids, OpenLandMap). This is the single most important structural finding for the unit.
- **WoSIS licensing is the binding constraint.** The distinction between the ~230,000 profiles in the system and the ~228,000 served profiles, plus the ~110,000 withheld for licence reasons, is easy to conflate. I recorded both but could not audit every provider licence.
- **GSOCmap is the weakest row.** I verified the GSP page and the v1.5 technical report existence, but the page did not state map resolution, depth, licence or exact temporal reference. Confidence is medium, and `license`/`temporal_start` are deliberately `unknown`/null rather than guessed.
- **OpenLandMap license and per-collection metadata are not unified** on the catalog page. The 68% interval is not a 95% interval; treat it as a predictive uncertainty statement, not a confidence bound for decision-making.
- **Degradation evidence is regional or qualitative.** ESDAC is EU-only and binary; WOCAT is practice documentation with case-study geography. There is no global operational degradation/erosion dataset of comparable coverage. I did not test the ESDAC request form or the WOCAT API agreement.
- **Accuracy was not re-assessed.** I did not download validation samples or compare any product against independent field data. All grades are provenance/method/openness judgments, not measured accuracy.

## What I would check next

Load the WoSIS WFS and a snapshot to confirm the served-versus-withheld profile count and licence mix. Then compare one SoilGrids and one OpenLandMap SOC layer for depth, units and prediction-interval definition, and request the ESDAC degradation dataset to test its 500 m binary map against a national soil monitoring product.

## Contract compliance

- JSON parses; schema fields present; `source_id` values `soil-001` … `soil-008`; all `domain: "soil"`, `family: "Planet"`, `era: 6`.
- Every source has non-empty `known_gaps`, `quality_grade`, `verified`, `confidence` and `caveat`.
- Five structured gap rows and one definitional/period contradiction.
- No measurements were quoted beyond figures explicitly shown on the cited pages (resolution, coverage counts, vintage).