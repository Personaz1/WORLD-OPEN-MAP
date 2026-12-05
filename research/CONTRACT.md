# WORLD-OPEN-MAP — Research Unit Contract v1.0

You are one researcher in a parallel fleet. Your job is **source inventory**, not statistics. You are not asked to produce measurements. You are asked to map what open data exists, at what resolution, with what cadence, under what license, and where it breaks.

## Your assignment

1. Read `research/units.json`. Find the object whose `id` matches your assigned unit (given in your task message).
2. Do that unit only. Do not drift into another unit, even if you see a better topic.
3. Write exactly two files:
   - `research/units/<UNIT_ID>/sources.json`
   - `research/units/<UNIT_ID>/note.md`
4. Do not edit other units, `data/`, or shared files. The orchestrator aggregates.

## Output schema (strict)

`sources.json`:

```json
{
  "unit_id": "pop-core",
  "batch": "b1",
  "generated_at": "2026-12-05T05:00:00Z",
  "researcher_note": "2-4 sentences: what you covered, what you missed, what looks shaky. End with 'What I would check next: ...'.",
  "sources": [
    {
      "source_id": "pop-core-001",
      "indicator": "total population",
      "indicator_definition": "mid-year de facto population, 1950-2023 estimates and projections to 2100, by 5-year age group and sex",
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
      "known_gaps": "country totals only, no universal subnational; sparse-registration countries rest on model estimates; projection uncertainty rises after 2050",
      "quality_grade": "A",
      "verified": true,
      "confidence": "high",
      "era": 1,
      "caveat": "A is our judgment: official authority, regular revisions, free access. WPP harmonizes national definitions, so it is not a neutral aggregation."
    }
  ],
  "gaps": [
    {
      "scope": "global",
      "gap_type": "no_open_access",
      "evidence": "No open source provides subnational population for all countries; only gridded products cover parts of the world.",
      "source_id": "pop-core-003",
      "note": "Gridded products have their own modeling assumptions and licensing."
    }
  ],
  "contradictions": [
    "UN WPP and some national censuses differ on de facto vs de jure population; do not reconcile without stating the definition."
  ],
  "what_i_would_check_next": "Test the WPP API endpoint and its rate limits; confirm whether LandScan registration blocks automated download outside US federal routes."
}
```

Field rules:

- `source_id`: `<unit-id>-NNN`, zero-padded 3 digits, unique within the unit.
- `unit_id` must match your assignment.
- `domain`: one of the domains in `units.json` for your unit.
- `family`: one of the 8 families (see units.json).
- `indicator`: short name, e.g. "electricity access". Not a URL, not a sentence.
- `indicator_definition`: one sentence, precise enough to tell two similar indicators apart.
- `publisher`: the actual producing organization, not the website that hosts it.
- `url`: the dataset/landing page, not a search result or a link shortener. `https` only.
- `url_type`: `portal` | `api` | `bulk` | `report` | `wms` | `map`.
- `access`: free text; include `API`, `bulk`, `portal`, `report`, `WMS` where true.
- `license`: real license/terms if known, else `"unknown"` (never invent "CC-BY" to look good).
- `cost`: `free` | `freemium` | `paid` | `unknown`.
- `auth_required`: bool.
- `spatial_level`: one of `global`, `region`, `country`, `admin1`, `admin2`, `city`, `grid`, `point`, `network`, `other`.
- `spatial_coverage`: short text, e.g. "237 countries/areas", "global 1 km grid", "EU-27".
- `temporal_start`: integer year, or `null` if unknown.
- `temporal_frequency`: one of `real_time`, `hourly`, `daily`, `weekly`, `monthly`, `quarterly`, `annual`, `biennial`, `decadal`/`decennial`, `census`, `variable`, `event`, `irregular`, `unknown`.
- `latest_period`: short text, e.g. "2024", "2025-06", "2024 revision".
- `method`: one or two sentences: how the data are produced (census, satellite, survey, model, administrative record).
- `update_lag`: free text, e.g. "annual, published ~12-18 months after reference year". Use `unknown` if you do not know.
- `known_gaps`: required, even if "none known". Name the blind spot (informal settlements, conflict zones, subsistence economy, unregistered births, etc.).
- `quality_grade`: `A` | `B` | `C` | `D` (rubric below). Your judgment, not the publisher's claim.
- `verified`: bool. `true` only if you actually loaded the URL and confirmed it is the source you describe. If you did not load it, use `false` and say why in `caveat` (e.g. "network blocked; page known from primary index").
- `confidence`: `high` | `medium` | `low`.
- `era`: integer 1-6 matching the era assigned to your unit in `units.json`.
- `caveat`: what the source systematically misses or where it can mislead.

