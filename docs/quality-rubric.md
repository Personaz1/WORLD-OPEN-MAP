# Quality rubric — how to grade a source

**Version 1.0 · 5 December 2026**
The A–D grade in the registry is a **summary** of provenance, method, openness and freshness. It is the researcher's judgment, not the publisher's certification. The purpose is triage: to help a reader decide how much a source can carry, and where to look next. It is not a score that can be added, averaged or compared across unrelated questions.

---

## 1. What a grade is for

A source is not "good" or "bad" in the abstract. It is good or bad **for a question**. A high-quality census is useless if you need daily flows; a real-time satellite feed is useless if you need a historical baseline. The grade summarizes the source's general standing; the fields (spatial level, temporal frequency, method, coverage, gaps) carry the question-specific detail.

The grade should be assigned after reading the source's own description of coverage, method, updates and terms — not from the brand name alone.

---

## 2. The four grades

### A — Official authority / intergovernmental standard
- Producer: national statistical office, UN system agency, IGO standard-setter, or a equivalent official body.
- Method: direct measurement (census, register, sensor) or a documented, widely used methodology.
- Updates: regular, with a known cadence and a reasonable lag.
- Access: open, machine-readable where possible, no unjustified registration.
- Use when: you need a benchmark, a cross-country comparison, or a defensible baseline.

**Careful:** A does not mean "no gaps". Official statistics can be late, sparse or definitionally narrow. Record the gaps.

### B — IGO / academic consortium / established producer with sound method
- Producer: a multilateral or academic consortium with a documented method.
- Method: sound, often modeled or harmonized; may aggregate national data.
- Updates: regular or event-driven; may lag.
- Access: usually open, sometimes with registration or rate limits.
- Use when: you need comparability, coverage or a synthesis, and you understand the harmonization.

**Careful:** B is the most common grade for global datasets. Harmonization is a method gain and a loss: it makes comparison possible and can smooth exactly the variation you care about.

### C — NGO / research / commercial / community source with usable method
- Producer: a specialized organization, research group, commercial provider or community.
- Method: often good, sometimes proprietary or estimated; may be a single product.
- Updates: variable; may be one-off or frequently refreshed.
- Access: varies; may be free with attribution, freemium, or paid.
- Use when: the domain is specialized, the official source is absent, or the commercial source has a unique measurement (e.g. a proprietary sensor) that is described well.

**Careful:** Commercial does not mean bad, and nonprofit does not mean unbiased. Check the method, the funding, the version and the known gaps.

### D — Crowd / one-off / legacy / unverifiable
- Producer: volunteers, a one-off publication, an archived system, or an entry point that could not be verified.
- Method: unknown, unmanaged, or no maintenance.
- Updates: none or irregular.
- Access: variable.
- Use when: it is the only trace of something, or as a lead to a better source. Never as the sole basis for a quantitative claim without corroboration.

**Careful:** D is not "fake". It is "do not build a decision on this alone". Record what it does offer.

---

## 3. The five independent scales

Grade is a summary; the five scales are the actual evidence.

### 3.1 Provenance
1. State statistical authority / official regulator.
2. Intergovernmental organization / standard-setter.
3. Academic consortium / peer-reviewed research.
4. Specialist NGO / commercial provider with a documented product.
5. Crowd / community / one-off / unknown.

Record the actual producer, not the host. A World Bank API is not the producer if the data come from a national statistics office; the chain matters.

### 3.2 Method
1. Direct measurement: census, register, full sensor network, administrative record.
2. Survey: representative sample with documented sampling and weighting.
3. Model: interpolation, nowcast, statistical or machine-learning model, with documented inputs and validation.
4. Proxy: an indirect indicator standing in for the target (e.g. night lights for economic activity).
5. Expert estimate / judgment / unknown.

A model can be better than a sparse direct measurement for a specific question. The point is to know which you are using.

### 3.3 Coverage
- Share of the target population/territory covered, with the denominator.
- For global products: which countries/regions, which settlements, which grid cells.
- For surveys: sample size, design, response rate, representativeness.
- For remote sensing: spatial extent, resolution, revisit, cloud/season coverage.

A number without a denominator is not coverage. "Global" is a claim; "190 of 217 economies" is a fact.

### 3.4 Freshness
- Age of the last observation relative to the normal cycle for that indicator.
- Production cycle, publication lag and refresh cadence are different.
- A 2024 census is fresh for a 2025 question about structure, stale for flows.
- A real-time feed can be stale at the tail (latency) even when it is live.

