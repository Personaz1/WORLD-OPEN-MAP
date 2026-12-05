# WORLD-OPEN-MAP

An OSINT atlas of the world in the spirit of a 4X game: **not a map of numbers, but a registry of what open data actually exists** — at what spatial and temporal resolution, with what cadence, under what license, produced by whom, and where it breaks.

The globe is a working explorer. The registry is the evidence. The theory is the argument.

---

## What this is

- **A 3D atlas** with a real Earth texture, country picking, measurement bars, an inventory mode that shows how many of ten open indicators exist for each country, and a six-era progression that unlocks layers.
- **A source registry** of open datasets, APIs, bulk files and official publications, each with publisher, definition, spatial/temporal resolution, access, license, update lag, known gaps, a quality grade and a confidence flag.
- **A theory** of the data supply chain, four resolution axes, an openness scale, five quality scales, a seven-type gap taxonomy, and the rules for triangulating disagreement.
- **A research fleet protocol**: 50 disjoint units, a strict per-unit contract, a validation gate, aggregation, and a second wave targeted at weak rows.

## What this is not

- Not a live dashboard, not a prediction engine, not a real-time feed.
- Not a claim of completeness. A country with no open data is a finding, not a zero.
- Not a substitute for the primary producer. Every entry is a pointer with a chain.
- Not a place for personal data or for bypassing access controls.

---

## Quick start

```bash
cd WORLD-OPEN-MAP
python3 -m http.server 8123
# open http://localhost:8123/
```

Static site, no build step, no backend. Three.js and the Earth texture are vendored, so the globe works after the first load without a CDN.

To regenerate the measurement extract (World Bank WDI + OWID CO2):

```bash
python3 scripts/fetch_wb.py --force
```

To validate and rebuild the registry/map:

```bash
python3 scripts/validate.py --check-urls
python3 scripts/aggregate.py
python3 scripts/roster.py
```

The release gate is `python3 scripts/validate.py --require-complete`.

---

## The three layers

### 1. Theory

- [`SPEC.md`](SPEC.md) — the terms of reference: definition of done, data model, taxonomy, product spec, build plan, risks.
- [`docs/theory.md`](docs/theory.md) — the argument: supply chain, resolution, openness, quality, gaps, triangulation, data politics.
- [`docs/data-model.md`](docs/data-model.md) — the normative data dictionary, enums, aggregation and validation rules.
- [`docs/quality-rubric.md`](docs/quality-rubric.md) — how A–D grades are assigned, with anchors and common misuses.

### 2. Registry

`research/units/<unit>/sources.json` + `note.md` are the raw research. `data/sources.json` is the flattened, deduplicated registry. `data/coverage.md` is the coverage report.

Each source carries:

- **Identity:** `source_id`, indicator, indicator definition, publisher, source name, URL, URL type.
- **Access:** access path, license, cost, authentication.
- **Resolution:** spatial level and coverage, temporal start, frequency, latest period, update lag.
- **Method and limits:** method, known gaps, caveat, confidence, verified flag.
- **Provenance:** unit, family, domain, era.

The registry distinguishes **presence** from **quality** and **coverage**. "This domain has 40 sources" is not "this country is well measured".

### 3. Atlas

The globe (`index.html` + `app.js`) has two modes:

- **Measure** — real values for real countries, drawn as 3D bars. The ten indicators are population, urban share, GDP, GDP per capita, electricity access, electricity consumption per capita, internet users, life expectancy, CO₂ per capita and renewable electricity share. Values come from a curated extract of World Bank WDI (2015–2025) and Our World in Data / Global Carbon Project for CO₂. Missing is missing, not zero.
- **Inventory** — measurement coverage: how many of the ten indicators have a value for each country. Red rings mark zero-coverage places. This is a coverage count, not a quality score.

Click a country for the inspector: the selected value with year and source, the ten-chip availability matrix, what the indicator misses, and the registry entries in that family. The registry overlay searches, filters by family/domain/grade/access, shows full provenance, and exports the current view as CSV.

The six eras (Enumeration → Infrastructure → International statistics → Space & computation → Open & real-time → Digital twin) are a narrative device for the measurement ecosystem. They unlock layers; they are not claims that data only existed in those decades.

---

## The research fleet

50 units across 8 families. Each unit is one researcher, one output directory, a 25–40 minute timebox, and a strict schema. The contract is `research/CONTRACT.md`; the unit list is `research/units.json`.

