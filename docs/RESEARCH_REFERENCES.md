# Research references — Civilization OS

Collected 2026-12-09 from the owner's technology reading list. These are research and design leads, not approved data sources, verified benchmark claims or new dependencies. Preserve the existing source registry and evidence contracts. Focus the next regional work on Alicante and Torrevieja; do not build a second map.

| Reference | What to investigate |
|---|---|
| [USA Civ](https://karpathy.ai/usaciv/) | Real-data strategy-game presentation, hex aggregation, city profiles and linked statistical explorer. |
| [God's Eye View](https://github.com/bilawalsidhu/gods-eye-view) | Globe UX, modular layers and explicit distinction between observation and simulation. Civilian aggregate data only. |
| [1 in 8 Billion](https://1in8b.life/) | Population simulation using empirical demographic distributions. |
| [OpenInfraMap](https://openinframap.org/) | Public aggregate infrastructure layer design; check upstream data license and coverage. |
| [QGIS](https://www.qgis.org/) | GIS workflows and validation. |
| [Copernicus Data Space](https://dataspace.copernicus.eu/) · [ESA SNAP](https://step.esa.int/main/toolboxes/snap/) | Satellite catalog, environmental observations and processing. The historical SciHub link in the reading list may be obsolete. |
| [Earth Engine catalog](https://developers.google.com/earth-engine/datasets/catalog) | Dataset discovery; verify access, license and free-use constraints individually. |
| [Genie Envisioner](https://github.com/AgibotTech/Genie-Envisioner) · [Matrix Game 2.0](https://matrix-game-v2.github.io/) · [Yan](https://greatx3.github.io/Yan/) | Research separation of visual world models, simulation and actions. Generated visuals are not observations or causal models. |
| [Science One](https://research.google/blog/science-one-framework-a-verifiable-autonomous-research-framework-via-chain-of-evidence/) | Provenance for each statistic and reproducibility of scenario results. |
| [Thinking in Systems — Donella Meadows](https://donellameadows.org/) | Stocks, flows, feedback, delays and sensitivity analysis. |
| [Universal Deep Research](https://github.com/NVlabs/UniversalDeepResearch) | Evidence-based research strategies for advisors. |

Adoption gate: confirm availability and terms, free data access, geographical coverage, timestamps, unit definitions and uncertainty. Compare existing implementation before adding code. Keep observed, inferred and simulated quantities distinct. No external benchmarks or current data availability asserted.

## Internal research handoff — 2026-12-09

- [Research report](https://github.com/Personaz1/WORLD-OPEN-MAP/blob/research/dot/research/dot/technology-intelligence/regional-simulator.md) and [research PR](https://github.com/Personaz1/WORLD-OPEN-MAP/pull/2).
- Candidate next step: Use primary INE municipal stocks and separate migration flow vintages; add provenance and units in the existing map before attempting simulation.
- Reported findings remain research evidence, not independent reproduction or deployed functionality. No code change is implied by this index.
