# Civilizational Graph Engine — federated annual queries

## Scope and architecture

The first graph-query implementation federates the two verified directed relationship catalogs without copying them into a new dataset. The existing national annual snapshot and the small evidence graph are separate interfaces; this layer does not claim to implement a complete civilization graph or a causal network.

    verified Eurostat loader -> electricity adapter ----\
                                                        -> civil-graph.mjs -> query / evidence UI
    verified BACI loader ----> merchandise adapter -----/

The adapters use the existing exact-year incident queries. Every node has a source namespace, a publisher code and a display label. No automatic equivalence between Eurostat ES, BACI 724, World Bank ESP or a Natural Earth polygon. A later identity crosswalk must carry statistical footprint, period, evidence, and uncertainty. Display labels are never identity keys.

| Layer | Namespace | Edge kind | Unit | Exact available years |
|---|---|---|---|---|
| electricity | eurostat | annual_electricity_reports | GWh | 2010–2024 |
| merchandise | baci | harmonized_merchandise_value | current_USD_FOB | 2023 |

For electricity, exporter_report and importer_report describe the same directed pair-year but different reporter perspectives; reportDifference is their arithmetic difference, not a measured physical loss. They are never summed or averaged. For merchandise, harmonized_value is the only measure; productRows is the count of aggregated HS6 rows. No inferred mirror or missing zero.

## Public module interface

    import {createCivilGraph} from './atlas/civil-graph.mjs';
    const graph = createCivilGraph({electricity, merchandise});
    const result = graph.query({
      layer: 'electricity', node: 'eurostat:ES', year: 2024,
      direction: 'incoming', measure: 'importer_report',
      includeZero: false, offset: 0, limit: 40
    });

Inputs electricity and merchandise are decoded catalogs admitted by their existing pinned loaders. The engine is read-only and assumes those inputs are not mutated by callers. Its methods are layers(), listNodes(layer), getNode(id), and query(request). Each result includes layer, node, year, direction, measure, unit, offset, limit, status, observedCount, filteredCount, edges, nextOffset and source provenance. Every edge carries its source and target namespaced IDs, relationship kind, calendar year, unit, measures and source-specific metadata. Edge IDs are stable within the pinned snapshot, not identifiers for future revised vintages.

One request selects one layer and measure; no ordering across unlike units. Direction is incoming/outgoing/both relative to the selected node. Limit 1–200, nonnegative offset. Null selected measures sort after numerical values; numerical values descending with deterministic edge-ID tie breaking. An edge with a positive alternate report or a missing report is retained even when the selected measure is zero. Explicit all-zero edges are excluded unless includeZero is true. observedCount precedes the zero filter and pagination, filteredCount precedes pagination. nextOffset is null at the end. No result rows in an unavailable year are not zeros; an absent BACI pair is not an observed zero.

Statuses: ok, source_unavailable, unknown_node, year_unavailable. Invalid layer, measure, node namespace, direction, year or pagination throw errors. No nearest-year substitution, interpolation, graph propagation or forecasting.

## UI and verification

civil-graph.html is linked from World Command (selected calendar year in URL) and the evidence-sample World Graph. It loads both independent catalogs with Promise.allSettled; a failed catalog is disabled, without substituting values from another source. It offers exact publisher identity, calendar year, direction, measure, zero filter and 40-row pages, alongside a JSON query preview and exact selected-edge evidence inspector. Existing dedicated explorers remain available; they are not yet rewritten to consume the shared query module.

Pinned graph coverage: 27 Eurostat source identities and 226 BACI identities (253 namespaced nodes, not unique countries), 10,530 electricity directed pair-years and 30,121 merchandise directed pairs (40,651 edge records, not independent physical quantities). No new source observations were added; no re-download of raw data or duplicate derived archive.

Actual isolated MacBook Pro checks on 2026-12-07: five new Node tests against the full archives, 289/289 total test cases (65 Python core + 13 Python script + 191 Node module + 20 legacy Node); 71/71 full checker stages, 65 allowlisted assets. Full real loopback Chrome/WebGL2 browser acceptance exit 0: exact year handoff and unavailable-year status, two electricity report values and evidence, alternate measure sort selection, zero filter and pagination, separate BACI identity, 225 incoming Spain directions and forward/back pagination, original merchandise measures and units. All previous pages and native context-loss checks passed. No page errors or HTTP errors except ignored favicon requests. Missing-source behavior verified by module test, not a browser fault-injection test. No public deployment, paid API, main/research/dot changes.

## Next architectural boundary

Add a versioned identity registry and qualified crosswalks before multi-layer graph traversal, plus temporal source-revision identity and an explicit observation/relation distinction. New adapters can extend the contract for other historical systems, while physical infrastructure topology, dependency assumptions, optimization and causal models must use separately validated evidence. The current module is a local read-only query interface, not a database server or a remote API.
