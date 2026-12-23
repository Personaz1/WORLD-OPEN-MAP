# Country advisors and evidence

Run `python3 scripts/serve_atlas.py` and open the printed country agents URL.
Use `/atlas/evidence.html` for the chart, table, CSV or canonical JSON.
The macOS launcher selects a free port and opens the agents page.

## Local decisions

The server constructs one advisor per WDI economy plus ten additional territorial
entries. The roster covers all polygons of the bundled Natural Earth snapshot.
Codes identify workspaces, without any conclusion about political status.
The underlying archives contain 104,029 non-null observations across ten World
Bank indicators for 217 economies between 1960 and 2025. All five file hashes
are checked. For these archives the availability proxy is midnight UTC after
the packaging commit day. These are current-vintage observations, unsuitable for
reconstructing what was known at a past date.

Each agent has a stable ID, a mandate specialized with local observations,
a list of missing materials and an append-only SQLite journal. The first launch
runs one deterministic cycle per advisor per archive version. The current
snapshots yield 227 briefs and 196 peer requests. Later launches reuse those
journals. Additional cycles, new sources and peer requests are user initiated.
No autonomous web crawler or scheduled background job is installed.

Automatic topic selection checks the two latest available observations through
the requested year, considering declines in life expectancy, electricity access,
internet use and PPP output per person in that order. Otherwise it checks access
gaps and then available topics. This is a review heuristic. It does not measure
urgency, statistical significance or causality. Displayed years may differ.
The local memo offers two rule-based options with evaluation measures and risks.

A cycle saves a source card and requests a matching topic from the eligible
economy with closest same-year PPP GDP per capita. This simple match does not
control for confounding. If the matching data are unavailable, the cycle skips
the automatic request. Explicit consultation is also possible. Only the public
topic brief enters both journals. Private notes stay with the owner. Links
submitted for review are saved without fetching or promoting them to facts.
The UI exposes the latest 25 entries through the selected year.

## Optional model

The macOS launcher can start installed Ollama on loopback port 11474 with cloud
access disabled, using already installed models. Only the explicit AI button
requests generation, one draft at a time. The model receives the specialized
mandate, question, summarized observations and up to three recent local entries.
A valid response can propose a new map material and request one peer brief.
The draft remains unverified. No messages go to officials or external services.
Local generation requires sufficient memory and a compatible runtime. In the
development sandbox model discovery worked but Metal initialization failed.
The deterministic cycle remains available independently.

## Interfaces

- `GET /api/agents` returns the roster and optional model name.
- `POST /api/agents` requires same-origin JSON and the header
  `X-Civilization-Advisor: 1`. Fields include `code`, `year`, `focus` and
  `action` (read, record, cycle, consult, material or think). Additional fields
  are peer, title and url, or question respectively.
- `GET /api/evidence/catalog` lists WDI metrics, entities, terms and attribution.
- `GET /api/evidence?entity=ESP&entity=PRT&indicator=SP.POP.TOTL&start=2020&end=2024`
  accepts up to four economies, an optional timezone-aware `as_of` and a UTF-8
  `max_bytes` cap. Results are ordered newest first, then by request order.
  Missing years are calculated before packing. Omitted evidence exceeded the
  budget. An early cutoff returns no evidence or future source details.

## Verification and rollback

Baseline 82afc22 passed 147 core tests. During integration
`python3.12 scripts/check_atlas.py` passed 159 stages before country-agent
support was added. The country cycle has a separate focused check in
`core/test_country_agents.py`. Browser verification was unavailable.

To revert, stop the local server and switch to the prior branch. The private
`.civilization/` directory is ignored by Git and excluded from static serving.
Keep it for journal recovery. Original atlas archives remain unchanged.
