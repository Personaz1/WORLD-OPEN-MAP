# Civilization OS — Development plan
Version 2.3 | 2026-12-22

## Mission and authority
Build an open, model-independent evidence infrastructure for human civilization, expanded by independent agents and people. The atlas is a consumer, not the core. This plan supersedes the product priorities and completion criteria of the original atlas SPEC.md; its existing data and atlas requirements remain applicable to that subsystem. Preserve working code. No paid services, public visibility changes or destructive migrations without owner approval.

## Ownership boundary
Core maintainers implement the protocol, adapter SDK, validation, registry, context compiler and query interface. Independent contributors own source discovery, rights research, source-specific adapters and maintenance. Reference fixtures establish extensibility; source counts are not core completion criteria. A new source must not require changes to core code.

## Execution rules
Use scoped branches from main and submit reviewed PRs to main. One scoped PR per task, with acceptance criteria, actual test output, limitations and rollback path. Status is proposed / in progress / blocked / verified; only reproducible evidence permits verified. Maintain a task ledger with owner, dependencies and PR. Prefer existing standards and deterministic code. Do not equate catalogue entries with live connectors. No synthetic data presented as observations.

## P0 — Establish a verified baseline (first)
- P0.1 Inventory branch differences, dependencies and existing tests; identify regressions before changes.
- P0.2 Execute core tests and atlas smoke tests; record exact revision, environment, commands and failures.
- P0.3 Add least-privilege CI for offline tests, schema validation and fixture checks. No secrets or live network access in untrusted PR jobs.
Exit: reproducible baseline and passing required checks, or explicit blockers. Current status: core baseline verified (125 tests, run 51189765726); browser smoke remains blocked in contributor environment, schema-specific CI incomplete.

## P1 — Evidence contract
- P1.1 Audit canonical.sql, admission, ingestion and evidence_context; retain one authoritative storage model and a versioned exchange projection.
- P1.2 Define JSON Schema and typed payloads for observation, official document, reported claim and event; distinguish claims from verified observations.
- P1.3 Define stable source/entity IDs, units, event/publication/retrieval times, revisions, missingness, uncertainty, license and provenance; assess PROV, DCAT, SDMX and existing identifiers before inventing formats.
- P1.4 Add compatibility, malformed-input, temporal leakage and provenance tests.
Exit: deterministic validated records and round-trip fixtures; versioning and migration policy documented.

## P2 — Reference integrations
- P2.1 Connect existing source registry and admission checks to the evidence layer; distinguish discovered, admitted, fetched and validated sources.
- P2.2 Verify one statistical API (candidate WDI), one official document feed (candidate EUR-Lex), one news metadata feed (candidate GDELT). Candidates require access/rights checks; substitute if blocked.
- P2.3 Implement bounded fetch, retry/rate limits, immutable raw hashes, incremental refresh, revision tracking, explicit errors and offline fixtures. Store only permitted content.
- P2.4 Independently compare sample records with primary sources.
Exit: a reusable adapter interface and heterogeneous reference fixtures reproducible end-to-end, with provenance and tests. Independent contributors own live source integrations. Existing atlas cache adapter is offline-only until live retrieval is verified.

## P3 — Context compiler
- P3.1 Add entity/time/domain filtering, source diversity, contradiction and gap reporting; preserve evidence IDs.
- P3.2 Implement token-aware budgeting with a documented fallback, deterministic ranking baseline and optional semantic retrieval.
- P3.3 Test prompt injection isolation, cutoff leakage, duplicate syndication and citation integrity.
- P3.4 Compare raw retrieval vs compiled context on a preregistered real-world question set under matched model and token budgets; report accuracy, citation support, latency, cost and failures.
Exit: reproducible comparison, not an assumed quality improvement.

## P4 — Distributed contribution pilot (parallel with P1–P3)
- P4.1 Maintain AGENTS.md, autoresearch skill, PR template, source adapter example and task ledger.
- P4.2 Machine-check source manifests, schema, fixtures, duplicate IDs and required tests; human review handles rights and semantic correctness.
- P4.3 Run an independent agent contribution from task selection through reviewed PR, without maintainer implementing it on the agent's behalf.
- P4.4 Measure reviewer time, rejected submissions and reproducibility; fix bottlenecks.
Exit: one independently completed contribution and reproducible acceptance process.

## P5 — Public alpha
- Demonstrate an independently authored adapter accepted without changing core; no minimum source count.
- Publish setup, contribution guide, limitations, licensing and security policy; audit repository history for secrets and restricted data.
- Repository visibility is already public; owner approves alpha release separately. Tag a reproducible release; invite contributors with the documented agent prompt.
Exit: P0–P4 gates met, owner approval, public release and working contribution path. No fixed calendar promise.

## P6 — Scale and applications
- Expand registry coverage and integrations in reviewed batches; monitor freshness, failure rate, provenance completeness and maintenance cost.
- Expose stable local CLI/API; evaluate MCP as an optional access interface, not the evidence schema.
- Connect atlas to canonical evidence without breaking existing views.
- Add event monitoring and registered forecasts with resolution rules and baselines; compare alternative decisions as counterfactuals, not observed facts.
- Evaluate collective agent analysis independently of the data layer. Agent OS integration optional; simulated AI civilization out of scope.
Exit: measured reliability and utility at each scale increment; no arbitrary claim of completeness.

## Priority order and release metrics
Critical path P0 -> P1 -> P2 -> P3 -> P5; P4 starts early and gates P5. P6 follows alpha. Track verified live integrations, passing checks, provenance completeness, refresh failures, context citation accuracy, cost per task, reviewer time and independent accepted PRs. Publish actual values, not invented scores. Reassess targets after baseline. Next: implement the adapter SDK and automated contribution acceptance boundary; P4.3 same-repository pilot completed in PR #11, external fork and reviewer metrics pending.
