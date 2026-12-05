# energy-access — source inventory

**Unit:** energy-access · **Family:** Material · **Domain:** energy_access · **Era:** 5
**Scope:** electricity access, clean cooking, energy consumption and energy poverty. Global and country-level, with subnational only where a source provides it.
**Sources:** 9 (minimum 6). All nine were loaded at their landing page or API endpoint; every `verified: true` means I opened the URL and confirmed it is the source described.

## What the inventory covers

The domain splits into three measurement families, plus a monitoring frame that should not be collapsed into them:

1. **Connection and access shares.** World Bank WDI is the country-level workhorse: `EG.ELC.ACCS.ZS` for electricity access and `EG.CFT.ACCS.ZS` for clean cooking access, both annual and both API-queryable; the electricity indicator page carries 2024 values. Our World in Data's compiled grapher is a derivative of the same World Bank/Global Electrification Database stream, with CSV and API access and an explicit gloss of "basic access" as a source that can provide basic lighting and about four hours of phone or radio charging a day. The UN SDG API exposes the official 7.1.1 and 7.1.2 observations with data-nature flags and uncertainty bounds (18,825 elements for 7.1.1 and 16,275 for 7.1.2).
2. **Clean cooking.** WHO GHO's `PHE_HHAIR_PROP_POP_CLEAN_FUELS` is the modelled estimate series (2000-2023), built from the WHO Household Energy Database. That database is the underlying survey and census compilation — MICS and LSMS-type surveys, censuses, and some stove-type, fuel-collection and health-exposure items — and it is the only row in this set where the primary survey evidence is catalogued rather than modelled.
3. **Supply and consumption.** UNSD's *Energy Statistics Yearbook 2023* gives production, trade, supply and total/final consumption by fuel and for electricity and heat for more than 200 countries and areas, 2020-2023. It is useful for the "connection is not consumption" distinction, but it contains no access indicator at all.
4. **Monitoring frame.** The IEA *Tracking SDG7: The Energy Progress Report, 2026* is the annual five-custodian synthesis (IEA, IRENA, UN DESA/UNSD, World Bank, WHO). The IEA *SDG7 Database* is the free historical time series: 2000-2022 in five-year increments, over 100 countries, CC BY 4.0, updated in principle annually but last filed in September 2023. It is the clearest published statement of the clean-cooking definition (LPG, electricity, ethanol, biogas, and improved biomass at ISO tier 1 or above) and the weakest link in vintage.

## Definitions that must not be blurred

- **Access is not one thing.** WDI and OWID ask whether a household has an electricity source that can provide a basic service. That is not reliability, power quality, affordability, or whether the connection is used. A country can be "connected" and still have poor supply.
- **Clean cooking is not one fuel list.** WHO's definition is emission-based and excludes unprocessed coal and kerosene; the IEA database adds improved biomass at ISO tier 1 or above. A series that counts only LPG, electricity and other modern fuels will report a lower clean-cooking share for the same country.
- **Consumption is not access.** UNSD final or primary consumption, and any generation-side series, say how much energy flows, not who has a connection.
- **Energy poverty has no official open indicator in this set.** It is inferred from access plus consumption plus expenditure or affordability, and none of these sources measures affordability directly. The honest unit is a constructed measure, not a dataset.

## Verification and limits

I loaded every landing page or API endpoint used. The World Bank, UN SDG, OWID and WHO indicator-catalog endpoints returned real JSON; the indicator and report pages were read as rendered pages. I did not download a dataset, call .Stat Suite, or test a bulk export, so access mechanics are page-level claims except where an API returned data. The World Bank HTML page for clean cooking returns a bot challenge to automated fetching, so that row uses the verified API endpoint instead.

## Where the supply is weak

- **Subnational is the structural hole.** Every verified series is country-level. The only subnational evidence is household surveys, which are not integrated into a common open layer. A country map of access will hide large internal variation, including informal settlements.
- **The IEA database is a historical baseline.** It stops in 2022 and moves in five-year steps while WDI and the UN API carry 2023-2024. It is strong for definitions and long-run comparison, weak for current monitoring.
- **No affordability or reliability measurement.** No source in this set measures whether people can pay, how often supply fails, or whether the connection is used. "Energy poverty" cannot be read off any single row.
- **Survey dependence.** In data-poor countries, access and clean-cooking figures rest on models calibrated to whatever surveys exist. Both the GHO and UN API surfaces expose uncertainty or data-nature flags, which is the honest way to show it; a bare percentage is not.
- **The UNSD Yearbook is supply-side.** Authoritative and free, but it cannot answer an access question; it is context, not measurement.

## What looks shaky

- **Vintage mixing.** The IEA database (2022) and the WDI/UN series (2023-2024) are the same custodian family but not the same vintage. Splicing them without reconciliation manufactures a trend.
- **Definitional breadth.** IEA clean cooking includes tier-1 improved biomass; a reader comparing it with a donor "modern cooking" indicator will see a spurious gap.
- **WHO HED is heterogeneous.** It is a survey compilation, not a model; point-in-time survey years and uneven country coverage mean it should not be read as a continuous annual series. The landing page states no vintage or update cadence, which is itself a limitation.
- **OWID is a derivative.** Transparent and useful, but it inherits WDI/GED definitional choices and adds its own basic-service gloss; for publication, trace to WDI.

## Gap and contradiction log

Five gap rows cover the subnational hole, definitional drift between connection and service quality, the 2022 ceiling in the IEA database, the absence of an affordability/energy-poverty measure, and self-report bias in clean cooking. Two contradictions are recorded: the IEA database's tier-1 biomass inclusion versus modern-fuel-only series, and the 2022 versus 2023-2024 vintage gap. Neither is a substantive disagreement where the underlying estimates exist; both are definition or vintage conflicts that must be stated, not smoothed over.

## What I would check next

Test whether the IEA .Stat Suite exposes a documented API and whether a 2025 or 2026 vintage of the SDG7 database has been published; and pull the official 7.1.1/7.1.2 metadata definitions to compare the electricity and clean-cooking thresholds with the WDI series.