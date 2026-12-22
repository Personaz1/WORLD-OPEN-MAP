---
name: autoresearch
description: Integrate or audit one real-world evidence source.
---
# Contribution loop
1. Read AGENTS.md, docs/evidence-context.md, core/evidence_context.py, core/atlas_context.py and core/admission.py. Check open issues and PRs.
2. Select one source or reproducible defect. Record acceptance criteria and failure conditions before implementation.
3. Inspect publisher documentation and terms. Record endpoint, schema, version, units, entity namespace, cadence, limits and redistribution status. If unclear, stop before live ingestion.
4. Implement a minimal deterministic adapter. Include permitted fixtures and tests for malformed inputs, missing values, timestamps, duplicates and provenance.
5. Run tests; record exact commands and observed results. Verify live retrieval under admission policy or label offline-only. Compare independently with upstream evidence.
6. Review for secrets, private data, copyright and unsafe network access. Submit one PR only if authorized; otherwise return a patch. Never merge. Preserve reproducible negative results.
