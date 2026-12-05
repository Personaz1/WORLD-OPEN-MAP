# Data model — WORLD-OPEN-MAP

**Version 1.0 · 5 December 2026**

This document is the normative description of the data. If code and this document disagree, the code is wrong until they are reconciled. `SPEC.md` defines why the model exists; this document defines what it contains.

---

## 1. Entities

```
Indicator 1 ──< Source >── 1 Unit
   │              │
   │              ├──< Chain (child -> parent)
   │              └──< GapRecord (scope may be global/country/indicator)
   └──< CoverageCell (iso3, indicator, value, year, source)
```

- **Indicator** — what is measured, independent of any producer. One indicator can have many sources with different definitions, methods and vintages.
- **Source** — a dataset, API, bulk file or official publication with a stable entry point and a describable production method.
- **CoverageCell** — a real value for a real entity (ISO3) from a specific source and year. The globe's measurement layer uses a separate, curated extract (`data/wb.json`), not the registry.
- **Chain** — provenance for aggregators: a child source that derives from, harmonizes, aggregates or republishes a parent source.
- **GapRecord** — a structured absence, with a type, scope, evidence and optional source.

The atlas keeps **supply** (registry) and **measurement** (world bank extract) separate. A source row is never promoted to a per-country fact. A global-coverage source applied to all countries is flagged `inferred: true` in the consumer, never silently.

---

## 2. Source record — field dictionary

All fields are strings unless noted. `null` is used for unknown numeric years; empty strings are not used for required fields.

