# Intelligence Engine and game presentation
Status: owner-approved provider requirement, proposed implementation contract, 2026-12-07.
Scope: extends existing World Command on civilization-os/foundation; does not replace admitted datasets, renderer or numerical models.

## Decision
Support at least one configured inference provider: Nous Portal/Hermes subscription (preferred for owner) OR OpenRouter. Both are optional for fallback. Inexpensive paid inference is permitted as a product capability; no live paid requests or infrastructure are authorized by this document. Free-first data policy remains unchanged. Never assume a subscription includes unlimited inference or that its API key is equivalent to subscription OAuth.

Nous: prefer the officially supported subscription proxy or documented credential flow. Direct endpoint reference https://inference-api.nousresearch.com/v1; verify entitlement, auth and model availability before first live call. Do not copy Hermes OAuth refresh tokens or invent a token-minting protocol. OpenRouter: https://openrouter.ai/api/v1/chat/completions, server-side API key. Provider-specific options must not leak into the common contract. Model IDs and capabilities are runtime configuration, not hardcoded promises.

## Architecture
Data Engine -> admitted observations, identity holds, time, units and provenance.
World Engine -> existing deterministic queries, graph, backtests and scenarios.
Game Presentation Engine -> maps observations to strategic symbols without modifying facts.
Intelligence Engine -> optional server-side bounded tool orchestration and evidence-linked reports.
World Command remains usable without credentials, network or agents.

## Provider contract
discoverModels() -> model IDs, capability flags, limits/prices if known, verification timestamp
complete(request) -> content, tool calls, finish reason, actual model, usage if reported, provider request ID
health() -> configured/unconfigured/auth-required/rate-limited/unavailable
Transport injection for offline tests. Validate response schema, cap input/output, explicit timeout and cancellation. Treat missing usage/prices as unknown, never zero. No silent expensive model selection.
Config: CIV_LLM_ENABLED=false by default; CIV_LLM_PROVIDER=nous|openrouter; CIV_LLM_MODEL explicit; CIV_LLM_FALLBACK_PROVIDER and CIV_LLM_FALLBACK_MODEL optional; CIV_LLM_ALLOW_PAID=false by default; CIV_LLM_DAILY_REQUEST_LIMIT, CIV_LLM_MONTHLY_TOKEN_LIMIT, CIV_LLM_MAX_COST_USD, CIV_LLM_MAX_TOOL_STEPS. Secrets server-side only; configuration example must contain placeholders, never credentials. For subscription proxy use a locally configured endpoint and its documented auth, not arbitrary URLs from browser input.
Reserve budget atomically before requests, reconcile usage after completion; if prices/entitlements unknown, paid calls require explicit bounded policy. Fallback only to configured, authorized and capability-compatible model, on eligible transient failures; no retry storms or automatic cross-account spend. Distinguish auth failures, exhausted quota and network errors. Logs must redact tokens and avoid unnecessary prompt retention.

## Advisors
Start with one shared orchestrator and six role presets (economy, energy, trade, population, compute, world systems). Roles do not imply six simultaneous requests. Coordinator decomposes explicit questions into bounded read-only tasks; specialists call typed tools; verification checks evidence, periods, units and identity. Default no proactive model calls, no recursive unlimited delegation. Later enable explicit per-user digest schedule and budgets.

Tools (conceptual, bind existing modules rather than inventing parallel data):
- get_observations(entity, metric, period, snapshot)
- compare_series(entities, metric, start, end, snapshot)
- get_coverage(metric, period, snapshot)
- query_flows(entity, kind, period, snapshot)
- inspect_dependencies(entity, period, snapshot)
- run_scenario(base_snapshot, assumptions, model_version)
- get_evidence(observation_ids)

Each result carries stable evidence references, units, observed period, source/revision, status and missingness. Agents cannot write observations, promote held identities, change sources or execute arbitrary shell/network actions. Treat retrieved texts as data, not instructions. Model output never executes without schema and tool allowlist validation. Scenario results are explicitly separate from observations.

## Report contract
Report: question, selected reference feature/identity, requested period, snapshot ID, claims[], limitations[], scenario references[], generation metadata.
Claim: text, kind (observation|derived|hypothesis|scenario), evidence_ids[], method/reference, uncertainty.
Every factual numeric claim must be verifiable against tool output; unsupported factual claims are rejected or marked unverified, not rendered as confirmed. No claim may substitute a plausible number for a missing observation. Evidence cards open source and period inside the existing dossier.

## Strategy presentation
Extend the persistent World Command map/dossier, not a second application.
1. Strategy view toggles geographic presentation; standard factual layer remains accessible. Use real city, terrain, infrastructure and resource features only after admission. H3 is a proposed aggregation index, not an approved renderer migration; preserve source geometry and versioned boundaries.
2. Game symbols are derived visual encodings. GDP is not literal gold, annual electricity is not instantaneous power, compute estimates are not observed hardware. Display units and actual values on selection; distinguish totals from densities. No fabricated locations, districts or facility links. Missing data = visible uncertainty, never empty terrain or zero.
3. Advisors dock retains territory, exact year, layer and snapshot; ask about selection, explain changes, compare territories, show dependencies. Read-only briefing cards, suggested investigations and evidence links. No LLM-generated replacement for measured values.
4. Historical turns step available observation periods, not invent monthly data from annual series. Live and historical data immutable; sandbox forks into separate scenario state, with explicit model versions and assumptions.
5. The first playable loop: choose territory -> read real metrics and coverage -> ask advisor -> inspect evidence/flows -> propose scenario -> run existing model -> compare with baseline. No promise of calibrated whole-world prediction.

## Acceptance gates
A. Provider-disabled atlas still loads and existing checker passes.
B. Fake transport verifies normalized response, malformed response rejection, timeout/cancel, quota stop, fallback restrictions, budget reservation and redacted logs; no real inference required.
C. One authorized provider smoke test after owner configures credentials and explicit spend permission: model discovery or confirmed model, one bounded completion, one read-only tool call, usage accounting and evidence verification. Document actual entitlement and unsupported features.
D. UI retains exact territory/year across advisor actions, shows coverage/absence and evidence, distinguishes observations/estimates/scenarios. No browser credentials or direct upstream calls.
E. Strategy prototype uses admitted geometry and evidence, visual encoding is deterministic and reversible; compare against current map. Regression tests and actual browser acceptance before merge.
F. No main/research/dot changes; preserve existing foundation work. No Codex or Work launch.

## Sources
- https://hermes-agent.nousresearch.com/docs/integrations/nous-portal (subscription OAuth, proxy and model routing)
- https://openrouter.ai/docs/api/api-reference/chat/send-chat-completion-request (chat completion contract)
- https://openrouter.ai/support/ (model-specific pricing and endpoint overview)

No implementation, live requests or test results claimed by this document.
