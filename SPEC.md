# WORLD-OPEN-MAP — Specification (ТЗ / Terms of Reference)

**Version:** 1.0 · **Date:** 5 December 2026 · **Owner:** Stepan · **Builder:** NEO
**Repo:** `github.com/Personaz1/WORLD-OPEN-MAP` (private)
**Status:** active build. This file is the single source of truth. Anything not in here is a backlog idea, not a task.

---

## 0. The one-paragraph version

A Civilization-style atlas of the world's open data — not a map of measurements, but a 3D explorer and source registry that answers, for every territory and every domain: *what open data exists, at what spatial and temporal resolution, how often it updates, under what license, and where it breaks* — with real per-country measurements overlaid where they exist, so the product is simultaneously a meta-map of data supply and a working data explorer.

The distinguishing claim: **the world is not uniformly measured.** It is an island of dense knowledge around a few hundred observatories, statistical offices and satellites, surrounded by an ocean of proxies, estimates and silence. The atlas makes that asymmetry visible, auditable and interesting.

---

## 1. Problem and why

Existing "data about the world" products answer one of two questions badly:

- **Measurement dashboards** (World Bank, Our World in Data, Gapminder) tell you what is known now, but not what is knowable, how the number was produced, what it omits, or what happens when the producer changes the definition.
- **Source lists** (portals, bibliographies, API directories) tell you that something exists, but not at what resolution, with what lag, under what license, or whether it is usable by a machine.

The gap is the *supply chain of knowledge*: producer → aggregator → delivery → user. Most products sit at the delivery layer and hide the rest. This atlas opens the chain.

A 4X/Civilization frame is used because it makes four things natural that dashboards handle badly:

1. **Territory instead of a row.** A country is a stack of layers (population, energy, cities, borders, connectivity), each with its own measurement regime.
2. **Upgrades instead of fixed values.** Satellite → grid → survey → real-time is an improvement in *what can be known*, not just a newer number.
3. **Science instead of guesswork.** Method is a separate gain; a change of definition (electricity access: connection vs. consumption vs. reliability) is a methodological breakthrough, not a correction.
4. **Conditions as mechanics.** Sanctions, closed borders, language, paywalls and statistical capacity are not noise — they are the mechanics that decide what a territory can know about itself.

The tone is unsentimental: a domain with no open machine-readable source is a **result**, not a failure. The atlas must be able to say "nobody measures this openly, here is what comes closest, here is why."

---

## 2. Definition of done

The build is complete when all of the following are true and verified by running commands, not by assertion.

**D1 — Spec first.** `SPEC.md` exists, is internally consistent, and every artifact cites or conforms to it.

**D2 — Registry.**
- ≥ 400 unique `source_id`s across ≥ 45 of the 50 units.
- 0 malformed rows; 0 duplicate IDs; every row has non-empty `publisher`, `url`, `spatial_level`, `temporal_frequency`, `license`, `known_gaps`, `quality_grade`.
- At least 3 domains explicitly recorded as *thin or closed* with a stated reason (a finding, not a gap to be filled away).
- ≥ 90% of sampled URLs return HTTP 200/301/302 on an automated check; every failure is recorded with the status code and reason.
- Every row has `verified` (bool) and `confidence` (high/medium/low); `verified: true` only where the URL was actually loaded or the record is a stable, well-known entry point with a documented reason.

**D3 — Theory.**
- `docs/theory.md` covers: the data supply chain, four resolution axes (spatial, temporal, definition, uncertainty), the 6-level openness scale, five independent quality scales, the 7-type gap taxonomy, triangulation rules, and the game mechanics.
- `docs/data-model.md` documents every field, enum and validation rule.
- `docs/quality-rubric.md` makes grade assignment reproducible, with examples of A/B/C/D and common misuses.

**D4 — Product.**
- Static site, no build step, served by `python3 -m http.server`.
- 3D globe (Three.js, vendored, no CDN at runtime) with: auto-rotate, drag, zoom, country picking, hover tooltip.
- ≥ 10 map layers: 8 real per-country World Bank indicators + 2 availability layers (measurement coverage, gap map).
- Era progression (I–VI) unlocks layers and shows a narrative/science card.
- Country inspector: value, year, definition, source link, uncertainty, and the list of the 10 indicators that are missing for that country.
- Registry browser: searchable/filterable table (family, grade, access, license, spatial level, cadence) + detail panel with source chain and gaps + CSV export.
- Works offline after first load (assets vendored). No console errors. Acceptable on a 1280×800 laptop and reflows to a usable phone layout.
- A 2D table alternative exists for every globe view (accessibility and as a fallback).

