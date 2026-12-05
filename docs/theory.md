# The world as a data registry: theory of WORLD-OPEN-MAP

**Version 1.0 · 5 December 2026**
Companion to `SPEC.md`. This document is the argument; the spec is the contract; the registry is the evidence.

---

## 1. The thesis

Most maps of the world are maps of values: population, GDP, temperature, infection rates. They answer "what is true here?" and they are usually right, within an error bar, about a snapshot.

This atlas maps a different object: **the supply of knowledge**. For every territory and every domain, it asks what open data exists, at what spatial and temporal resolution, under what license, produced by whom, and where it breaks. The value is not a number. The value is the ability to answer the second-order questions:

- What can be learned about this place, and what can only be guessed?
- Who produced this number, from what measurement, and with what lag?
- Is the absence of data a fact about the world or about the data system?
- If two sources disagree, is that a definition, a date, a method, or a real conflict?

A numbers map cannot answer those questions. A source bibliography can list sources but not their resolution, cadence or failure modes. The atlas sits between them: an inventory with the dimensions that make a source usable or unusable.

The core claim is asymmetric: **the world is not uniformly measured.** It is an island of dense observation around a few hundred statistical offices, agencies, satellites and networks, surrounded by an ocean of proxies, estimates and silence. That asymmetry is not random. It follows from infrastructure, income, politics, language and the history of who needed the data. Making it visible is more useful than smoothing it into a colorful dashboard.

---

## 2. Why the Civilization frame (and where it strains)

A 4X game frame gives four things a dashboard does not.

1. **Territory instead of a row.** A country is a stack of layers: demography, energy, cities, borders, connectivity. Each layer has its own measurement regime and its own failure modes. A row in a spreadsheet flattens that stack.
2. **Upgrades instead of fixed values.** Satellite → coarse model → survey → real time is a change in what can be known, not just a newer number. The atlas shows the upgrade path, not only the current state.
3. **Science instead of guesswork.** Method is a separate gain. Changing the definition of "access to electricity" (connection vs consumption vs reliability) is a methodological breakthrough, not a correction of a figure. The atlas separates indicator definition from source and from method.
4. **Conditions as mechanics.** Sanctions, closed borders, language, paywalls and statistical capacity are not noise; they are the mechanics that decide what a territory can know about itself. A dataset you cannot download is a territory under siege.

The frame also makes the **asymmetry explicit**: part of the world is well measured, part only indirectly, part not at all — and that is a political and infrastructural fact, not a natural one.

Where the frame strains: a game implies goals, competition and a win state. This atlas has none. It is a research instrument, not a game. The "eras" are a narrative device for the measurement ecosystem, not historical claims that data only existed in those decades. The "tech tree" is a set of quality upgrades, not a claim of inevitability. Used carefully, the frame is a vocabulary; used literally, it becomes a fantasy.

---

## 3. The data supply chain

Every number in the world is produced by a chain, not a source.

**Production (primary).** Someone measures: a census office, a hospital, a utility, a satellite, a sensor, a tax ledger, a mobile operator, a shipping manifest. Truth often lives here, behind a closed door, in a language, behind a paywall, or in a system that is retired.

**Aggregation (secondary).** An international organization, bank, academic consortium or commercial provider collects, harmonizes, models or republishes. Aggregators are the reason open data exists at global scale, and the source of most discrepancies: they change definitions, drop outliers, interpolate, revise, and lag.

**Delivery (tertiary).** An API, dashboard, data site, model or LLM wrapper exposes the data conveniently. Delivery surfaces hide provenance, version and vintage. An atlas entry without "where did this come from" is a blog post.

The atlas applies a **chain rule**: every source entry points at a producer and, where known, the upstream dataset or method. Aggregators are listed as delivery paths, not as the source of truth. A number without a chain is not evidence; it is a vibe.

This is why the registry records `publisher`, `method`, `access`, `license`, `update_lag` and `known_gaps` for every entry, and why the globe's measurement layer is sourced separately from the registry's supply layer. Mixing them would let a compiled index masquerade as a measurement.

---

## 4. Resolution is four axes, not one flag

"Country-level annual data" is not a resolution. It is four resolutions stacked.

### 4.1 Spatial

Global aggregate → region → country → admin-1 → admin-2 → city → ~1 km grid → ~100 m → ~30 m → point (sensor/station) → network (cables, grids, pipelines).

Coverage almost always falls from top to bottom: countries are measured, districts less, points almost never. A global gridded product is not a set of national measurements; it is a model constrained by them. The registry records the nominal level and the coverage denominator, because "country" can mean a de jure boundary, an administrative unit, a statistical region, or a grid cell's dominant land cover.

### 4.2 Temporal

