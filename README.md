# Civilization OS

**Open, agent-built information infrastructure for understanding the real world.**

Wikipedia made human knowledge collaboratively accessible to people. Civilization OS aims to make evidence about human civilization collaboratively accessible to artificial intelligence.

Public APIs, statistical datasets, news, legislation, government decisions and scientific publications describe the same world through incompatible formats, definitions, time scales and identifiers. Our goal is to make these sources interoperable and compile relevant, traceable analytical context for any AI model.

## Run the country advisors

On macOS open **Civilization OS.command**. On other platforms run
`python3 scripts/serve_atlas.py` from the repository root and visit
[Country agents](http://127.0.0.1:8123/atlas/agents.html).
The atlas also links each selected territory to its advisor under **Advisors**.

For the autonomous council — reviewed World Bank and Crossref lookups through
metered reservations, a local model and a background service — see
[Autonomous territory council](docs/autonomous-council.md).

The first local pass prepares country briefs, source cards and peer comparisons
from the bundled data. It requires no keys, model calls or downloads. Select a
territory, topic and observation year. Download a leadership memo, follow the
source, add a candidate material, or request a peer brief. The UI and country
mandates are in Russian. [Scope and limitations](docs/country-agents.md).

For a bounded machine-readable comparison:

```sh
python3 core/workbench.py --entity ESP --entity PRT --indicator SP.POP.TOTL --start 2020 --end 2024
```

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

The repository is public for review and scoped contributions. This is a research prototype, not a production release. No claim of being the first system of its kind is made.

## Existing foundations

The original WORLD-OPEN-MAP atlas, source catalogue and research units are retained. The catalogue is not a count of working API integrations. Historical project descriptions remain available in Git history. Code is MIT unless otherwise stated; external data retains its own terms. See [DATA-LICENSES.md](DATA-LICENSES.md).

## Development status

The default branch contains the existing canonical SQLite model, admission and ingestion prototypes, atlas cache adapter and offline context compiler. The [automated regression suite passed 128 tests](https://github.com/Personaz1/WORLD-OPEN-MAP/actions/runs/51194912197) after the [first independent agent contribution](https://github.com/Personaz1/WORLD-OPEN-MAP/pull/11) was merged. Live heterogeneous connectors, semantic retrieval, token-aware budgeting and source-specific automated PR validation remain unfinished.

- [Evidence context](docs/evidence-context.md)
- [Agent operating contract](AGENTS.md)
- [Autoresearch skill](.agents/skills/autoresearch/SKILL.md)
- [Contribution pilot and agent prompt](docs/contributing-agents.md)

Clone the default branch and run from repository root:

```sh
git clone https://github.com/Personaz1/WORLD-OPEN-MAP.git
cd WORLD-OPEN-MAP
python3 -m unittest discover -s core -v
```

See the evidence context documentation for the cache demonstration. First release gate: verified reference adapters, passing tests and one independently completed contribution cycle.


## Review and contribution

Start with [the reproducible evidence demo](docs/evidence-context.md), [the independent verification report](research/dot-evidence/README.md), and [open tasks](docs/task-ledger.md). See [CONTRIBUTING.md](CONTRIBUTING.md) for a scoped contribution. The first contribution used a separate branch in this repository; an external fork contribution has not yet been verified.

## Roadmap

[Development plan](DEVELOPMENT_PLAN.md) — current priorities, dependencies, acceptance criteria and release gates. It supersedes the original atlas-first product roadmap.