- **Disjoint units.** No two units own the same domain angle, to avoid duplicate sources and disputed grades.
- **Verification bar.** Every URL must be opened or explicitly marked unverified with the reason. No invented titles, publishers, licenses, resolutions or lags. "Unknown" is a valid value.
- **Primary producers first.** Statistical offices, IOs, agencies and operators; aggregators as delivery paths, with the upstream recorded where known.
- **Gaps are required.** Every source records what it misses, even if the answer is "none known".
- **Validation gate.** `scripts/validate.py` checks required fields, IDs, enums, eras, duplicates and the release gate. `--check-urls` probes URLs concurrently and caches the result. Malformed rows never reach the aggregate.
- **Second wave.** Targeted at unverified URLs, low confidence, zero coverage and contradictions — one agent per target, with the specific question to resolve.

The roster is generated by `scripts/roster.py` and shows every unit, its status, source count, verified count and blocker. The fleet is a pipeline, not a crowd: build the consumer while the researchers run, validate before aggregating, commit per batch.

---

## Repository layout

```
SPEC.md                       the terms of reference
README.md                     this file
index.html, app.js            the 3D atlas (static, vendored three.js)
vendor/                       three.js, Earth texture (public-domain blue marble)
data/
  wb.json                     curated measurement extract (World Bank + OWID)
  ne110.countries.json        Natural Earth 110m boundaries (public domain)
  map.json, sources.json      generated: globe data + flattened registry
  coverage.md                 generated: per-family/domain/unit coverage
research/
  CONTRACT.md                 the per-unit research contract
  units.json                  the 50 units
  units/<unit>/               raw research: sources.json + note.md
  ROSTER.md                   generated status
  SECOND-WAVE.md              follow-up workstreams and the 28 URL failures
  url-failures.json           generated probe failures with suggested actions
  validation/                 URL check cache
scripts/
  fetch_wb.py                 real measurement extract
  aggregate.py                units -> sources.json + map.json + coverage.md
  validate.py                 structural and URL gate
  roster.py                   generated research roster
docs/                         theory, data model, quality rubric
```

---

## Data and honest limits

**Measurement extract.** World Bank WDI for nine indicators (2015–2025 latest non-null per country) and Our World in Data / Global Carbon Project for CO₂ per capita. The extract is a convenience view of the primary series; it is not a new dataset and does not harmonize definitions across indicators. Every value on the globe carries its year; the inspector names the source and the indicator definition.

**Registry.** Built by the research fleet from the public sources it lists. Quality grades are the researchers' judgments against `docs/quality-rubric.md`, not publisher certifications. URLs are checked when `--check-urls` is run; a 403 means the resource exists but blocked the probe, not that it is broken. The registry records what it knows and marks the rest `unknown`; it does not invent metadata.

**Coverage counts.** The inventory mode counts how many of the ten indicators have a value for a country. It is not a completeness index, a development ranking, or a quality score. A country with a high count can still be measured by a model, a decade-old survey, or a definition that differs from its neighbors.

**Eras.** Narrative lenses on the measurement ecosystem, not historical claims about individual datasets.

**What this atlas cannot tell you.** Whether a number is true in the world, only where it comes from and what it misses. It cannot make closed data open or stale data fresh. It cannot resolve definitional disputes; it can expose them. It cannot turn a proxy into a measurement.

---

## Status (5 December 2026)

- **50/50 units · 453 sources · 449 verified (99.1%) · 0 structural errors · release gate PASS.**
- URL probe: 425/453 pass (93.8%). The 28 failures are logged in `research/url-failures.json` — mostly bot-blocking/TLS/network limits, 5 access gates and 3 transient. One 404 (NOAA CO-OPS API root) was fixed to the canonical endpoint.
- 5 unverified rows, 2 low-confidence rows and 2 D-grade rows are disclosed in the registry, not hidden.
- Second wave (targeted verification) is planned; see `research/SECOND-WAVE.md`.
- The prior scaffold is preserved under git tag `archive/prior-2026-12-05`, not silently deleted.

---

## Credits and licenses

- **Code:** this repository. MIT for the code, unless a file says otherwise.
- **Earth texture:** public-domain NASA/blue-marble imagery; see `DATA-LICENSES.md`.
- **Boundaries:** Natural Earth (public domain).
- **three.js:** MIT, vendored.
- **Measurement data:** World Bank WDI and Our World in Data / Global Carbon Project, under their respective terms; see `DATA-LICENSES.md`.
- **Registry sources:** retain their own licenses and terms; the registry records them and does not grant rights.

See `DATA-LICENSES.md` for the details and the rule: the registry records, it does not relicense.