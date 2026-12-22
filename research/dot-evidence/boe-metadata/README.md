# Spain BOE statutory document metadata pilot

Refs #15. Research adapter, not production admission. Verified against `12fc4b3c94e00990f35af456611922be8b5f0ded`, including the existing opt-in typed `official_document` validator. No core, renderer or CI changes.

- **Source:** Agencia Estatal Boletín Oficial del Estado (AEBOE), Spain; this is one national law, not a coverage claim. [API documentation](https://www.boe.es/datosabiertos/api/api.php?lang=es) and [consolidation FAQ](https://www.boe.es/datosabiertos/faq/consolidada.php?lang=es). GET `/datosabiertos/api/legislacion-consolidada/id/{id}/metadatos` with `Accept: application/xml`, no query pagination for the by-ID resource. HTTP 200, body status 200, 1,257 exact bytes; no key, account or charge for the tested requests. The live example is pinned to one identifier; timeouts and byte caps are pilot controls, not publisher guarantees. No quantitative quota or update SLA verified. BOE reports a consolidation metadata update, not a known schedule or effective legal change.
- **Original cross-check:** BOE's [original gazette record](https://www.boe.es/diario_boe/txt.php?id=BOE-A-2015-10565), HTTP 200 (476,071 bytes), independently parsed for the ELI original expression and work metadata. Same publisher, different representations. ID, act date 2015-10-01 and gazette publication 2015-10-02 agree. BOE reports entry into force 2016-10-02; the original page also displays that date in its analysis section. This is not a determination that every provision took effect on that day, or a claim about current applicability. The retriever requested the original HTML to cross-check metadata but did not bundle it.
- **Time and provenance:** Keep BOE's exact `fecha_actualizacion` (`20261221T075407Z`), original publication day, entry into force as reported, and local receipt separate. `published_at` is null in the proof envelope: no publication instant for these consolidated metadata bytes has been established. The compiler yields zero just before the actual API capture and one at the capture. This does not imply the gazette was unavailable historically. ELI work ID and BOE document ID are not content version hashes; retain the raw response hash.
- **Reuse:** Fuente de los datos: [Agencia Estatal Boletín Oficial del Estado](https://www.boe.es). [BOE reuse conditions](https://www.boe.es/informacion/aviso_legal/index.php): cite and link the source, retain update and reuse metadata, do not misrepresent or imply endorsement. The raw fixture contains one public metadata record only, no full law, names of individuals or tokens. The accompanying projection is project-generated and not legal advice. Review each other resource separately.

From the repo root:

```sh
python3 research/dot-evidence/boe-metadata/check.py
python3 -m unittest discover -s research/dot-evidence/boe-metadata -v
# One bounded API request and one bounded original-gazette request:
python3 research/dot-evidence/boe-metadata/check.py --live
```

Offline replay authenticates the fixture bytes against the recorded hash; the original-gazette check is freshly repeated only in live mode, not by reading the saved projection. Negative tests reject wrong IDs, duplicate or invalid input, DTDs and receipts that do not match. Production gaps: rate-limit handling, independent reviewer, legal-version semantics for individual provisions and broader coverage. Revert this directory's research commit to roll back.