Real time → hourly → daily → weekly → monthly → quarterly → annual → biennial → decadal → census/event → irregular.

There is a structural law here: the higher the spatial resolution, the lower the frequency. Not because of tooling, but because the cost of observation scales with area and the cost of updating scales with change. A daily 10 m land-cover product is a different economic object from an annual 30 m one. A country's monthly labor report and its decadal census are not competitors; they answer different questions.

The registry distinguishes **production cycle**, **publication lag** and **refresh cadence**. A dataset can be produced annually but published two years later; it can be refreshed continuously but only revised annually. "Annual" alone hides all three.

### 4.3 Definition

The same word means different things: "access to electricity" (connection vs consumption vs reliability), "unemployment" (IHL vs self-employment), "homeless", "casualty", "poor" (absolute vs relative, line vs multidimensional), "migrant" (birth vs residence vs citizenship).

Definition drift is the most common source of apparent conflict. Two numbers can differ because they measure different things, not because one is wrong. The atlas stores the definition next to the number and never reconciles sources silently. Where definitions differ, the correct output is a note, not a blend.

### 4.4 Uncertainty

Measurement with error (sensor, satellite), sampling error (survey), model structural error (interpolation, nowcast) and revision uncertainty (methodological revisions) are different kinds of uncertainty. They are not additive. A census is exact by definition but old; a satellite product is current but modeled; a survey is sampled but may be the only direct measurement.

The atlas does not collapse these into a single confidence number. It records method, vintage and grade separately, and lets the reader see the profile.

---

## 5. Openness is a scale, not a binary

A source is open to different degrees, and the degree determines what can be automated.

1. **Open by default** — CC0/CC-BY, no registration, bulk/API.
2. **Open with friction** — free but registration, API key, rate limits, ToS restrictions on resale.
3. **Open metadata, closed data** — schema and description exist, data do not.
4. **Machine-readable, restricted** — application, subscription, secure room.
5. **Human-readable only** — report, press release, presentation; no programmatic dataset.
6. **Closed** — none.

Levels 4–6 are not zeros. They are different kinds of dead end. Sometimes one fact is extractable from a report; never a dataset. The atlas records openness as a field, not a vibe, because the difference between 2 and 4 determines whether a pipeline can be built or only a manual research note.

Openness also has a legal layer: a public URL is not automatically a license to redistribute or index. The registry records terms where known and `unknown` where not. It does not bypass access controls.

---

## 6. Quality is five scales, not one score

A single quality score hides the things that matter. The registry uses five independent dimensions:

- **Provenance:** state statistical authority / international organization / NGO-research / commercial / crowd.
- **Method:** direct census or sensor / survey / model / expert estimate / administrative proxy.
- **Coverage:** share of territory or population covered, with the denominator.
- **Freshness:** age of the last observation relative to the normal cycle for that indicator.
- **Stability:** how often method and benchmarks change; revisions are normal, but must be visible.

A source with broad coverage and a bad method is not better than one with narrow coverage and honest error. A survey of 2,000 people in one city can be the best evidence for that city; a global model can be the only evidence for a country with no census. Coverage and quality are different axes.

The A–D grade in the registry is a **summary** of provenance, method, openness and freshness, explicitly labeled as the researcher's judgment, not the publisher's certification. It is useful for triage and visualization; it is not a substitute for the profile. The rubric in `docs/quality-rubric.md` makes the judgment reproducible.

---

## 7. Gaps are a taxonomy, and one of them is dangerous

Missing data is not a single thing. The atlas uses seven gap types:

1. **No data** — nobody measures it.
2. **No open access** — it exists but is paywalled or closed.
3. **Not machine-readable** — PDF, scan, photo only.
4. **Not fresh** — the last update is too old for the question.
5. **Definitional drift** — comparable only with strain.
6. **Geographic hole** — missing by regime, conflict or border.
7. **Systematic bias** — complete-looking data that looks in the wrong place.

Type 7 is the dangerous one because it is invisible. A dataset can have coverage, freshness and a clean methodology and still systematically miss informal settlements, unregistered births, homeless populations, subsistence production, internal migration, or people without connectivity. The data look complete; the map is wrong. The registry's `known_gaps` and `caveat` fields exist to make this visible, and the atlas's gap layer treats it as a first-class finding rather than a null.

A gap with no reason is a blank. A gap with a reason is a research target. The atlas prefers the second.

---

## 8. Two grammars: measurement and supply

The product has two visual grammars, and they must never be confused:

- **Measurement** — real values for real entities, drawn as bars or point density. Every bar carries source and year.
- **Supply** — whether an open source exists, at what resolution, cadence and license, drawn as density, rings and registry entries.

