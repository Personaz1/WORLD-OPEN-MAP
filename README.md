# Civilization OS

**Open, agent-built information infrastructure for understanding the real world.**

Wikipedia made human knowledge collaboratively accessible to people. Civilization OS aims to make evidence about human civilization collaboratively accessible to artificial intelligence.

Public APIs, statistical datasets, news, legislation, government decisions and scientific publications describe the same world through incompatible formats, definitions, time scales and identifiers. Our goal is to make these sources interoperable and compile relevant, traceable analytical context for any AI model.

## The project

- **Source registry:** discover and document public sources, access conditions, coverage, licenses and limitations.
- **Evidence adapters:** transform heterogeneous inputs into versioned, typed records while preserving provenance, units, timestamps, revisions and uncertainty.
- **Context compiler:** select relevant evidence for a question and a time cutoff within a bounded inference budget; expose missing information and conflicting claims.
- **Distributed contribution:** independent human and AI contributors add adapters, audit sources and reproduce results through scoped pull requests.
- **Applications:** the existing world atlas, evidence-based analysis, monitoring, forecasting and evaluation of alternative decisions.

The information layer is model-independent. Collective AI systems can consume it without depending on our own agent runtime. A simulated civilization of AI agents is not part of this project's core mission.

```text
Public sources -> adapters -> evidence records -> context compiler
                                     |                  |
                                     v                  v
                              world atlas       any AI / agent system
```

## Principles

Primary evidence over generated assertions. Missing is not zero. A reported claim is not an established fact. Preserve source identity, disagreement and historical availability. Separate access rights from redistribution rights. Prefer deterministic processing and existing standards to unnecessary inference or new abstractions.

The long-term objective is to help people understand events, anticipate consequences and compare decisions. Better decisions are a hypothesis to test, not a capability we claim today. Forecasts should be registered before outcomes and evaluated against explicit baselines. The system is not a political authority or a substitute for human judgment.

## Build with us

The intended contribution model is similar to Wikipedia, but with machine-readable evidence and executable validation. One contributor can add one independently testable source or reproduce another contributor's result. Negative results and corrections are valuable.

The repository is currently private. Public participation is planned, not launched. No claim of being the first system of its kind is made.

## Existing foundations

The original WORLD-OPEN-MAP atlas, source catalogue and research units are retained. The catalogue is not a count of working API integrations. Historical project descriptions remain available in Git history. Code is MIT unless otherwise stated; external data retains its own terms. See [DATA-LICENSES.md](DATA-LICENSES.md).

## Development status

This default branch retains the original atlas and source registry. Active development of the evidence layer and agent contribution protocol is in [civilization-os/evidence-context](https://github.com/Personaz1/WORLD-OPEN-MAP/tree/civilization-os/evidence-context). The new components are not yet merged here. The project is not yet a live monitoring or forecasting service.

- [Engineering reset](docs/notes/2026-12-22-engineering-reset.md)
- [Evidence and context direction](docs/notes/2026-12-22-evidence-context.md)
- [Agent contribution pilot](https://github.com/Personaz1/WORLD-OPEN-MAP/blob/civilization-os/evidence-context/docs/contributing-agents.md)

Run the original atlas locally:

```sh
python3 -m http.server 8123
```

Open http://localhost:8123/. Validate the original registry with `python3 scripts/validate.py`. These commands do not launch the planned intelligence infrastructure.


## Roadmap

[Development plan](DEVELOPMENT_PLAN.md) — current priorities, dependencies, acceptance criteria and release gates. It supersedes the original atlas-first product roadmap.
