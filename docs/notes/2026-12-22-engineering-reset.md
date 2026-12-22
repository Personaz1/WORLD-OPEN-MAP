# Engineering reset — 2026-12-22

Status: working notes, not implemented functionality.

## Purpose
Civilization OS observes real human civilization using public APIs, news, official decisions and empirical data. A coordinated AI analytical system should explain developments, forecast measurable outcomes and examine feasible alternatives. A simulated society of AI agents is a separate research direction, not part of this project's core.

## First useful vertical slice
Start with one domain and one meaningful event per day:
1. Retrieve timestamped primary sources and preserve provenance.
2. Detect a material change using explicit criteria.
3. Produce an evidence-linked explanation, separating observations from hypotheses.
4. Register a probabilistic forecast with a deadline, resolution source and criteria.
5. Resolve it when evidence becomes available; retain errors and unresolved cases.

Publish the actual artifacts, not claims about future capabilities. Compare against a simple baseline. Do not equate plausible counterfactuals with observed outcomes.

## Constraints
Use deterministic processing first, cheap or free inference where adequate, and advanced models selectively. Trigger analysis on demand; cache and reuse evidence. Track input/output tokens, cost and failures. A consumer subscription is not an autonomous API budget. Do not assume sponsorship.

## Definition of progress
A runnable end-to-end pipeline, real source records, timestamped forecasts, resolution records, reproducible tests and measured costs. Source counts, agent counts and documentation volume alone are not progress. Audit existing implementation before adding architecture. Do not claim superiority to human decision-makers without evidence.

## Next action
Inspect existing code, choose a narrow domain with reliable resolution data, and implement the smallest missing end-to-end path. No new framework unless required by that path.

Funding: optional accelerator, not a prerequisite. No funding has been secured. Repository visibility must be checked before promising public access.
