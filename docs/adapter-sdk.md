# Adapter SDK (prototype)

An independent contributor adds a directory under an adapter collection root, named after its stable source ID. Each directory contains manifest.json and adapter.py. Discovery reads manifests without importing code.

Manifest fields: version (1), source_id (lowercase ASCII identifier matching directory), url (HTTPS source), publisher, terms_url (HTTPS), entrypoint (adapter.py:parse).

The parse(raw: bytes) function yields dictionaries containing kind, payload, tags, published_at. The SDK supplies provenance, validates typed payloads, and bounds input size and record count. See core/test_adapter_sdk.py for a synthetic end-to-end example.

Discovery is not admission. URLs and rights claims need independent review; code must be reviewed before execution. The SDK is not a sandbox and does not provide transport, persistence or automatic loading yet. No source-specific changes to core should be required.

## Runtime capture time
Use run_adapter with no retrieved_at for live acquisition: the runtime captures UTC time after fetch returns and before parsing. Supply retrieved_at only for replay of an already captured artifact with known provenance. An injected clock is supported for deterministic tests; do not combine it with a replay timestamp. Transport and review remain trusted caller responsibilities.