Mixing them in one color scale is the cardinal sin. The globe has a mode switch for this reason. A country can have a high measurement value and low supply (one good model), or low measurement and high supply (many open reports, no usable series). The two are different facts.

The availability count (how many of ten indicators exist for a country) is a **coverage count**, not a quality score and not a completeness index. It answers "how many of these specific open series are present", not "how well do we know this country".

---

## 9. Triangulation: four outputs, never a silent average

When sources disagree, the atlas records all four:

1. **Different definitions** — compare methods, not numbers.
2. **Different periods** — a date shift, not a conflict.
3. **Different methods** — census vs survey vs model vs administrative record.
4. **Genuine conflict** — then say so, with both, and the best reason to prefer one.

Averaging conflicting definitions produces a number that belongs to none of them. The registry's `contradictions` field exists for the fourth case and for explicit definitional conflicts; the second-wave research targets them specifically.

---

## 10. The atlas as a model: territory, layer, upgrade, era

The product's structure is a claim about how to think about data:

- **Territory** = a country or defined region (ISO-3 where possible; global/regional aggregates and special territories where relevant).
- **Layer** = a domain of measurement. The atlas uses 50 research units across 8 families, not a flat list of indicators.
- **Upgrade** = a change in resolution, freshness, openness or independence. Upgrades are shown as states, not as values.
- **Era** = a lens on the measurement ecosystem: enumeration, infrastructure, international statistics, space and computation, open and real-time, digital twin. Eras unlock layers and add a "science" card. They are not historical claims about when a single dataset was published.

The eras are a way to answer "what could the world know, and how, at this stage of instrumentation and openness?" They are also a UX device: a progression that makes the perspective of development visible rather than describing it in a paragraph.

The registry's 50 units are the atomic research tasks. They are deliberately disjoint: one unit = one domain angle = one output file. Overlap produces duplicate sources and disputed grades; disjointness produces a coverage report you can audit.

---

## 11. Data politics: who measures, who defines, who is invisible

Open data is not neutral data. The producers are not a random sample of humanity.

- **Who measures** is shaped by capacity, infrastructure, funding and political priority. Countries with statistical offices and donor support appear more often; countries in conflict or under sanctions appear less, not because nothing happens but because measurement is harder or suppressed.
- **Who defines** decides what counts. A border, a city, a household, a job, a death, a mine — each definition includes some people and excludes others. The registry records definitions because they are political as well as technical.
- **Who is invisible** is the systematic-bias gap: informal economies, undocumented migrants, homeless people, subsistence farmers, unconnected populations, populations in inaccessible areas. The data look complete; the omission is structural.
- **Who controls access** decides what can be automated. Open licenses, API keys, registration, paywalls and national restrictions are not formatting details; they determine whether a research question can be answered at scale.

The atlas is deliberately a map of supply, not a ranking of countries. A low coverage count is a fact about the data system, not a judgment about a country. The theory must be read that way, and the UI says it.

---

## 12. What this atlas cannot tell you

- It cannot tell you whether a number is true in the world. It can tell you where the number comes from, how it was produced, and what it misses.
- It cannot make closed data open, or fresh data fresh. It can show the gap and the closest alternative.
- It cannot resolve definitional disputes. It can expose them.
- It cannot claim completeness. The registry is a research artifact with a scope and a date; it grows.
- It cannot replace the primary producer. Every entry is a pointer with a chain, not a substitute for the dataset.
- It cannot turn a proxy into a measurement. A gridded population model is not a census; a satellite land-cover product is not a land-use survey.

The honest product is a map of what is open, measured and usable, and a clear account of where it is not.

---

## 13. How to use the atlas (research workflow)

1. **Start from a question, not a layer.** "What is the energy access gap in rural West Africa?" is a question; "energy" is a layer.
2. **Find the indicator definition first.** Decide what the question needs (connections vs consumption; incidence vs prevalence; stock vs flow).
3. **Trace the chain.** Producer → aggregator → delivery. Prefer the producer's own data; use aggregators for access and context; record the upstream.
4. **Check resolution and cadence against the question.** A global annual average may answer a regional question badly; a subnational survey may answer it better than a country model.
5. **Look for the gap type.** No data, closed, PDF-only, stale, definitional, geographic hole, or systematic bias. The type determines the next move.
6. **Triangulate.** If two sources disagree, classify the disagreement before choosing.
7. **Record the caveat.** What does this source miss that my question depends on?
8. **Update, don't overwrite.** Data revisions are information. The registry records vintage; the app shows year.

The atlas is designed to support that loop, not to replace it. Its value is in making the loop's first three steps fast and its fourth and fifth visible.

---

## 14. The one-sentence version

The world is not a set of numbers; it is a set of measurement systems with different ranges, resolutions, lags and blind spots — and the most useful map is the one that shows the systems, not just the numbers.