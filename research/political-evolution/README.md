# Political Evolution Engine — experimental pilot

Research question: can a population of evidence-conditioned agents reproduce the evolution of legislative opinions and coalition structure better than non-agent statistical baselines? This is a scenario laboratory, not an inevitable-future predictor or a system for political persuasion.

## Research quality gate
See [AGENTS.md](AGENTS.md) for the mandatory Builder / Critic / Verifier loop and the current adversarial assessment. Current status: **BLOCKED for forecasting / INCONCLUSIVE for collective intelligence**. No autonomous critic process or independent reproduction has yet run.

## Current implementation
- Voteview CSV loader joins members, individual votes and roll-call dates by Congress, chamber and identifiers. Nonbinary/absent votes are excluded; codes 1–3 and 4–6 include paired and announced votes, so this is not an official passage tally.
- Frozen historical party and member baselines, with accuracy, Brier score and log loss. These are deliberately weak, topic-agnostic baselines, not a validated forecast.
- Synchronous debate rounds with structured stance and reason, deterministic shuffle seed, bounded 2–24 agents and 1–10 rounds. The next round sees the previous round only. Local Ollama-compatible inference on loopback; no paid API or external actions.
- Five unit tests with explicitly synthetic fixtures, executed successfully against the exact committed blob versions. A two-roll-call historical smoke test has now been completed; no full benchmark or actual LLM run has been completed.

## Run
Download member ideology, members' votes and congressional votes CSVs for the same chamber and Congress from https://voteview.com/data. Keep the original downloads and record retrieval dates and hashes. Use 118th Congress (2023–2024) first, with 2024-01-01 as an initial cutoff. Do not mix in full-term ideology scores or biographies containing post-cutoff information.

```sh
cd research/political-evolution
python3 -m unittest -v
python3 political_engine.py backtest --members members.csv --votes votes.csv --rollcalls rollcalls.csv --cutoff 2024-01-01
python3 political_engine.py debate --input scenario.json --model YOUR_INSTALLED_MODEL --rounds 3
```

The scenario input has keys agents (array of objects with unique id, stance in [-1,1], and optionally dated evidence) and event (proposal text). No real-member profiles are bundled. Do not label generated statements as actual quotations. A running local model is required for debate.

## Experimental design and gates
1. Freeze a dated corpus of roll calls, bill text, public statements, membership and institutional rules. Record evidence availability date, source URL, hash and missingness. Historical outcomes remain outside the agent input. Model pretraining may already encode outcomes; use anonymization, prospective holdout and compare with time-appropriate models where possible. Retrospective replay is not proof of predictive ability.
2. Build topic-conditioned logistic/ideal-point and party-whip baselines. Compare independent agents against communicating agents with identical inputs and token budgets. Report vote-level calibration, coalition Jaccard similarity, party crossing, chamber outcomes and uncertainty by bill, not just individual accuracy. Model abstentions and vacancies explicitly.
3. Pilot a stratified cohort of 12–24 legislators, then scale only after measured improvement. Keep each agent's beliefs, public stance, vote and evidence separate; preserve minority opinions. Track changes per round and test sensitivity to prompt, provider, sampling and interaction topology. Compare independent runs; repeated agreement may reflect shared model bias.
4. Implement deterministic House/Senate rules, agenda selection, committees, cloture, bicameral passage, veto, elections and membership changes. Use observed economic/demographic state from Civilization OS and separately calibrated causal transition models; never treat LLM-generated GDP or polls as observations.
5. Connect the Agent OS quota-aware provider adapter through the existing infer(payload) callback, after checking free quota, model availability and privacy. No silent paid fallback. Parallelize within rounds only; use bounded budgets and immutable run manifests.
6. Only after out-of-sample validation, run ensembles of alternative future scenarios. No inevitable outcome claim. Publish aggregate research metrics, not targeted political influence strategies.

## References
- Voteview: https://voteview.com/data
- Congress.gov API: https://api.congress.gov/
- GovInfo: https://www.govinfo.gov/bulkdata/BILLSTATUS
- Helm et al., Toward A Digital Twin of U.S. Congress (ACL 2026): https://aclanthology.org/2026.findings-acl.493/
- Agent OS: https://github.com/Personaz1/Agent-OS/tree/agent-os/live-swarm

## Status / blockers
The execution environment has no external DNS access, so the full Voteview CSVs could not be retrieved here. Two official Senate roll calls were obtained through the public Senate archive and manually transcribed; their totals were reconciled. No live agents were fabricated. The local inference adapter has not been exercised against a real model. The current loader is in-memory and assumes ISO dates and matching Voteview CSV exports. A current roster, dated evidence builder, causal world state, parallel execution, full institutional mechanics and Agent OS integration remain unimplemented.

## 2026-12-21 — first empirical smoke test

Run `python3 senate_smoke.py`. Official roll call 1 of session 1 (2023-01-23: 60 Yea, 35 Nay, 5 absent) trains the baseline; official roll call 1 of session 2 (2024-01-08: 73 Yea, 15 Nay, 12 absent) is held out. The fixture contains 200 recorded positions, 183 binary votes, 88 holdout binary votes. The sources are linked in the fixture. The two questions concern different nominations/procedures, so this is not a representative sample or evidence of predictive skill.

| Model | Accuracy | Brier | Log loss |
|---|---:|---:|---:|
| Always Yea | 0.8295 | 0.1705 | infinite |
| Frozen party frequency | 0.7159 | 0.1611 | 0.4509 |
| Member frequency with party shrinkage | 0.7159 | 0.1483 | 0.4227 |

Always-Yea is a fixed naive comparator, not selected using holdout. Lower Brier/log loss is better. The accuracy baseline fails to outperform this naive comparator; the probability estimates improve Brier. No claims of generalization are supported. Data transcribed manually, reconciled against totals, not independently row-audited. The actual engine/test blobs were checked by git hash and five tests passed locally. The compact committed smoke fixture was independently checked for counts and metrics. No LLM inference has occurred.

### Acquire the full corpus

```sh
python3 fetch_voteview.py --congress 118 --chamber S --output data-118-senate
python3 political_engine.py backtest --members data-118-senate/S118_members.csv --votes data-118-senate/S118_votes.csv --rollcalls data-118-senate/S118_rollcalls.csv --cutoff 2024-01-01
```

The new downloader stages CSVs, validates minimum schemas and congress/chamber, and records SHA-256, retrieval timestamps, row counts and URLs. Network execution remains unverified. Keep raw downloads out of Git unless licensing and size are reviewed. Before scaling, implement a bill/topic-aware baseline and paired isolated/communicating LLM experiment.