**D5 — Honesty.**
- No invented measurements, source titles, publishers, licenses, resolutions or update lags.
- Every number on the map carries source + year + definition; global-coverage sources applied to all countries are flagged `inferred: true`.
- Gaps are a first-class visual and a first-class data type — not missing rows.
- The README states limits in plain language, including what the atlas is *not*.

**D6 — Repo.**
- Clean working tree, committed, tagged `v1.0-spec` at this point in time.
- README with run instructions, data dictionary, credits and license notes.
- Prior work archived (git tag), not silently deleted.

**D7 — Research log.**
- Per-unit reports in `research/units/`, validation output in `research/validation/`, coverage report in `data/coverage.md`, second-wave changelog.
- Roster (`research/ROSTER.md`) shows every unit, its status, source count and blocker.

---

## 3. Concept

### 3.1 Territory, layer, upgrade

- **Territory** = a country or a defined region (ISO-3 where possible; also global/regional aggregates, and special territories where relevant).
- **Layer** = a domain of measurement (population, energy, land, connectivity…).
- **Upgrade** = a change in the measurement pipeline that increases resolution, freshness, openness or independence. Upgrades are shown as *state changes*, not just values.

The map has two distinct visual grammars, and they must never be confused:

1. **Measurement** — real values for real entities (World Bank indicators), drawn as 3D bars or point density.
2. **Supply** — whether an open source exists, at what resolution/cadence/license, drawn as density, rings and registry entries.

Mixing them in one color scale is the cardinal sin. The UI separates them with a mode switch: **Measure** vs **Inventory**.

### 3.2 Six eras (narrative device, not a historical claim)

Each era unlocks a layer group and adds one "science" card. Data sources have their own vintages; the era is about what the *open measurement ecosystem* can do, not when a single dataset was published.

| Era | Name | World state | Unlocks |
|---|---|---|---|
| I | Enumeration | Censuses, taxes, road maps; statistics are an instrument of the state | Population, boundaries, land cover (coarse) |
| II | Infrastructure | Railways, telegraphs, colonial mapping, first statistical offices | Trade, transport, energy production, urban |
| III | International statistics | ILO/UN/FAO/IMF harmonize definitions; indicators become comparable | Health, education, food, water access, macro |
| IV | Space & computation | Satellites, GIS, internet, microdata, remote sensing | Elevation, land cover, biomass, connectivity |
| V | Open & real-time | Open data, APIs, constellations, crowdsourced and commercial feeds | Grids, emissions, hazards, mobility, cyber |
| VI | Digital twin | Fusion of sensors, models, forecasts and machine-readable everything | Availability/digital-twin view, forecasts, gaps as a layer |

Era transitions are animated (camera framing, layer crossfade, a one-line "what changed" note). They are the "perspective of development" the brief asks for.

### 3.3 The four questions per cell

For any territory × indicator:

1. **Can it be measured openly?** (openness level 1–6)
2. **At what resolution?** (spatial × temporal × definition)
3. **How often, and how stale?** (cadence, lag, vintage)
4. **What does it miss?** (bias, coverage, conflict/informality/registration gaps)

### 3.4 Empty is a finding

A country with no open data for a domain is not a blank to be colored in; it is the most important information on the map. The gap view must be as prominent as the data view, and every gap must cite why (no producer / closed / PDF-only / stale / definitional / blocked / biased).

---

## 4. Product surfaces

1. **Theory** — the argument and the vocabulary (`docs/`).
2. **Registry** — the structured inventory of sources (`data/sources.jsonl`, JSON/CSV exports).
3. **Atlas** — the 3D globe: measurements + availability + gaps, era-gated.
4. **Explorer** — search, filter, compare, inspect; the registry browser and country card share one data model.

The four surfaces must agree on numbers. The registry is the single source of truth for supply; the World Bank extracts are the single source of truth for the 10 measurement indicators.

---

## 5. Data model

### 5.1 Entities

