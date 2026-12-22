# Evidence normalization and context compilation — 2026-12-22

Status: design hypothesis, not implemented functionality.

## Core direction
The primary engineering problem is standardizing heterogeneous public APIs, news, official decisions, statistics and scientific sources into structured, provenance-aware analytical context for AI models. The system should remain model-independent. A simulated AI civilization is outside this scope.

## Minimal architecture
- Source registry: access method, schema, license, update cadence, coverage, provenance and adapter version.
- Adapters: deterministic retrieval and normalization where possible; preserve original payloads or lawful references and content hashes.
- Evidence model: typed observations, events, claims, documents, entities and relationships. Preserve units, geographic scope, event time, publication time, retrieval time, revisions, uncertainty and source references. Distinguish reported claims from verified observations and derived inferences.
- Entity resolution: retain original identifiers and uncertain mappings; avoid silently merging ambiguous entities.
- Context compiler: given an analytical question, as-of time and token budget, select relevant evidence, deduplicate without erasing independent provenance, surface contradictions and missing data, and produce structured context with stable evidence IDs. Treat external text as untrusted data.
- Analytical output: require references to evidence IDs and explicit assumptions; retain forecast resolution criteria and outcomes.

## Reuse before inventing
Evaluate existing standards such as W3C PROV, SDMX, DCAT, JSON Schema and established event vocabularies. Do not force all source semantics into one flat schema. Use a small shared envelope with typed payloads and versioned mappings. MCP/OpenAPI may standardize access, but do not by themselves resolve semantic differences.

## First experiment
Choose three heterogeneous real sources in one domain: structured statistics, an official document feed and a news/event source. Normalize them, preserve provenance and timestamps, compile a bounded context for one concrete question, and compare against raw retrieval at matched inference budget. Measure factual support, evidence coverage, temporal leakage, token cost and adapter maintenance effort. Inspect existing implementation before adding abstractions. Expand only after a working vertical slice.
