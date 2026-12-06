# Canonical core — Phase 1 prototype

2026-12-06. Python standard library and SQLite; no server or paid services required.

Run from repository root:

    python3 -m unittest discover -s core -v

Verification: 17 synthetic fixture tests actually executed in an isolated Python/SQLite environment; 17 passed. The four committed SQL/Python blobs were read back and matched the local git hash-object results.

## Model
- Internal entity identity is independent of names, boundaries and external codes.
- Entity identifiers have namespaces and validity intervals. Geometry/name versions carry evidence references.
- Datasets and versioned indicator definitions identify units and semantics.
- Snapshots identify retrieval time, upstream URL and content checksum.
- Observations retain periods, publication time, method and revisions. Missing data requires a reason; zero is a value.
- Observation and snapshot dataset IDs must match.

This is an offline relational contract, not the final spatial database. Timestamp syntax, finite numeric type validation, overlap/conflict rules for identifiers and geometry, and immutable snapshot enforcement still require application-level checks or additional constraints. No actual observations were imported. Ancient/BCE chronology and nonnumeric indicators remain design tasks.

## Admission
The evaluator returns separate ingestion and public distribution decisions, with blockers. It requires dataset/endpoint/workload/reviewer scope, dated HTTPS evidence references for data access, free workload, no possible billing and ingestion permission. Public distribution also requires explicit redistribution and attribution review. Default freshness window is 30 days, a provisional engineering choice, not a publisher requirement.

The evaluator checks review metadata only: it does not fetch evidence, authenticate reviewers, independently verify legal claims, bind evidence cryptographically to artifacts or enforce decisions on actual connectors yet. Synthetic positive fixtures are not real-source approvals. All actual candidates remain unapproved by this module.

## Next
Define immutable evidence artifacts and schema; add trusted review storage and enforce admission in the ingestion runner. Map Dot contracts to candidate records after the research PR arrives. Add one real approved historical series and compare renderers with representative fixtures. Retain the existing atlas until the replacement passes smoke tests.
