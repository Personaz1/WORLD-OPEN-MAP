# Unit land-cover — research note

**Unit:** land-cover (family Planet, domain land_cover, era 4) · **Contract:** research/CONTRACT.md v1.0 · **9 sources**

Scope covered: global grids and country-level products on land cover, land use, forest change and agriculture; satellite-derived first, national reporting second, delivery platforms third.

## What I found

| # | Source | Producer | Resolution | Temporal | Grade | Verified |
|---|--------|----------|-----------|----------|-------|----------|
| 001 | ESA WorldCover 10 m 2020 v100 / 2021 v200 | ESA WorldCover consortium (ESA, VITO) | 10 m | 2020, 2021 (+ composites 2020-21) | A | yes |
| 002 | FRA 2025 + FRA database/API | FAO (Forestry Division) | country (reported) | 1990-2025, 5-year cycle | A | yes |
| 003 | Global Forest Change v1.13 (2000-2025) | UMD GLAD, with Google/USGS/NASA | ~30 m | annual, 2001-2025 | B | yes |
| 004 | Global Nature Watch (formerly Global Forest Watch) | International partnership | varies (65+ datasets) | varies | B | yes |
| 005 | Dynamic World V1 | Google with WRI | 10 m | 2015-06-27 to present, near-real-time | C | yes |
| 006 | CCI Land Cover MRLC 1992-2020 + PFT | ESA CCI / C3S | 300 m | annual, 1992-2020 | A | yes |
| 007 | JRC Global Surface Water | EC JRC, Copernicus | 30 m | 1984-2021, monthly/annual | B | yes |
| 008 | FAOSTAT Land, Inputs and Sustainability | FAO | country | annual, from 1961 | A | yes |
| 009 | CORINE Land Cover 2018 (CLC2018) | EEA, Copernicus Land Monitoring | 100 m | 2018 (6-yearly cycle) | B | **no** |

The design of the set is deliberate: it spans the resolution ladder (10 m → 30 m → 100 m → 300 m → national accounting) and the method ladder (machine-classified global maps → national reported accounting → aggregation layer). That is what makes the set useful for a cross-source question: the disagreements are mostly definitional and temporal, not just spatial.

## The land-cover vs land-use distinction, stated precisely

- **Land cover** (WorldCover, Dynamic World, GFC, CCI, GSW, CORINE) is the biophysical material at the surface, mapped from imagery. It says what is there at a moment.
- **Land use** (FAOSTAT, FRA) is an accounting category tied to purpose, management and often to national reporting. It says what the land is used for, as declared.

Consequence: a hectare of "cropland" in FAOSTAT may include fallow, shifting cultivation or netted grazing land; a GFC "loss" may be a timber harvest that is still forest in FRA terms; a WorldCover "crops" pixel is a surface class, not a land-rights or use intensity statement. None of these can be treated as interchangeable without a documented crosswalk.

## Gaps I would flag to the aggregator

1. **No global 10 m consensus map after 2021.** WorldCover is two epochs; CCI ends 2020; GSW ends 2021. Recent change must come from near-real-time classifiers (Dynamic World) or from unretouched archives, i.e. from products with weaker validation.
2. **Agriculture is accounted for, not mapped.** FAOSTAT gives country hectares; the only open global crop signal is a coarse "crops" class in a per-image classifier. No open global field-level or crop-type map exists.
3. **No single global forest definition.** FRA forest (reported national category) vs GFC tree cover (vegetation >5 m, including plantations) vs WorldCover tree cover are different populations. This is the largest cross-source hazard in the unit.
4. **Portal aggregation is not harmonisation.** Global Nature Watch is a delivery path over heterogeneous datasets; its own guidance says its layers cannot be compared with each other.

## What is shaky, and why

- **CORINE is the one row I could not verify.** EEA/Copernicus services were returning a "temporary disruption" page in a real browser and HTTP 502 to the fetcher while I worked. Metadata (44 classes, 100 m, 25 ha status MMU, 5 ha change MMU, EEA39, six-yearly cycle) comes from the Copernicus product API record and the EEA SDI catalogue entry as indexed, not from a page I opened. `verified: false` is deliberate. If the orchestrator needs a fully verified set, drop row 009 or re-test when services recover.
- **Dynamic World is graded C.** Method is sound and access is good, but it is a per-image deep-learning label with no spatial/temporal consensus filter, no per-class uncertainty, and nine coarse classes. It is excellent for change detection and poor for accounting. Its licence text was not captured, so `license` says "unknown" despite "openly licensed" on the producer page.
- **GFC v1.13 mixes eras.** 2011-2025 was reprocessed with an improved method; 2001-2010 was not. Any multi-decade statement must be version-aware. Gain exists only for 2000-2012, so net loss cannot be computed by subtraction.
- **Licenses are the weakest metadata in this set.** Only WorldCover (CC BY 4.0) and GFC (CC BY 4.0) carry a license I could read directly. FRA, CORINE, CCI, GSW and Dynamic World are either "unknown" or "free/open per producer, text not captured" — deliberately not filled in with a guessed CC BY.

## Contradictions worth carrying into the aggregation

1. WorldCover v100 (2020) and v200 (2021) used different algorithm versions; the provider states apparent change includes algorithmic change, not only real change.
2. GFC tree cover/loss is not FAO forest/deforestation; gain stops at 2012 and the later method changed.
3. FRA and FAOSTAT are reporting-based accounting categories; comparing them with any satellite class scheme is a crosswalk problem, not a measurement comparison.

## What I would check next

Load the CORINE/EEA record when services recover and confirm whether a CLC2024 update exists; read the Dynamic World licence and per-class accuracy statement in the Earth Engine dataset documentation; test the GFC v1.13 bulk tile download and the FAOSTAT API rate limits in one pass; and confirm whether a newer WorldCover epoch has been released since 2021.