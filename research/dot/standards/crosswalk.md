# Geographic crosswalk for the five-layer pilot

**Issue #3, 2026-12-06 UTC.** [Machine artifact](crosswalk.json) · [Verification](../verification/crosswalk-results.json).

- Retain Natural Earth **1:110m for the overview**; use **1:50m as the candidate join reference**, pinned to Natural Earth v5.1.2 and exact content hashes. [Country model](https://www.naturalearthdata.com/downloads/50m-cultural-vectors/50m-admin-0-countries-2/) · [pinned 50m countries](https://raw.githubusercontent.com/nvkelso/natural-earth-vector/v5.1.2/geojson/ne_50m_admin_0_countries.geojson) · [pinned map units](https://raw.githubusercontent.com/nvkelso/natural-earth-vector/v5.1.2/geojson/ne_50m_admin_0_map_units.geojson).
- Join Ember's provider `ISO 3 code` and OurAirports' provider `iso_country` to unique strict Natural Earth fields, in separate namespaces. Records remain statistical/economic areas or geographic codes assigned by the airport publisher; neither is a definitive state roster. Distinguish countries in the publisher model, dependencies/territories and disputed/indeterminate entities. Natural Earth describes de facto features; [UN M49](https://unstats.un.org/unsd/methodology/m49/overview/) is a statistical classification, not a sovereignty ruling. Do not iterate over `SOV_A3`, ISO_A*_EH, Wikidata or labels as automatic fallbacks.
- Only `exact` records carry an assignable `target_id`; it identifies a unique key equality, not proof of identical footprints or periods. `unresolved` = no unique eligible strict code/alias; `ambiguous` = multiple targets; `scope_mismatch` = a possible identity exists but the footprint cannot safely be treated as equivalent. Non-exact rows keep the original code, count, rationale, evidence and any candidate IDs. A null date is **unknown**, never unbounded or retroactive. Geometry version and observation time are independent of validity; historic validity needs separate evidence.
- Earthquakes and historical places receive **no modern-country assignment**. The baseline pilot exporter, `manifest.json` and its initial diagnostic crosswalk are unchanged; this is a separate sidecar tagged `civilization_os_crosswalk_v1`. A future consumer can opt in by schema/version and must not treat a candidate as an assignment.

| Same records measured before and after | 1:110m strict | 1:50m exact | Held at 1:50m |
|---|---:|---:|---:|
| Ember country/economy generation (2024) | 164 / 194 | 191 / 194 | 2 scope mismatches + 1 unresolved |
| Scheduled-service airports | 3,923 / 4,224 | 4,094 / 4,224 | 107 scope mismatches + 23 unresolved |

### Explicit review cases

| Provider keys | Evidence and choice |
|---|---|
| FRA / FR | Natural Earth France `ne:1159320637` leaves strict ISO blank; alternate fields are hints. Its 50m map units separate metropolitan/Corsica from GF/GP/MQ/RE/YT. Ember documents Eurostat annual generation for France. Current [Eurostat reporting instructions, geography notes](https://ec.europa.eu/eurostat/documents/d/energy/electricity_heat-questionnaire_instructions#page=6) include Monaco and the five DROM for France, which is not an attestation of exact historical/year coverage for every Ember value. OurAirports also gives DROM separate [source codes](https://ourairports.com/data/countries.csv). Keep FR/FRA on hold, keep overseas rows separate and never count both a country total and its potentially overlapping parts. [Ember methodology](https://files.ember-energy.org/public-downloads/ember_electricity_data_methodology.pdf) · [INSEE scope](https://www.insee.fr/fr/metadonnees/definition/c1696). |
| NOR / NO | Natural Earth Norway `ne:1159321109` includes the Svalbard and Jan Mayen map units and leaves strict ISO blank. UN M49 separates NOR/578 and SJM/744. OurAirports uses NO for [Svalbard](https://ourairports.com/airports/ENSB/) and [Jan Mayen](https://ourairports.com/airports/ENJA/) with distinct region keys. Whether the exact Ember annual generation series covers those areas is not established by its methodology. Do not choose a mainland or combined footprint silently. [SSB electricity](https://www.ssb.no/en/energi-og-industri/energi/statistikk/elektrisitet/). |
| XKX / XK | Provider identifiers, not declared official ISO assignments. Natural Earth Kosovo candidate `ne:1159321007` is KOS, type Disputed, strict ISO unset. Preserve codes and candidate without publishing an exact geometry mapping; do not aggregate into Serbia. [EU authority table](https://op.europa.eu/en/web/eu-vocabularies/countries-and-territories) · [OurAirports BKPR](https://ourairports.com/airports/BKPR/) · [Natural Earth pinned feature source](https://raw.githubusercontent.com/nvkelso/natural-earth-vector/v5.1.2/geojson/ne_50m_admin_0_countries.geojson). |

### Reproduce

Run the pilot as in [pilot README](../pilot/README.md), then run:

```sh
python3 research/dot/scripts/build_crosswalk.py \
  --cache "$tmp/cache" --report "$tmp/revalidate.json" \
  --out "$tmp/crosswalk.json" --results "$tmp/crosswalk-results.json"
python3 research/dot/scripts/test_issue3.py -v
```

For byte-identical reproduction pass the committed timestamp as `--snapshot-asof` and retain the same immutable pilot objects. Live pilot reruns have their own digest and observation time. No raw geometries or full source tables are included here.
