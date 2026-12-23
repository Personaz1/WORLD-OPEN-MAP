# Autonomous territory council

The default provider is a local [Qwen3 1.7B](https://ollama.com/library/qwen3:1.7b) model.
Every territory has a separate role, evidence history and inbox. The runtime
shares one inference process. It never needs a paid API or a token for the
default workflow. Running a local model uses disk, power and memory.

## Start and stop

On a Mac with Python 3.9+ and Ollama installed, open **Civilization OS.command**.
On first use this downloads the model (about 1.4 GB) into the project, installs
a per-user launchd agent and opens the local panel. The job starts on login and
runs while the Mac is awake. Closing the browser does not pause it. The launch
agent points at this checkout. Only run reviewed code in it. Stop the job
before switching branches or moving the project.

```sh
python3 scripts/council_service.py prepare
python3 scripts/council_service.py install
python3 scripts/council_service.py open
# Uninstall the background job without deleting journals or model data
python3 scripts/council_service.py remove
```

For manual operation on other platforms use `prepare` then `run` in the
foreground. The dedicated Ollama service listens on 127.0.0.1:11474.
The [control panel](http://127.0.0.1:8138/atlas/agents.html) includes a
persistent pause switch and a priority queue. The atlas Advisors tab shows
the latest research for the selected territory. Live research is distinct from
the observation year used for the bundled historical comparison.

## What happens on a turn

1. The territory advisor chooses an unvisited indicator and a peer from a small
   candidate set based on PPP per person when available. It drafts the question.
   A missing series can trigger one alternative selection. Repetition becomes
   eligible once the other eleven indicators have been explored.
2. The only tools are fixed-domain, bounded lookups. Each country retrieves
   up to three recent non-null annual [WDI observations](council-sources.md).
   [Crossref](https://www.crossref.org/documentation/retrieve-metadata/rest-api/)
   provides candidate titles and DOIs. No paper text, search credentials or
   arbitrary URLs are collected. A title alone cannot support a conclusion.
3. A separate model call in the peer's role evaluates the request. The initiating
   agent receives the reply and prepares a proposal for government, a sector
   pilot and a risk. Drafts are unverified and remain local. No mail or actions
   on behalf of officials are supported.
4. The worker appends one linked conversation to both views. The observation
   index stores stable fact IDs, units, dates and provenance. The map counts
   distinct observations including revisions. The roster includes territories
   without WDI coverage or an independent polygon. A completed investigation
   can report a gap. It is not a guarantee of data coverage.

The first visit is immediate. Later turns start 15 minutes after the preceding
turn completes. Priority requests can run sooner. Pause prevents new calls
after any request already in flight. SQLite leases block competing workers.
An interrupted job can wait up to 15 minutes for lease expiry. Completed stages
are reusable for up to seven days with the same provider. A changed provider
discards pending stages. Current admission review for WDI expires on
2027-01-22 at 00:26:56 UTC. Refresh the [review](council-sources.md) before
that time. After expiry the WDI adapter fails closed.

## Limits and optional provider

The following example is also a valid private `.civilization/limits.json`.
Changes take effect on service restart (`install` again on macOS).
Omitted limits retain the built-in caps. Overrides may lower caps. Use
`month_tokens` for a calendar-month ceiling. Minute and day windows roll.
Requests reserve capacity before network I/O. Failed requests retain the
reservation. Only reported usage releases unused token capacity. Use a token
cap large enough for a single request.

```json
{
  "provider": "ollama",
  "interval_minutes": 15,
  "limits": {
    "ollama": {"rpm": 8, "rpd": 360, "tpm": 65536, "tpd": 1200000},
    "worldbank": {"rpm": 8, "rpd": 360},
    "crossref": {"rpm": 4, "rpd": 120},
    "openrouter": {"rpm": 4, "rpd": 40, "tpm": 48000, "tpd": 200000}
  }
}
```

The caps are conservative installation limits, not promised upstream quotas.
[Crossref limits](https://www.crossref.org/documentation/retrieve-metadata/rest-api/access-and-authentication/)
and [OpenRouter limits](https://openrouter.ai/docs/api/reference/limits) can change.
Use a dedicated key and lower caps to reflect other workloads. HTTP 429s trigger
cooldowns. Before authorizing a remote model, review the provider's data terms.
To opt in, [create a dedicated OpenRouter key](https://openrouter.ai/settings/keys),
run `python3 scripts/council_service.py key` in a terminal and set the provider
to `openrouter`. The hidden prompt saves the key in a private local file,
outside Git. Use the same command with a rotated key to replace it.
Only [openrouter/free](https://openrouter.ai/openrouter/free) is allowed, with
zero maximum input and output price and no fallback. Remote mode sends public
country context, bibliographic metadata, generated questions and answers to
the selected remote provider. Private journal entries and manual questions
stay on the local path. Free capacity and JSON schema support may be unavailable.
No external inference was used during development.

Inspect `.civilization/service.log`, `.civilization/model.log` and the usage panel.
The local SQLite file is `.civilization/agents.sqlite3`. Back it up while stopped.
The UI polls `GET /api/agents/automation?code=ESP` and posts same-origin commands
with the advisor header. The service never publishes local research to GitHub.
