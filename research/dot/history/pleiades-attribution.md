# Preferred Pleiades JSON and attribution

**Issue #4, six live full record requests on 6 December 2026 UTC.** Official numbered [v4.1 release](https://doi.org/10.5281/zenodo.15540082) (28 May 2025). Pin source objects at commit `b6a6790f71c45e4a4ef60fce296c506f28f458bf`, not a moving tag/head or concept DOI. [Publisher download guide](https://pleiades.stoa.org/downloads) · [model](https://pleiades.stoa.org/help/pleiades-data-model) · [citation guidance](https://pleiades.stoa.org/help/how-to-cite-pleiades) · [representative point guidance](https://pleiades.stoa.org/help/representative-points).

| Place ID | Why it is in the verification set |
|---|---|
| 423025 Roma | 25 connection records and multiple names; 23 non-display-name credits appear in source, preserved as explicit null display names with canonical author URI where given. |
| 579885 Athens | A derived representative point and scoped historical attestations. |
| 118731 Heidelberg | Distinct author credit for the place and the particular DARE location; signed bounds −30 to 300 and source accuracy 10.0 (retained as a source field, not a derived metric). |
| 594964 Gyreon | Representative point without a direct location; does not establish exact position. |
| 329215 Gyzantes, 930193 Hadaran | Null point and bbox; historical attestations still exist. |

**Measured, bounded subset:** 35,873 gzip response-body bytes, 265,847 bytes of decoded JSON and 73,866 bytes of normalized output. Six sequential requests in 10.674 seconds. Local replay of those six gzip bodies: about 14,380 KiB peak RSS and 0.065 seconds, not a full-archive or network benchmark. On first live pass a blank source creator display name caused a deliberate validation failure; the repaired projection preserves the role and canonical credit reference without inventing a name. [Per-record measurements and hashes](../verification/pleiades-results.json) · [one credited place/location example](samples/pleiades-118731-minimal.json).

Each input must be the exact requested place ID, canonical URI, expected object type and known record rights notice. Preserve creator and contributor roles at each place/name/location/connection, signed source start/end as given, period/confidence/association, representative point and bbox separately from actual geometry, and source precision/accuracy. Keep canonical IDs and literal null. Do not infer a site occupancy interval, fill a missing point, reverse lon/lat or assign modern countries. A credit with no display name is still a credit reference; a release should not silently drop it. Exclude usernames, homepages, editorial histories and unrelated media from the curated output.

### Full/regional workflow and its current limit

The runnable mode uses an explicit allowlist of ≤12 pinned IDs, caps cumulative wire at 16 MiB and per-record expansion at 8 MiB, and caps total expansion at 48 MiB. It is an attributed **sample**, not a regional census. The current [versioned Zenodo archive](https://doi.org/10.5281/zenodo.15540082) is listed at ~286.6 MB with MD5 `ad339c92c6b895f0eb9a52228da498c4`, above the live pilot budget. Neither that archive nor the alternative ~136.7 MB daily preferred JSON gzip was downloaded in full. No full expanded byte count, total runtime or production RAM number is claimed; published size is not a measured transfer.

For a complete region, obtain the approved pinned ZIP once into private scratch outside Git, confirm its version, expected size and publisher checksum, then compute local SHA-256. Iterate release JSON members without extracting the archive, reject traversal/symlinks and oversize members, cap cumulative expansion and processed members, validate IDs and rights per item, process/write incrementally. Use bounding-box intersection with the source location/uncertainty when present, preserving a separate unmatched/unlocated queue and reporting representative-point-only inclusion. Never claim a region is complete if the scan stops at a budget or if only a seed allowlist ran. Add golden tests before using such a full parser in production; this regional scan is a design, not an executed one. The dated daily file index has limited retention; do not make a moving daily URL a reproducibility pin.

**Rights:** [release licence file](https://raw.githubusercontent.com/isawnyu/pleiades.datasets/v4.1/LICENSE) and per-place notices specify [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) for the source data. Cache or display a transformed permitted subset with Pleiades, named creators/contributors and exact record URIs, release DOI/licence and change notice. Raw redistribution of publisher places data requires the same conditions and scope review; linked photos, other datasets and unrelated media are not granted here. No complete public mirror, no public deployment approval, and no change to the pilot legacy CSV exporter.

```sh
umask 077
tmp=$(mktemp -d)
python3 research/dot/scripts/fetch_pleiades_sample.py --out "$tmp/pleiades" \
  --ids 423025 579885 118731 594964 329215 930193
```