`gaps`: 0-5 structured gaps. `gap_type` one of:
`no_data`, `no_open_access`, `not_machine_readable`, `not_fresh`, `definitional_drift`, `geographic_hole`, `systematic_bias`.

`contradictions`: optional list of strings. Only real, observed definition/period conflicts. Do not invent conflicts.

`what_i_would_check_next`: one or two concrete next checks (URL to test, definition to compare, licensing question).

## Quality grades

- **A** — official statistical authority or intergovernmental standard, regular updates, open access.
- **B** — IGO/academic consortium with sound method, good access.
- **C** — NGO/research/commercial with usable method, variable access or updates.
- **D** — crowd/one-off/legacy, use with caution.

Grades are a summary of provenance + method + openness + freshness. A broad, badly measured source is not A. A narrow, honest, primary source can be A for its narrow question.

## Hard rules

1. **Real sources only.** Every URL must be one you actually opened, or a stable well-known entry point you could not open — in which case `verified: false` and the reason in `caveat`. No guessed URLs, no "probably exists".
2. **No invented metadata.** If you do not know the license, cadence, or resolution, write `"unknown"` or `null`. Guessing is the worst failure in this project.
3. **No numbers.** Do not state population, GDP, or any measurement unless the page explicitly shows it and you quote it with the year. You are mapping supply, not levels.
4. **Primary producers first.** Statistical offices, IOs, agencies, operators, satellite providers. Aggregators are useful delivery paths but must not be the only entry for a dataset.
5. **Definitions matter.** "Access to electricity" (connection vs consumption vs reliability), "unemployment", "homeless", "casualty" are different indicators. Say which one you mean.
6. **Timebox.** 25-40 minutes. 6-12 good sources beats 40 shallow ones. If the domain is thin, produce 3-5 excellent rows and say so loudly.
7. **No access bypass.** No paywalls, logins, geo-blocks, scraped personal data, or prohibited scraping. Public, documented, or clearly licensed access only.
8. **Append-only.** Never modify another unit's files. If you find a defect in another unit, note it in your `researcher_note` — do not edit it.

## How to research efficiently

- Start with the producer's own portal, not a search engine: World Bank, UN DESA, WHO, UNESCO, FAO, IEA, Ember, IRENA, IAEA, USGS, NASA, ESA/Copernicus, etc.
- Use a search engine only to locate the canonical page, then open the canonical page.
- Prefer pages that state coverage, method, update cadence and license explicitly. Those are the fields that matter.
- For each source, ask: who produced it, from what measurements, at what spatial/temporal resolution, how often, under what license, and what does it miss?
- Batch your searches; do not open 40 tabs. 6-12 sources, each verified once.

## Completion check before you write

- [ ] JSON parses and matches the schema.
- [ ] Every source has a non-empty `known_gaps`, `quality_grade`, `verified`, `confidence`.
- [ ] At least one open machine-readable access path if one exists; otherwise a gap row explaining why.
- [ ] `researcher_note` ends with "What I would check next:".
- [ ] You can defend every row: URL, publisher, why this resolution/cadence.
- [ ] If you found fewer than 6 sources, the note explains why the domain is thin.

Write the files, then reply with one line: `UNIT <ID>: <N> sources, <thin|complete>, blocker: <none|...>`. Do not paste the whole JSON into your reply.