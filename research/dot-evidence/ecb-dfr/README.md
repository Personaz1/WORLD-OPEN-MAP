# ECB decision + statistical table: one reproducible mixed evidence slice

Reservation: #12. Base `704c6fb25fe5a4ad9859ca42852168a3d1a02854`. Research only: no promoted connector, compiler or UI changes.

**Question.** Does the ECB announcement of 12 September 2024 agree with its published effective-date series for the euro-area deposit facility rate? The English [decision](https://www.ecb.europa.eu/press/pr/date/2024/html/ecb.mp240912~67cb23badb.en.html) states 3.50% starting 18 September 2024. The ECB's [key rates table](https://www.ecb.europa.eu/stats/policy_and_exchange_rates/key_ecb_interest_rates/html/index.en.html) reports 3.75% starting 12 June and 3.50% starting 18 September. Change: −0.25 percentage point (−25 basis points). These are two formats from the **same publisher**, not independent corroboration, and do not identify anything about market interest rates or the effect of the policy.

**Availability.** A day of announcement is not an intraday timestamp, so it remains a date in the document payload. Effective dates label the table's rate changes, not release dates. The December 2026 HTTP retrieval timestamps determine admissibility for this experiment. At the historical 18 September 2024 cutoff, neither captured artifact is admissible; at the first 2026 retrieval only the document is, and after the second retrieval both fit in 1,657 UTF-8 bytes under a 4,096-byte cap. This proves an offline replay path, not what an agent could actually see in September 2024. The core `omitted` flag counts budget omissions among eligible inputs, so it is **not** a historical coverage count.

**Access and negative result.** The two official HTML reads were HTTP 200 without account, key or payment (110,473 and 132,705 bytes, exact hashes in the receipt). Output is a bounded change-date projection, not a daily history, bulk download or a statement about update cadence/SLA; changes are effective-date entries in an unscheduled policy series. No numeric service limits confirmed. The [documented CSV access pattern](https://data.ecb.europa.eu/help/download-data-refreshable-excel) was tried on the publisher's documented catalogue series `FM.B.U2.EUR.4F.KR.DFR.LEV`: the bounded Jun–Sep request timed out after the socket's 15-second read timeout; one smaller one-day retry got zero bytes in 10 seconds. Request URLs and outcomes are recorded in the receipt. This is a cloud-route observation, not an outage claim. The HTML statistical table is the verified fallback. The SDMX/API acceptance item remains unverified.

**Reuse.** [ECB website terms](https://www.ecb.europa.eu/services/using-our-site/disclaimer/html/index.en.html) apply to the document (only an attributed factual projection and link are stored). [ESCB statistical reuse terms](https://www.ecb.europa.eu/stats/ecb_statistics/governance_and_quality_framework/html/usage_policy.en.html) apply separately to the ECB statistical table; the two rate levels are preserved and attributed, and the change is marked as a computation. No original HTML, generic ECB redistribution rights or production admission assumed.

From the repo root, with Python 3 and the existing stdlib core:

```sh
python3 research/dot-evidence/ecb-dfr/check.py
python3 -m unittest discover -s research/dot-evidence/ecb-dfr -v
# Optional rerun: one bounded request per official HTML artifact, no retries or redirects
python3 research/dot-evidence/ecb-dfr/check.py --live
```

The first command verifies the pinned projection and replays cutoffs without network. This does not independently verify historical HTTP bytes; fresh retrieval emits a new timestamp and hashes and fails on unexpected markup or disagreement. If separately saved exact captures are available, `--captures DIR` validates the raw hashes before parsing. A second contributor can reproduce the computation, but has not yet done so. Rollback: revert this research-only commit.
