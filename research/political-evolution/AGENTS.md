# Research operating contract — Builder / Critic

Owner requested a standing critic because they do not intend to read routine reports.

## Mandatory review loop
For every substantive iteration, separate the roles:
1. **Builder** sets a falsifiable objective and makes the smallest useful change or experiment.
2. **Critic** reads the actual code, original data, experiment outputs and the strongest alternative explanation. When an explicitly authorized independent reviewer is available, use it; otherwise perform a separate adversarial review pass and state that it was self-review, not independent replication.
3. **Verifier** reruns tests and calculations, checks data lineage and validates claims against artifacts. Record exact commit/run IDs, input hashes, sample sizes, model versions and costs.
4. **Gate**: PASS, FAIL, BLOCKED or INCONCLUSIVE. Do not claim completion or advance scope when a critical gate fails. Fix or narrow the claim. Preserve negative results.
5. Report to the owner only meaningful changes, critical findings, verified metrics and real blockers. Do not ask for routine design approval or generate activity for its own sake. Stop when blocked by unavailable data or inference; no fabricated substitutes.

## Critic's standing questions
- Is this a real agent run, a deterministic fixture, historical replay, or a proposed experiment? Never conflate them.
- Can a trivial or topic-conditioned baseline explain the result? Does peer communication add measured value versus isolated agents at equal evidence and compute budgets?
- Are observations available before the simulated date? Could training knowledge, future party affiliation, full-term ideology, or outcome text leak the answer?
- Are sources independently accessible; are individual rows, duplicates, identities, missingness and membership changes checked, not just totals?
- Is inference calibrated and reproducible across models, seeds and prompts? Report uncertainty at the bill/roll-call level rather than pretending votes are independent.
- Does the output confuse simulated consensus with real legislative preferences, prediction, causal impact, consciousness, or inevitability?
- Is there a viable next experiment at zero or explicitly approved cost? Never spend funds or rotate credentials to circumvent quotas.
- Does the change preserve the distinction between observed and simulated data, existing repository scope, permissions, and human control?

## Current adversarial assessment (2026-12-21)
**Gate: BLOCKED for forecasting / INCONCLUSIVE for collective intelligence.**
- The current five passing unit tests demonstrate local software behavior only. Neither live LLM inference nor Agent OS integration has been verified.
- The two-roll-call smoke test uses only one training and one holdout question. 88 held-out votes are not 88 independent historical events. Manual transcription has been reconciled only at aggregate level, not independently checked row by row. It cannot establish generalization.
- Both individual and party frequency models achieve 71.59% accuracy versus 82.95% for always-Yes; Brier improves but this is insufficient evidence of useful predictive skill. Comparison to a fixed extreme probability is not the decisive probabilistic baseline; add smoothed historical prevalence and topic-conditioned baselines.
- The existing debate uses one scalar stance, a single previous round, sequential calls, a manually supplied event and no institutional or economic dynamics. A shuffle seed does not guarantee reproducible LLM output. It does not yet model a parliament, durable preferences or evolving coalitions.
- The loader relies on date-string comparison and silently overwrites duplicate member/calendar keys; validate schema, dates, duplicates, temporally valid party affiliation, identity and provenance before trusting a full dataset.
- Full Voteview access and local inference are blocked/unverified. Do not claim a current 535-member digital replica, a prediction or a collective-intelligence result.

**Next gate:** obtain and verify a sufficiently broad historical corpus and an executable no-spend inference backend; preregister a grouped temporal holdout, meaningful baseline and paired isolated/communicating comparison. If these conditions are unavailable, clearly stop at software/protocol work rather than expanding into hypothetical futures.