Record the lag in words and, where known, as an approximate number of months.

### 3.5 Stability
- How often the method, definitions and benchmarks change.
- Revisions are normal, but a source that redefines its series every year makes comparison hard.
- Versioned APIs, archived vintages and clear changelogs increase stability.
- A single unrevised dataset can be stable and stale; both matter.

---

## 4. Decision procedure

1. **Read the source's own metadata**: producer, coverage, method, update cycle, license, access.
2. **Check the entry point actually opens and matches the description.** If not, `verified: false` and lower the confidence.
3. **Assign the five scales** using the anchors above.
4. **Summarize to A–D** with the following rough logic:
   - A: provenance 1–2, method 1–2, coverage broad or explicitly scoped, freshness appropriate, stability good, access open.
   - B: provenance 2–3, method 1–3, coverage good, freshness adequate, stability fair, access good.
   - C: provenance 3–5, method 2–4, coverage variable, freshness variable, stability fair/poor, access variable.
   - D: provenance 4–5 with no management, method 4–5, coverage/unknown, freshness poor, access unknown.
5. **Add a caveat** where the summary hides the important limitation.
6. **Set confidence** separately: high (verified, consistent, specific), medium (verified but partial/definitional), low (unverified/inferred/conflicting).

The rough logic is a guide, not a formula. A narrow, direct, official source can be A for its question even if coverage is small. A broad model with a clear method and documentation can be B even if it is not a primary measurement.

---

## 5. Common misuses

- **Brand = quality.** "World Bank" or "UN" does not make every dataset A; the specific producer, method and coverage matter.
- **Access = quality.** Open and free does not mean accurate or complete. Closed does not mean wrong.
- **Freshness = quality.** A current model can be worse than an old census for a structural question.
- **Coverage = completeness.** A global product can cover every country and still miss informal or conflict-affected populations.
- **Grade as a single score.** Averaging A/B/C across a domain hides that one source is a census and another is a blog post.
- **Aggregator = source.** A dashboard is a delivery surface; find the upstream.
- **No citation of version.** "2024" is not enough if the series is revised; record the edition/vintage where possible.
- **Grade inflation under time pressure.** A thin unit should say thin. Padding with low-quality rows to reach a minimum is worse than an honest 3.

---

## 6. Worked examples

**World Population Prospects 2024 (A).** Official UN producer; demographic and statistical method; country/area coverage; annual 5-year age-sex estimates with revisions; open portal/API/bulk. Gaps: no universal subnational detail; estimates where registration is sparse; projections uncertain after 2050; harmonization is WPP's own. Grade A for global population totals; the caveat matters for subnational or projection uses.

**A national statistics office labour force survey (A/B).** Official producer, probability sample, documented questionnaire; coverage limited to the survey's reference population and season; lag of weeks to months. If the survey is nationally representative and published on schedule, A for that indicator; if it is a pilot with no sampling design, B or C. The grade is indicator-specific, not institution-wide.

**OpenStreetMap (B/C, use-case dependent).** Community-produced geographic data with broad coverage in places, uneven in others; strong for roads/pools in some regions, weaker for completeness and attributes elsewhere. Grade B for road/place geometry where editing is active; C or D for authoritative boundaries or precise attributes. The source's own completeness notes and a local validation should drive the grade.

**A commercial satellite data provider (B/C).** Documented sensor, processing and licensing; coverage and revisit vary by product; access may be paid or freemium. Grade B for a well-documented product with validation, C if the method is opaque or the coverage is limited. Do not confuse the provider's marketing with a validated accuracy statement.

**A crowd-sourced incident feed (C/D).** Fast, wide, but underreported and definitionally loose. Useful for leads and event detection; not a basis for casualty counts without corroboration. Grade C for event presence, D for severity/casualty estimates.

---

## 7. Calibration and audit

- **Second wave** targets weak rows, unverified URLs, low confidence and explicit contradictions. The question is specific: resolve the missing evidence or the reconciliation, not "research more".
- **Spot audit**: a sample of graded sources is re-read by another researcher; disagreements are discussed against the rubric, not averaged away.
- **Record disagreements** in the unit's `contradictions` or a note. A rubric that never disagrees is being applied loosely.
- **Version the rubric.** If a field's meaning changes, re-grade affected rows or state the change before the change is made.

The rubric is a shared language, not an oracle. Its value is that two researchers can disagree about a grade and still agree on the evidence.