| Field | Type | Required | Meaning / rules |
|---|---|---|---|
| `source_id` | string | yes | `<unit-id>-NNN`, unique globally. Zero-padded 3 digits. |
| `indicator` | string | yes | Short indicator name, e.g. "electricity access". Not a URL or sentence. |
| `indicator_definition` | string | yes | One precise sentence: what is measured, for whom, over what. Must distinguish similar indicators. |
| `domain` | string | yes | Unit domain slug (from `units.json`). |
| `family` | string | yes | One of the 8 families (People, Life, Material, Economic, Planet, Built, Society, Knowledge). |
| `publisher` | string | yes | The producing organization, not the host site. |
| `source_name` | string | yes | The dataset/publication name as the publisher uses it. |
| `url` | string | yes | Stable entry point, `https` only. Landing page, API docs, bulk file or official report — not a search result or shortener. |
| `url_type` | enum | yes | `portal` \| `api` \| `bulk` \| `report` \| `wms` \| `map`. |
| `access` | string | yes | Free text; include `API`, `bulk`, `portal`, `report`, `WMS` where true. |
| `license` | string | yes | Real license/terms if known; otherwise `"unknown"`. Never invent CC-BY. |
| `cost` | enum | yes | `free` \| `freemium` \| `paid` \| `unknown`. |
| `auth_required` | bool | yes | Whether registration/login/credentials are required. |
| `spatial_level` | enum | yes | `global` \| `region` \| `country` \| `admin1` \| `admin2` \| `city` \| `grid` \| `point` \| `network` \| `other`. |
| `spatial_coverage` | string | yes | Short coverage text: "237 countries/areas", "global 1 km grid", "EU-27". Include the denominator when possible. |
| `temporal_start` | int \| null | yes (may be null) | First year of the series, if known. |
| `temporal_frequency` | enum | yes | `real_time` \| `hourly` \| `daily` \| `weekly` \| `monthly` \| `quarterly` \| `annual` \| `biennial` \| `decadal` \| `decennial` \| `census` \| `variable` \| `event` \| `irregular` \| `unknown`. |
| `latest_period` | string | yes | Short text: "2024", "2025-06", "2024 revision". |
| `method` | string | yes | How the data are produced: census, survey, satellite, model, administrative record. |
| `update_lag` | string | yes | Publication lag in words, e.g. "annual, ~12–18 months after reference year"; `unknown` if not known. |
| `known_gaps` | string | yes | Required, even if "none known". Name the blind spot or say none are known. |
| `quality_grade` | enum | yes | `A` \| `B` \| `C` \| `D` (researcher's summary judgment; see rubric). |
| `verified` | bool | yes | `true` only if the URL was actually loaded and the record matches. If not opened: `false` plus a reason in `caveat`. |
| `confidence` | enum | yes | `high` \| `medium` \| `low`. |
| `era` | int | yes | 1–6, must equal the unit's era. |
| `caveat` | string | recommended | What the source systematically misses or where it can mislead. |
| `researcher_note` | string | derived | The unit-level research note, copied to each source for context. |
| `unit_id` | string | derived | The unit that produced the row (added by the aggregator). |
| `unit_title` | string | derived | Unit title (added by the aggregator). |
| `unit_era` | int | derived | Unit era (added by the aggregator; mirrors `era`). |

`researcher_note`, `unit_id`, `unit_title` and `unit_era` are derived by `scripts/aggregate.py`; agents do not write them.

---

## 3. Enums and controlled vocabulary

**Families:** `People`, `Life`, `Material`, `Economic`, `Planet`, `Built`, `Society`, `Knowledge`.

**Eras:**
1 Enumeration · 2 Infrastructure · 3 International statistics · 4 Space & computation · 5 Open & real-time · 6 Digital twin.

**Gap types:** `no_data`, `no_open_access`, `not_machine_readable`, `not_fresh`, `definitional_drift`, `geographic_hole`, `systematic_bias`.

**Openness (the conceptual 1–6 scale, not a required field):** open by default → open with friction → open metadata/closed data → machine-readable/restricted → human-readable only → closed.

**Confidence:** `high` (verified and specific), `medium` (verified but partial or definitional uncertainty), `low` (unverified, inferred, or conflicting).

**Grades:** `A` (official authority, regular updates, open access), `B` (IGO/academic consortium, sound method, good access), `C` (NGO/research/commercial, usable method, variable access/updates), `D` (crowd/one-off/legacy, use with caution).

---

## 4. Unit record (`research/units.json`)

| Field | Meaning |
|---|---|
| `id` | Atomic unit ID; the output directory name. |
| `family` | One of the 8 families. |
| `domain` | Domain slug. |
| `title` | Human-readable scope. |
| `era` | Era the unit belongs to (1–6). |
| `min_sources` | Minimum acceptable sources (6 for most units; thin domains may justify fewer with a note). |
| `scope` | What the unit covers, including the definitional traps to watch. |

Units are disjoint. One unit = one researcher = one output directory. No unit edits another.

---

## 5. Unit output (`research/units/<id>/sources.json`)

```json
{
  "unit_id": "pop-core",
  "batch": "b1",
  "generated_at": "2026-12-05T05:00:00Z",
  "researcher_note": "What was covered, what was missed, what looks shaky. End with 'What I would check next: ...'.",
  "sources": [ /* Source records above */ ],
  "gaps": [ /* optional structured gaps */ ],
  "contradictions": [ /* optional strings */ ],
  "what_i_would_check_next": "One or two concrete next checks."
}
```

`gaps[]` items: `scope`, `gap_type` (enum), `evidence`, optional `source_id`, `note`.
`contradictions[]` are strings, only for observed conflicts; do not invent them.

A unit with fewer than `min_sources` is not automatically invalid, but it must be labeled thin in `researcher_note`. The release gate requires 45+ units above minimum and 400+ sources.

---

## 6. Aggregation rules (`scripts/aggregate.py`)

1. Read every unit's `sources.json`; flatten into `data/sources.json`.
2. Add `unit_id`, `unit_title`, `family`, `domain`, `era`, `researcher_note`.
3. Deduplicate by `source_id`, keeping the first (units are disjoint; duplicates are an error in validation).
4. Build per-family and per-domain stats (counts, verified counts, grade distributions, domains/families).
5. Build `data/map.json`:
   - `meta`: generation time, units total/ok, sources, countries, indicators, measurement source, note.
   - `indicators`: the curated measurement metadata (name, unit, family, era, description, what it misses, color).
   - `families`, `domains`: supply statistics.
   - `countries`: for each ISO3 in the 110m boundaries plus WB-only ISO3s: name, continent, label, `available` (count of the 10 indicators with a non-null value), `missing` (indicator keys), `values` (`{indicator: {value, year}}`).
6. Write `data/coverage.md` with per-family and per-domain tables and a unit status table.
7. Exit non-zero on structural errors, so the release gate cannot pass with a broken registry.

**No inference.** The aggregator does not fill missing values, do not fill gaps with zeros, and does not apply a global source to individual countries. `available` is a count of present values in `data/wb.json`, not a measure of data quality.

---

## 7. Validation (`scripts/validate.py`)

Structural gate (always):

- exactly 50 units, unique IDs, families valid;
- every unit has `sources.json`; `unit_id` matches;
- required fields present; `source_id` matches `<unit>-NNN` and is globally unique;
- URL is `https`; grade/confidence/spatial/temporal/url_type/era enums valid;
- `known_gaps` non-trivial; `indicator_definition` non-trivial;
- `verified` is bool; `era` matches the unit;
- release gate (`--require-complete`): 400+ sources, 45+ units above minimum.

Optional URL gate (`--check-urls`): probes every URL concurrently (20 workers, 12 s timeout, cached in `research/validation/url_check.json`). Treat 200/206/3xx/401/403/405 as reachable; 404/410/5xx as failures; record status/error. A 403 means "exists but blocked the probe", not "broken".

The URL gate is evidence, not a certificate: a URL can resolve to a landing page that no longer describes the dataset. Spot-check the landing page, not just the status code.

---

## 8. Change control

- Append-only: never edit another unit's file. Note cross-unit defects in your own `researcher_note`.
- If a required field changes, version the contract and re-dispatch affected units; do not silently relax validation.
- The registry is versioned by git. `data/sources.json` and `data/map.json` are generated artifacts; commit them so the atlas is reproducible without the raw reports.
- Every release gets a tag and a `CHANGELOG` line: units, sources, validation result, known limitations.

---

## 9. Minimal example (population)

```json
{
  "source_id": "pop-core-001",
  "indicator": "total population",
  "indicator_definition": "Mid-year de facto population, 1950-2023 estimates and 2100 projections, by 5-year age group and sex.",
  "domain": "population",
  "family": "People",
  "publisher": "United Nations, DESA, Population Division",
  "source_name": "World Population Prospects 2024",
  "url": "https://population.un.org/wpp/",
  "url_type": "portal",
  "access": "portal, API, bulk",
  "license": "UN/UNDESA open data terms with attribution (verify file-specific terms)",
  "cost": "free",
  "auth_required": false,
  "spatial_level": "country",
  "spatial_coverage": "237 countries/areas; global and regional aggregates",
  "temporal_start": 1950,
  "temporal_frequency": "annual",
  "latest_period": "2024 revision; estimates to 2023, projections to 2100",
  "method": "census, survey and vital-registration data plus demographic balancing and probabilistic projections",
  "update_lag": "revision every ~2 years (2024 edition, July 2024)",
  "known_gaps": "Country totals only; no universal subnational detail; sparse-registration countries rest on model estimates; projection uncertainty rises after 2050.",
  "quality_grade": "A",
  "verified": true,
  "confidence": "high",
  "era": 1,
  "caveat": "A is our judgment: official authority, regular revisions, free access. WPP harmonizes national definitions, so it is not a neutral aggregation."
}
```