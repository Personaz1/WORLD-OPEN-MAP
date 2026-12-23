# Federal Register: one official-document metadata adapter

Refs #19. Tested on main `82afc220cabbace2f6d117e9b2c168426798f0b9`. This is a bounded US metadata example, not bulk ingestion or legal advice. The source is useful for grounding how official statistical definitions change. The example is an OMB **Notice**, not a rule. The API rendition is unofficial; the [GovInfo edition](https://www.govinfo.gov/app/details/FR-2024-03-29/2024-06469) independently corroborates the document number, title, type and 2024-03-29 gazette date. There is no assumed UTC publication instant or derived effective date.

[Federal Register API documentation](https://www.federalregister.gov/developers/documentation/api/v1) says no key is required. Two bounded requests returned HTTP 200 without credentials; no SLA or numeric quota was established. GPO's [public-domain and copyright notice](https://www.govinfo.gov/about) describes US government works separately from third-party matter. Review covers just five factual fields and the official OMB title, not abstracts, document bodies, contact details or third-party material. Cite Office of Management and Budget, Federal Register vol. 89, p. 22182 (2024). The fixed, reviewed ID and exact tuple reject drift and intentionally do not generalize to other documents.

Five steps: (1) check endpoint, facts and reuse scope; (2) add manifest and reviewed parser; (3) discover via core and pass a bounded, URL-pinned HTTPS fetch and scoped review to the native runtime; (4) validate hash after RawStore round-trip and open the core SQLite evidence index with publication-gated records; (5) execute the native CLI just before and at receipt. No new registry, validator, store or compiler. SDK entrypoint loading, transport and rights review remain explicit contributor responsibilities. One same-repository branch, not an external fork.

```sh
P=adapters/us_federal_register_notice
W=$(mktemp -d)
python3 "$P/live.py" "$W/state"
python3 -m unittest discover -s "$P" -v
python3 -m unittest discover -s core -q
```

Actual run: HTTP 200, 316 bytes, same SHA-256 on both requests and in stored evidence; retrieved after body read. CLI returned zero before retrieval and one at retrieval. See live-result.json. Two adapter tests (six rejected mutations) and 147 core tests passed. The review is a dated example subject to the SDK's normal expiration; independently renew a stale review, never backdate it. Revert this directory-only commit to roll back. No merge or deployment.