**Indicator** — what is measured, independent of any producer.
`indicator_id`, `name`, `definition`, `family`, `unit`, `direction` (higher-is-better / lower-is-better / neutral), `spatial_min`, `temporal_min`, `caveats`, `source_ids[]`.

**Source** — a dataset/publication with a stable entry point.
Fields (see `docs/data-model.md` for types):
`source_id`, `indicator_id` (or list), `domain`, `family`, `publisher`, `source_name`, `url`, `url_type` (landing/API/bulk/report), `access` (portal/API/bulk/report/wms), `license`, `cost`, `auth_required`, `spatial_level`, `spatial_coverage`, `temporal_start`, `temporal_frequency`, `latest_period`, `method`, `update_lag`, `known_gaps`, `quality_grade`, `verified`, `confidence`, `verified_at`, `era`, `inferred`, `caveat`, `researcher_note_ref`.

**CoverageCell** — a real value for a real entity.
`iso3`, `indicator_id`, `value`, `year`, `source_id`, `status` (`measured`/`estimated`/`missing`), `quality_note`.

**Chain** — provenance for aggregators.
`child_source_id`, `parent_source_id`, `relationship` (derived_from / republishes / harmonizes / aggregates).

**GapRecord** — a structured absence.
`scope` (global/country/indicator), `gap_type` (one of 7), `evidence`, `source_id`, `note`.

### 5.2 Non-negotiable rules

- No value without a source and a year. No source without a URL and a describable method.
- "Unknown" is a valid value; blanks are not. Unknowns must be visible in the UI.
- A global-coverage source may be applied to all countries only with `inferred: true` and an explicit note; it must never be presented as a per-country fact.
- Aggregators point to their upstream where known (Chain). An atlas entry without provenance is a blog post.
- Definitions differ; the atlas stores the definition, not just the number.
- Data is not scraped from paywalls, logins or geo-blocks. Publicly available, machine-readable or clearly documented bulk access only.

---

## 6. Taxonomy and scales

### 6.1 Five families, 50 units

Families: **People** (population/migration), **Vital** (health/education/food/water), **Material** (energy/minerals/industry), **Economic** (macro/trade/labour/finance), **Planet** (environment/climate/space/geomatics), **Built** (cities/infrastructure/mobility), **Society** (governance/conflict/attitudes/identity/risk), **Knowledge** (data systems/tech/culture).

The 50 unit IDs are fixed in `research/units.json` and in `docs/data-model.md` (appendix). A unit is the atomic research task; a family is a grouping for UI and fleet planning.

### 6.2 Resolution is four axes, not one flag

- **Spatial:** global → region → country → admin-1 → admin-2 → city → grid 1 km → grid 100 m → grid 30 m → point → network (cables, grids, pipelines).
- **Temporal:** real-time → hourly → daily → weekly → monthly → quarterly → annual → biennial → decadal → census/event → irregular.
- **Definition:** direct measurement / model estimate / nowcast / projection / administrative proxy. These are not interchangeable.
- **Uncertainty:** sensor error, sampling error, model structural error, and revision uncertainty are different things and are not summed into one number.

A source is located on all four axes. "Country-level annual" says little without "modelled vs. census" and "which definition".

### 6.3 Openness scale (1–6)

1. Open by default (CC0/CC-BY, no registration, bulk/API).
2. Open with friction (free, registration/API key/rate limits/ToS resale limits).
3. Open metadata, closed data (schema and description exist, data do not).
4. Machine-readable but restricted (application, subscription, secure room).
5. Human-readable only (report/press release; no programmatic dataset).
6. Closed.

Levels 4–6 are not zeros: they are different kinds of dead end. Sometimes one fact is extractable; never a dataset.

### 6.4 Quality: five independent scales

- **Provenance:** state statistical authority / IGO / NGO·연구 / commercial / crowd.
- **Method:** direct census/sensor / survey / model / expert estimate / administrative proxy.
- **Coverage:** share of territory or population covered (record the denominator).
- **Freshness:** age of the last observation relative to the normal cycle for that indicator.
- **Stability:** how often method and benchmarks change; revisions are normal, but must be visible.

A composite score is allowed only for visualization. Decisions use the profile. Broad coverage + bad method is not better than narrow coverage + honest error.

