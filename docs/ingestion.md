# Ingestion boundary — 2026-12-06

Implemented in core/ingestion.py. Run: python3 -m unittest discover -s core -v

Verification: in a local isolated runtime, 9 new ingestion tests and 8 existing admission tests passed. Git blob hashes of both newly committed files match the tested files. The local copies of admission.py and test_admission.py also matched their previously recorded repository blob hashes.

## Contract
A caller supplies a dataset/endpoint/workload scope, trusted review metadata, a fetch(limit) callback, a validate(bytes) callback that raises on failure, and a private RawStore. Scope mismatch or admission denial prevents the transport callback from running. Empty, oversized or malformed payloads are not stored. Publication review is separate from ingestion.

Raw blobs are addressed by SHA-256, staged in a temporary file and installed without overwriting existing blobs via a hard link on the same filesystem. Reads check content integrity. The filesystem is assumed to be trusted and supports hard links. This is application-level write-once behavior, not tamper-proof storage.

## Not implemented yet
- Actual HTTP transport, streaming byte cap enforcement during transfer, endpoint binding/allowlist, redirect and DNS/SSRF policy, retries, quotas and scheduling.
- Authenticated review storage and evidence verification. Caller-supplied reviews must not be accepted from untrusted input.
- Persisted snapshot metadata, atomic database transaction, canonical normalization and publication enforcement.
- Confidentiality policy and filesystem access controls, retention, recovery and GC. Store outside the public web root. No data has been fetched by the new runner.
- Validator callback must raise on invalid payload; the prototype trusts the callback.

## First integration candidate
World Bank WDI annual population (SP.POP.TOTL), source=2. Official API documentation supports date ranges, JSON and pagination:
- https://datahelpdesk.worldbank.org/knowledgebase/articles/889392
- https://datahelpdesk.worldbank.org/knowledgebase/articles/898581
- https://www.worldbank.org/ext/en/legal/terms-conditions/datasets

General dataset terms provide free access and default CC BY 4.0 with additional terms and third-party exceptions. Exact series rights, attribution and intended workload still require review. An exploratory web read of https://api.worldbank.org/v2/country/ESP/indicator/SP.POP.TOTL?format=json&date=2020:2022&source=2 was inaccessible through the web retrieval tool; this is not evidence that the endpoint itself is down. No real response or production approval recorded.

Next: bounded HTTP transport and an annual WDI parser preserving all years/nulls, explicit entity mapping and pagination completeness. Coordinate with Dot rather than redoing its catalogue research.
