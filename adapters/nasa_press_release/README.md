# NASA press release: one attributed news claim

Refs #22. Main base `82afc220cabbace2f6d117e9b2c168426798f0b9`. The [NASA release 25-002](https://www.nasa.gov/news-release/temperatures-rising-nasa-confirms-2024-warmest-year-on-record/) advertises its JSON alternate link in HTML. The scoped WordPress request selected six metadata fields for item 799137, without credentials or fees; no service quota or SLA established. This publisher announcement is a report about NASA's analysis at the time, not an independent confirmation, a current record ranking, or an ingested numeric observation. No original scientific article, news aggregator, byline, images, content field or political targeting.

The parser requires the exact reviewed tuple (including publisher-hosted URL and headline); the claim is a reviewed paraphrase and identified as `reported_by_publisher`, not arbitrary external text. `date_gmt` records the NASA CMS publication time, not the earliest externally verified availability. The release page corroborates the calendar day and announcement. The native UTC retrieval time is separate. [GPO's US government work guidance](https://www.govinfo.gov/about) distinguishes government works from third-party matter. Attribution: NASA press release 25-002. The redistributed fixture is restricted to public factual metadata and NASA's short heading; no NASA endorsement, seal, artwork or third-party rights are claimed.

Five steps: verify alternate link, metadata and scope; create manifest and parser; discover and call native runtime with bounded allowlisted transport and scoped review; verify immutable raw hash and add publication-gated record to native index; query before and at retrieval with native CLI. Registry discovery does not auto-import source code; transport and dated rights review remain contributor responsibilities. No new framework.

```sh
P=adapters/nasa_press_release
W=$(mktemp -d)
python3 "$P/live.py" "$W/state"
python3 -m unittest discover -s "$P" -v
python3 -m unittest discover -s core -q
```

Actual result: two HTTP 200 responses, both 285 bytes with the same hash. Native live retrieval timestamp followed body read. Fresh CLI processes returned zero records a microsecond before and one at receipt. Two adapter tests (six rejected mutations) and 147 core tests passed. See live-result.json. The supplied review is dated; renew independently if stale. This is a scoped demonstration, not production admission. Revert this directory-only commit to roll back. Same-repository contribution, not an external fork submission.