Grades for the registry (A–D) are a *summary* of provenance + method + openness + freshness, explicitly labeled as the researcher's judgment, not the publisher's claim:
- **A** — official statistical authority / IGO standard, regular updates, open access.
- **B** — IGO or academic consortium with sound method, good access.
- **C** — NGO/research/commercial with usable method, variable access or updates.
- **D** — crowd/one-off/legacy, use with caution.

### 6.5 Gap taxonomy (7 types)

1. **No data** — nobody measures it.
2. **No open access** — exists but paywalled/closed.
3. **Not machine-readable** — PDF/scan/photo only.
4. **Not fresh** — last update too old relative to the cycle.
5. **Definitional drift** — comparable only with strain.
6. **Geographic hole** — missing by regime/conflict/border.
7. **Systematic bias** — complete-looking but looks in the wrong place (informal economy, unregistered births, homeless, unconnected).

Type 7 is the dangerous one: it hides.

### 6.6 Triangulation

When sources disagree, record all four outputs, never a silent average:
1. Different definitions (compare methods, not numbers).
2. Different periods (a date shift, not a conflict).
3. Different methods (census vs. model vs. survey).
4. Genuine conflict (then say so, with both, and the best reason to prefer one).

---

## 7. Research standard

Each unit is one researcher, one output file, a hard timebox of 25–40 minutes.

**Required per unit:**
- 6–12 sources (fewer only if the domain is genuinely thin — then say so and list the closest alternatives).
- ≥ 3 primary/producer sources (statistical offices, IOs, agencies, operators, satellite providers) in addition to aggregators.
- ≥ 1 open machine-readable access path (API or bulk) where one exists.
- ≥ 1 documented gap, even if the domain looks well covered.
- A `researcher_note` with "what I would check next".

**Verification bar:**
- Every URL must be one the researcher actually opened, or a stable, well-known entry point explicitly marked `verified: false` with the reason (e.g. "network blocked, endpoint unconfirmed").
- No invented titles, publishers, licenses, resolutions or cadences. If unknown: `"unknown"`.
- Prefer the producer's own page over a directory; list directories as access paths, not as the source of truth.
- Distinguish indicator definition from source: "access to electricity" differs across World Bank, IEA and national utilities.
- Record the update lag in words and, where known, as an approximate number of months.

**Output:** one JSON + one Markdown note per unit, written to `research/units/<unit_id>/`, plus a row appended to the shared roster. Append-only. Never edit another unit's file.

**Prohibited:** fabricated URLs, plausible-sounding but unopened sources, unattributed numbers, "probably available", and any attempt to bypass access controls.

---

## 8. Fleet plan

- **50 units**, atomic, disjoint. One unit = one agent = one output file.
- Concurrency: as high as the harness allows, target 10 running at all times, ceiling 50. The roster tracks live count; never claim 50 running if fewer are.
- Batches of 10. After each batch: validate → aggregate → commit. Commit per batch so a lost report costs one batch.
- **Second wave** (targeted, not breadth): rows with unverified URLs, low confidence, zero coverage, or explicit contradictions. One agent per target, with the specific question to resolve. 20–30 agents.
- Validation gate: `python3 scripts/validate.py` must exit 0 before aggregation; the aggregator refuses malformed rows and reports them.
- No child writes outside its own unit directory or the roster.

---

## 9. Product specification (the atlas)

### 9.1 Stack
Static HTML/CSS/JS, Three.js vendored locally (no runtime CDN), no build step, no backend. Data as versioned JSON/JSONL. Python only for build/validation.

### 9.2 Globe
- Earth texture (public-domain NASA Blue Marble), graticule, country outlines, subtle atmosphere.
- Starfield background; slow auto-rotate; drag to rotate; wheel/pinch to zoom; click to select; hover tooltip.
- Real 3D: bars/particles for quantities; point density for availability; no fake terrain unless clearly labeled.
- Mood: near-black space, warm white labels, one accent gradient (mint → pale gold), hairline UI. Restrained, premium, not a toy.

### 9.3 Layers (minimum 10)
Measurement mode (real World Bank values, per country):
1. Total population
2. Urban population share
3. GDP (and GDP per capita toggle)
4. Electricity access
5. Electricity consumption per capita
6. Internet users (% population)
7. Life expectancy
8. CO₂ emissions per capita
9. Renewable electricity share

