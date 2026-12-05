# Unit `crime` — research note

**Family:** Society · **Domain:** crime_justice · **Era:** 5 · **Sources:** 9

## What I covered

I mapped the open supply of crime, homicide, justice, prison and victimization data rather than any measurement levels.

- **Homicide, three modes:** UNODC's observed victim counts (`crime-001`), its regional/model estimates (`crime-002`), and the *Global Study on Homicide 2023* synthesis (`crime-003`). Keeping observed, estimated and narrative series separate is the main definitional trap in this domain.
- **Prisons:** UNODC's *Persons held* dataset and the other Prisons & Prisoners reports (`crime-009`, plus capacity, admissions and mortality series on the portal), and ICPR's *World Prison Brief* (`crime-004`). The World Prison Brief is the most accessible global cross-check on stock, rate, occupancy and remand shares.
- **Justice/convictions:** UNODC's Access & Functioning of Justice series (`crime-008`) for persons suspected, arrested, prosecuted, convicted and criminal-justice personnel.
- **Victimization:** the BJS *National Crime Victimization Survey* (`crime-007`) — the only source here that measures crime not reported to police.
- **Administrative police data:** Eurostat's joint UN-CTS/Eurostat collection (`crime-005`) for Europe, and FBI Crime Data Explorer/NIBRS (`crime-006`) for US agency-level incidents.

## What I missed

- **No global victimization-survey series.** The NCVS is the strongest victimization instrument I could open, but it is US-only and excludes under-12s, institutions and unhoused people outside households. I found no open global equivalent (e.g. a harmonized cross-national victimization survey) to substitute for it.
- **Subglobal crime data.** NIBRS and Eurostat give subnational detail, but only for the US and Europe respectively. Most of the world has country-year administrative counts, not incident data.
- **Individual country pages.** I verified the World Prison Brief landing page and the UNODC dataset pages, not every country profile or table. Country-level reporting years and definitions remain unchecked.
- **Justice pipeline depth.** I included convictions; I did not inspect prosecution, court-process or legal-aid datasets in detail.

## What looks shaky

1. **Licences.** I wrote `unknown` for most datasets rather than guess a CC-BY or public-domain label. UNODC, Eurostat, FBI and BJS all have reuse terms, but I did not read the specific ones. This is the field I would fix first.
2. **UNODC API scope.** I confirmed the read-only API works for the `hom-victim` report (long format, country/year/sex/age/dimension/source, paging, 120 requests/min). I did not confirm an equivalent API for `cjs-convicted` or the prisons bulk file; the API may be report-specific.
3. **Table extraction.** Several UNODC report pages are JavaScript fronts. I confirmed the pages and their navigation entries, but did not extract table rows, so the "latest period" for those datasets is a range, not a verified year.
4. **Temporal anchors.** `crime-002` and `crime-008` have `temporal_start: null` because I did not verify the first year of each series. `crime-001`'s 2013 start comes from the first observation the API returned.
5. **Quality grades are judgment.** Eurostat and BJS get A on the rubric's official-authority/regular-update/open-access test. UNODC, ICPR and the FBI get B: official or strong provenance, but voluntary reporting, varying definitions or non-universal coverage. No source here earns A on measurement quality alone.

## Gaps I recorded

- No open, comparable global incidence series (`no_open_access`).
- Subnational holes outside the US and Europe (`geographic_hole`).
- Classification drift across UN-CTS/ICCS, Eurostat and NIBRS, plus the US NIBRS transition (`definitional_drift`).
- Recording/reporting and survey-frame bias (`systematic_bias`).
- Annual lags of 12–24 months; no near-real-time global product (`not_fresh`).

## Contrasts worth keeping straight

- **Observed vs estimated homicide:** UNODC's own two products answer different questions. Estimates exist precisely where observation does not.
- **Police records vs victimization surveys:** the survey is not a more accurate version of police data; it measures a different population of incidents, including unreported ones.
- **Stock vs flow vs count:** prison population (stock on a date), admissions (flow), convictions (persons processed) and offences (events) are not interchangeable.

## What I would check next

Test the UNODC prisons XLSX and metadata PDF in a browser (they returned 404 to scripted curl), and exercise the `cjs-convicted` API filters to see whether an open machine-readable path exists beyond `hom-victim`. Then pull one country's reporting year from the World Prison Brief country page to confirm the currency assumption behind `crime-004`.