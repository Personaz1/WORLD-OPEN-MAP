# Civilizational Identity Registry — candidate review

Version 2026-12-07.1. The registry implements the review boundary described in Dot's pinned crosswalk, not a sovereign-state master table. The original research remains unchanged. Natural Earth v5.1.2 1:50m countries is a de facto reference, not the current 1:110m rendering geometry, historic borders or legal recognition.

## Input and reproduction

The generator scripts/build_identity_registry.py checks the exact Git blobs of the Dot crosswalk and WDI roster at commit 8f27cd54c1abfc88f759e76dd22d65c414aea7ec, plus the already admitted BACI, Eurostat and Ember catalogs. All five source pins are embedded in the resulting archive. Dot references:
- research/dot/standards/crosswalk.json — 35ebb6eb58c9a8cb0d3b3fad6aa9dee2d7a05fba
- research/dot/verification/global-demography-results.json — 979c4ee832e2c0503f8e6d2769e1f6700e44c511

Geometry reference: natural_earth:v5.1.2:1:50m:sha256:3e458fc036ad0a66411f2c1e6cac49c5d7bfb81cb1123bc513b22511a2b7fdeb. The archive retains minimal reference IDs, labels, kinds and strict ISO hints, not geometry coordinates. Source data and attribution are inherited from the pinned input artifacts; see Dot crosswalk and each annual/pair catalog for methodology and reuse restrictions.

    python3 scripts/build_identity_registry.py --crosswalk PATH_TO_PINNED_CROSSWALK --roster PATH_TO_PINNED_ROSTER \
      --baci atlas/samples/baci-pairs-2023.json --eurostat atlas/samples/eurostat-electricity-pairs.json \
      --ember atlas/samples/ember-yearly.json --output atlas/samples/identity-registry.json

Output 305,660 bytes, SHA-256 5ba7cf059366bd29fc805f502b0fc4ba504244c80c274d28318281ac87bfef85, Git blob e0cd235b7fc57d0f315b47daf273306417e3cabf.

## Review model

Source namespaces: WDI 266 (217 economies, 49 aggregates), BACI 226 statistical areas, Eurostat 27 reporting areas, Ember 224 (209 economies, 15 aggregates). Total 743 source identities and 242 reference anchors. These counts do not represent unique countries. Each identity has exactly one review record with candidate reference IDs, status, method, reason, null validity endpoints and join_allowed=false.

- candidate (646): unique literal strict-field match or existing Dot exact key match; not certified equivalence.
- unresolved (24): no eligible unique match, partial match or no Dot mapping.
- scope_mismatch (9): existing FRA/FR, NOR/NO and XKX/XK footprint holds carried forward across applicable sources.
- aggregate (64): publisher aggregates explicitly excluded from polygon assignment.
- ambiguous (0 in this pinned archive): conflicting or repeated source hints for strict-field matching; no label fallback.

For Ember the existing Dot pilot mappings are reused as review candidates only, not expanded to all economies based on labels. Other sources compare literal strict reference fields. If both valid alpha-code hints are provided, both must identify the same unique anchor. Duplicate hints within a namespace are held. No fallback to alternate sovereignty/Wikidata fields, label matching or silently assumed EL/GR alias. Eurostat EL remains unresolved pending explicit alias evidence. Null validity endpoints mean unknown, not an unbounded interval. The same candidate anchor does not imply matching territorial extent, statistical definition, year or publisher vintage.

The loader validates the byte pin, SHA-256, source pins, identities, reference integrity, counts, review status and no-join policy. inspect(id) returns original source node, review decision, reference candidates and other identities sharing those candidates (including held records), never a canonical ID or merge. list filters by namespace/status. canJoin returns false for every request in this version. No existing national annual calculation or graph query is reclassified; the registry is not yet a replacement for their conditional code associations.

Example: eurostat:ES, baci:724, ember:ESP and wdi:ESP share candidate ne:1159320587. No cross-source traversal authorized. France is explicitly held. WDI WLD is an aggregate with no polygon candidate.

## Verification and UI

Identity review page filters by namespace and review status and shows candidate peers, reasons, unknown validity, source pins and explicit prohibited-join decisions. The graph explorer passes its selected namespaced node in the URL, without transferring a canonical state identity. All previous interfaces remain intact.

Actual isolated MacBook Pro verification 2026-12-07: five new Node cases and total 294/294 (65 Python core + 13 Python script + 196 Node module + 20 legacy Node); full checker 74/74 stages; 69 allowlisted assets. Full actual loopback Chrome/WebGL2 acceptance exit 0. Tested graph-to-registry handoff for BACI Spain, three other candidates, explicit prohibited joins, unknown validity, WDI aggregate filter, France scope hold, Greece unresolved and empty ambiguous selection. All previous pages and native context-loss checks passed; no page errors or HTTP errors except ignored favicon requests.

No new numerical source observations, no public deployment, no paid API, no changes to main/research/dot or other working directories. Remaining work: reviewed time-bounded source-pair footprint evidence and explicit versioned admission decisions before any cross-namespace graph traversal; separately model statistical-area identity versus physical infrastructure entities. No automatic promotion of candidates.
