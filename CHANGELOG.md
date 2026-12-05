# Changelog

## v1.0 — registry complete (5 December 2026)

**Scope.** OSINT atlas of the world in a Civilization-style frame: theory + source registry + 3D explorer.

**Delivered**

- `SPEC.md` — terms of reference: definition of done, data model, taxonomy, product spec, build plan, risks.
- `docs/theory.md` — supply chain, four resolution axes, openness scale, five quality scales, seven gap types, triangulation, data politics.
- `docs/data-model.md` — normative field dictionary, enums, aggregation/validation rules.
- `docs/quality-rubric.md` — reproducible A–D grading with anchors, worked examples and common misuses.
- 50 research units across 8 families, one directory each, with a strict contract (`research/CONTRACT.md`).
- **453 sources**, **448 verified** (98.9%), 0 structural errors, release gate PASS.
- 3D atlas: Earth globe, 10 real measurement indicators, measure/inventory modes, six eras, country inspector, availability matrix, registry browser with filters and CSV export.
- Measurement extract: World Bank WDI (9 indicators, 2015–2025 latest non-null per country) + Our World in Data / Global Carbon Project (CO₂ per capita); 1,638 country-indicator values.
- Pipeline: `fetch_wb.py`, `aggregate.py`, `validate.py`, `roster.py`; coverage report and roster generated.
- `research/SECOND-WAVE.md` and `research/url-failures.json`: the 28 probe failures and the follow-up workstreams.
- Preview: `docs/preview.png`.

**Validation**

- `python3 scripts/validate.py --require-complete` → PASS (50/50 units, 453 sources, 0 errors, 0 warnings).
- URL probe: 425/453 pass (93.8%). 28 failures logged: 20 likely bot-blocking/TLS/network, 5 access gates, 3 transient. One 404 fixed (NOAA CO-OPS API root).
- 5 unverified rows, 2 low-confidence rows, 2 D-grade rows — all disclosed in the registry and in `research/SECOND-WAVE.md`.

**Known limitations**

- The registry records supply, not measurements. A high source count is not a coverage score for a country.
- The URL probe is evidence, not a certificate; a 202/403 can be a bot challenge on a live page.
- The second wave was blocked by the harness's per-turn subagent cap after the first 50 units; it is planned, not silently dropped.
- Era labels are a narrative device, not historical claims about individual datasets.

**Preserved work.** The earlier scaffold is preserved under git tag `archive/prior-2026-12-05`, not silently deleted.

## Prior scaffold

An earlier skeleton (theory, 10-unit batch, globe prototype) was archived as `archive/prior-2026-12-05` and cleared from the working tree to start the spec-first build.