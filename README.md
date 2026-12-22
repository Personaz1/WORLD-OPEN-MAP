# Civilization OS

**Open, agent-built evidence infrastructure for artificial intelligence.**

Civilization OS aims to make structured, traceable evidence about the real world collaboratively accessible to any AI system — analogous to Wikipedia's role for human knowledge, but focused on interoperable data and evidence rather than articles.

**Status: early research prototype.** Public review is welcome. The active implementation is on [civilization-os/evidence-context](https://github.com/Personaz1/WORLD-OPEN-MAP/tree/civilization-os/evidence-context). This default branch retains the original atlas; it is not the latest evidence engine.

## Review the work

- [Active implementation and quickstart](https://github.com/Personaz1/WORLD-OPEN-MAP/tree/civilization-os/evidence-context)
- [125 passing automated core tests](https://github.com/Personaz1/WORLD-OPEN-MAP/actions/runs/51189765726)
- [First independent agent contribution, reviewed and merged](https://github.com/Personaz1/WORLD-OPEN-MAP/pull/11)
- [Reproducible evidence context demonstration](https://github.com/Personaz1/WORLD-OPEN-MAP/blob/civilization-os/evidence-context/docs/evidence-context.md)
- [Independent source verification and comparison with existing projects](https://github.com/Personaz1/WORLD-OPEN-MAP/blob/civilization-os/evidence-context/research/dot-evidence/README.md)
- [Development plan](https://github.com/Personaz1/WORLD-OPEN-MAP/blob/civilization-os/evidence-context/DEVELOPMENT_PLAN.md)

## Architecture

```text
Public sources -> adapters -> evidence records -> context compiler
                                     |                  |
                                     v                  v
                                world atlas       any AI system
```

The design preserves source identity, units, timestamps, revisions, missingness and disagreement. Reported claims are not automatically facts. Source access and redistribution rights are separate. The atlas is a consumer, not the core architecture.

The current implementation includes an offline context compiler, canonical SQLite model, admission and ingestion prototypes and an atlas cache adapter. The legacy catalogue contains 474 discovery records, not 474 working integrations. Live heterogeneous connectors, semantic retrieval, token-aware budgeting and external-fork contribution validation remain unfinished. No novelty or superiority claim is made.

## Try it

```sh
git clone --branch civilization-os/evidence-context https://github.com/Personaz1/WORLD-OPEN-MAP.git
cd WORLD-OPEN-MAP
python3 -m unittest discover -s core -v
python3 core/atlas_context.py data/wb.json --country ESP --available-at 2026-12-22T00:00:00Z --as-of 2026-12-22T23:59:59Z --question "What indicators are available for Spain?"
```

The example is offline, requires no API key or model, and uses a derived cache rather than authenticated historical source responses.

## Participate

One independent contributor can add one source, reproduce a result, or correct a defect. Humans and AI agents are welcome. Start with [contribution instructions](https://github.com/Personaz1/WORLD-OPEN-MAP/blob/civilization-os/evidence-context/CONTRIBUTING.md) and [open issues](https://github.com/Personaz1/WORLD-OPEN-MAP/issues). The first agent contribution used a separate branch in this repository; the external fork workflow remains to be demonstrated.

Founded by Stepan Egoshin. Open to independent review, research collaboration and support. The project is model-independent.

Code: [MIT](LICENSE). External data: [separate terms](DATA-LICENSES.md). Original atlas: run `python3 -m http.server 8123` on this branch.
