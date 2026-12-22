# Evidence context prototype

Development branch based on intelligence-engine at e1d8ef9. Existing canonical SQL, admission, ingestion and advisor modules remain intact. The new envelope is a context projection, not a replacement database.

Run from repository root:

```sh
python3 -m unittest discover -s core -v
python3 core/atlas_context.py data/wb.json --country ESP --available-at 2026-12-22T00:00:00Z --as-of 2026-12-22T23:59:59Z --question 'What indicators are available for Spain?'
```

The availability timestamp in this example is a conservative caller-supplied demonstration cutoff, not an independently verified historical publication date. Do not use it as historical backtest evidence. The adapter rejects availability earlier than the cache's reported fetch timestamp, but that lower bound is not independent proof of when the cache was available. Output is bounded UTF-8 JSON, not a model response. The cache hash identifies the derived artifact, not the upstream API response. Missing entries are omitted, not converted to zero. No network or paid inference is invoked.

Status: 125 core tests passed in [GitHub Actions](https://github.com/Personaz1/WORLD-OPEN-MAP/actions/runs/51189765726). An independent contributor performed a bounded live WDI comparison; it is not a production connector. No publication permission inferred. The context compiler currently ranks by tag overlap and retrieval time, not semantic relevance; byte budget is not token budget. Next: integrate source registry and admitted snapshots, add official document and news metadata adapters, and compare context quality on a real task. Do not publish raw third-party content without rights review.

See the [independent cache verification](../research/dot-evidence/README.md) for a real WDI comparison, a cutoff regression and the contribution pilot.
