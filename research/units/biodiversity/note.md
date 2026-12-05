# Biodiversity — unit note (era 4, Planet)

**Assignment:** species occurrence, protected areas and extinction risk, global and country. Six to twelve real, verified open-data sources; source inventory only, no statistics.

**Result: 10 sources, complete.** `sources.json` validates against the contract schema (all 26 required fields per row, unique IDs, era 4). Every URL was either loaded or queried during this session; ten of ten are `verified: true` at the page or API level, with the specific exceptions recorded in the caveats.

## What the ten sources cover

| ID | Source | What it actually supplies | Grade |
|---|---|---|---|
| 001 | GBIF (portal + API) | Aggregated occurrence records, points and grids, with basis of record and coordinate uncertainty | A |
| 002 | IUCN Red List | Expert extinction-risk categories and criteria for taxa; spatial data only where maps are published | B |
| 003 | WDPCA / Protected Planet | Protected areas and OECMs: designation, status, governance, boundaries, management metadata | B |
| 004 | iNaturalist | Volunteer organism observations with evidence and community review; per-record licences | C |
| 005 | eBird | Volunteer bird checklists with effort, dates, locations and review status | C |
| 006 | Catalogue of Life | Accepted names, synonyms and classification — a taxonomic backbone, not occurrence data | B |
| 007 | OBIS | Marine and freshwater occurrence records from a network of data managers | B |
| 008 | Atlas of Living Australia | Australian occurrence records and derived analyses from collections and community data | B |
| 009 | GISD (IUCN ISSG) | Curated invasive-species profiles: distribution, ecology, impacts, management | C |
| 010 | Key Biodiversity Areas | Site polygons and attributes identified against global criteria | B |

## How the pieces fit, and where they stop

The domain splits cleanly into three different objects that are often conflated:

1. **Occurrences** (GBIF, iNaturalist, eBird, OBIS, ALA): points where someone recorded something, with unknown effort and unknown detectability. Useful for presence, range fill-in and indicator trends once modelled; useless for absence.
2. **Extinction risk** (IUCN Red List): a categorical expert assessment against shared criteria, with range maps as a by-product. Strong on authority, weakest on taxa nobody has assessed, and non-redistributable.
3. **Site-based conservation** (WDPCA, KBA): area designations. A protected area is a legal/management claim, not a measured population; a KBA is a significance designation, not a legal status.

Catalogue of Life sits outside all three: it is the name-and-classification layer needed to join them.

## Verifiable specifics found while checking

- GBIF API returned an occurrence count of 3,915,511,451 on 2026-12-05, with the sample dataset last crawled 2026-10-31.
- iNaturalist API returned 403,775,997 total observations on 2026-12-05; records carry per-observation `license_code` (the sample was `cc-by-nc`).
- Protected Planet's data page showed 497,610 protected areas and 21,915 ICCA Registry records.
- Catalogue of Life was on release COL26.11 XR, issued 2026-11-20 (DOI 10.48580/dgzzc).
- IUCN's spatial data page was on version 2026-2, behind login.
- The IUCN terms page (v3.1, June 2024) permits non-commercial conservation, education, research and analysis use, requires acknowledgement, and forbids reposting or redistribution including through APIs and maps.
- Protected Planet's legal page is non-commercial with no redistribution.
- GISD's terms are non-commercial, attribution-only, no redistribution, derivatives only under the same terms.
- The KBA page states over 16,600 KBAs mapped and more than 18,600 species covered.
- eBird's home page loads, but `/data/download` returned HTTP 418 to automated access; its download mechanics are therefore unverified.
- Catalogue of Life's `/data/licenses` route returned 404, so its licence is `unknown`, not guessed.

## Gaps recorded in the file

1. `no_open_access` — Red List data cannot be republished or commercially used without permission; bulk download needs a login.
2. `geographic_hole` — deep-sea, polar, open-ocean, tropical and invertebrate/fungal diversity remain effort-limited everywhere.
3. `definitional_drift` — occurrence, assessment and site designation answer different questions and must not be joined as if they were one layer.
4. `systematic_bias` — citizen-science and collector records over-represent accessible, populated, temperate and charismatic taxa.

## Contradictions recorded

- GBIF is often called a CC0 resource; in fact each dataset carries CC0, CC BY 4.0 or CC BY-NC 4.0.
- iNaturalist has per-observation licences from CC0 through CC BY-NC-SA, so the archive has no single licence.

## Verification caveats

- GBIF, iNaturalist, Catalogue of Life, OBIS, ALA, GISD and KBA were checked at portal/API level; bulk downloads, dataset licences and API contracts were not exercised.
- eBird's portal was confirmed; its download route was blocked (HTTP 418), so only the portal is verified.
- Catalogue of Life, ALA and KBA licences are `unknown` because the relevant terms pages were not found or not read. That is deliberate: no invented licences.
- IUCN and WDPCA are high-authority but access-restricted, which is why both are B rather than A despite strong provenance and method.

## What I would check next

Pull one GBIF occurrence record and one WDPCA record end to end to confirm download rights and coordinate-uncertainty fields; read the current iNaturalist and eBird bulk-data terms; test whether the Red List spatial download can be scripted at all under its non-redistribution terms. If time allows, add a national occurrence node for a region not covered by ALA and a species-distribution source with published range maps to test the occurrence-versus-distribution distinction.