Inventory mode (supply, from the registry):
10. Measurement availability — count of the 10 indicators with data for that country (who is measured)
11. Gap map — countries with zero availability, highlighted with reason classes
12. Source density — per domain, shown as a ring/panel and a 2D matrix, not falsely per country

Each layer: name, definition, source, year, unit, color/height encoding, granularity, and a "what this does not show" note.

### 9.4 Inspector
Selecting a country shows: name/region; the selected value with year and source; the 10-indicator availability matrix (present/absent + last year); top registry sources for the relevant domain with grade and access; a "what is missing" list; and a link into the registry.

### 9.5 Registry browser
Search + filters (family, domain, grade, access, license, spatial level, cadence, verified), sort, pagination if needed. Detail panel: definition, publisher, URL, access, license, gaps, caveats, related indicators, chain. CSV export of the current filter.

### 9.6 Era control
Six buttons; each unlocks layers, crossfades, shows a narrative card ("what the world could know at this stage") and a science card. The era is a lens, not a filter on historical truth.

### 9.7 Performance and robustness
- Target < 3 s first paint on a normal laptop; 60 fps interactions on an M1.
- One texture, instanced geometry for bars, capped particle counts.
- WebGL fallback to a 2D equirectangular view with the same data and controls.
- No console errors; responsive down to ~380 px width; keyboard navigable; aria labels on controls.

### 9.8 Design
Dark space background, warm white text, one mint→gold accent, thin hairlines, monospaced numerics. No glow-heavy sci-fi clichés, no fake hologram. The map should feel like a precision instrument, not a game launcher.

---

## 10. Build plan (today, until morning)

| Phase | Time | Output |
|---|---|---|
| 0 | 0:30 | Repo reset, this spec, contract, 50 units, roster |
| 1 | 1:00 | Pipeline: World Bank real extract, validator, app skeleton, registry browser |
| 2 | 2:30 | 5 batches × 10 agents; validate/aggregate/commit per batch |
| 3 | 1:00 | Second wave (20–30 targeted agents); coverage report; weak-spot fixes |
| 4 | 1:00 | Polish, visual QA with real browser screenshots, performance check, final commit, handoff |

Hard rules: build the consumer while the fleet runs; never wait idle; never let an unvalidated row reach the dataset; if a batch fails, fix the contract or the validator, not the data.

---

## 11. Risks and mitigations

| Risk | Mitigation |
|---|---|
| Research quality decays at fleet scale | Strict contract, per-unit files, validator, URL checks, second wave, manual spot-audit of 10% |
| Fabricated metadata | "Unknown" allowed; `verified` gate; no value without source; visual honesty |
| Too few sources in thin domains | Record thin/closed as a finding; do not pad with irrelevant entries |
| API rate limits | Cache, bulk endpoints, backoff, offline assets |
| 3D texture/licensing | Public-domain NASA imagery; verify license before vendoring |
| Scope creep | This spec is the cap; new ideas → `BACKLOG.md`, not silent additions |
| Time | Ship the smallest complete thing (D1–D7), then deepen |
| Harness limits | Report real concurrency; never claim 50 running if 12 |

---

## 12. Non-goals

- Not a live dashboard, not a prediction engine, not a real-time feed.
- Not personal data, not individual-level records, not anything requiring identification.
- Not bypassing paywalls, logins, geo-blocks or sanctions.
- Not a claim of completeness. The atlas is a map of what is open, measured and usable — and where it is not.
- Not a replacement for the primary producer. Every entry is a pointer with a chain.

---

## Appendix A — Source definition (final)

A source is a dataset, API, bulk file, or official publication with (a) a stable entry-point URL, (b) a describable production method, and (c) a known or explicitly unknown access/license status. A news article about a dataset is not a source unless it links the dataset and the link resolves to it. A dashboard is a delivery surface, not the source, unless it is the only access path — in which case say so.

## Appendix B — Exit checklist

- [ ] D1–D7 verified by commands and artifacts
- [ ] `python3 scripts/validate.py` exits 0
- [ ] `python3 scripts/build.py` regenerates data without error
- [ ] App runs from a static server; screenshot taken and inspected
- [ ] 10 layers; era control; inspector; registry filters all exercised
- [ ] Zero console errors
- [ ] README honest about limits
- [ ] Committed and tagged