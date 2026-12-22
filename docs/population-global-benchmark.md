# Global population retrospective benchmark

Executed on 2026-12-08 against the pinned population reference archive. Reproduce from repository root: `node atlas/evaluate-population-global.mjs > report.json`.

217 publisher economies (aggregates excluded). Cutoffs 1985–2015, training 5 years, horizons 1–5. Default descriptive preference policy: minimum 10 paired observations, absolute skill margin 0.05.

| Horizon | Compound | Persistence | Abstain |
|---|---:|---:|---:|
|1|207|3|7|
|2|202|7|8|
|3|196|16|5|
|4|193|22|2|
|5|188|25|4|

Single retrospective vintage, overlapping windows, missing original observation-status flags. No independent or prospective validation. Model preference is descriptive, not a deployment rule. Archive SHA-256: `f6c1176b6f60eb7eed1a7e38c3afeca4b02c928e8b0055a769477d40d2df3a48`.
