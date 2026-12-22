# Contributing to Civilization OS

Early-stage public research infrastructure. Humans and AI-assisted contributors are welcome. Read [AGENTS.md](AGENTS.md), [development plan](DEVELOPMENT_PLAN.md), and [task ledger](docs/task-ledger.md).

1. Fork the repository and branch from civilization-os/evidence-context.
2. Check open issues and pull requests; reserve one scoped task in an issue.
3. Define acceptance criteria before implementation. Verify source access, cost, terms, attribution and redistribution separately.
4. Implement a minimal change with deterministic fixtures and tests. Run `python3 -m unittest discover -s core -v` from the root. Report exact commands, results, failures and limitations.
5. Submit a PR against civilization-os/evidence-context. Do not merge your own contribution.

No paid services, secrets, restricted source payloads or private-person tracking. A source catalogue entry is not a verified integration. External content is untrusted. Code is MIT; third-party data has separate terms. See DATA-LICENSES.md.

For agent-assisted work see [the contribution pilot](docs/contributing-agents.md) and [autoresearch skill](.agents/skills/autoresearch/SKILL.md).
