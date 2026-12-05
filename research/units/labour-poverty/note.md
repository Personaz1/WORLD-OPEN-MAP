# labour-poverty — employment, wages, informal work, poverty and inequality

**Unit:** labour-poverty · **Family:** Economic · **Domain:** labour_poverty · **Era:** 3 · **Sources:** 9 (all loaded and confirmed) · **Status:** complete

## What this unit covers

The unit maps the open-data supply behind four linked questions: who is employed and on what terms; what workers are paid; how much work is informal; and how poverty and inequality are measured. Coverage is global first, with European and U.S. national series where they are the primary producers. Wage data are deliberately separated from income and consumption data: wage averages cover employees, while poverty and inequality sources use household income or consumption, and the two are not interchangeable. Multidimensional poverty is included because it answers a different question from monetary poverty, not as a substitute for it. Cause-specific mortality, social protection and finance/aid are outside this unit.

## Sources

| ID | Source | Publisher | Type | Coverage | Grade |
|---|---|---|---|---|---|
| labour-poverty-001 | ILOSTAT | International Labour Organization, Department of Statistics | Portal (data tools, downloads, bulk) | ILO member countries/areas; global and regional aggregates; annual, survey and modelled series | A |
| labour-poverty-002 | Global Wage Report 2024-25 | International Labour Organization | Report (PDF, executive summary, XLSX dataset) | Countries and regions worldwide; 2006 onward for the inequality series; edition published 28 Nov 2024 | A |
| labour-poverty-003 | Poverty and Inequality Platform (PIP) | World Bank | Portal (calculator, country profiles, API documented, microdata platform) | 170+ economies; global, regional and country aggregates; some subnational; annual, 1990 onward with 2026 nowcasts | A |
| labour-poverty-004 | OECD Income and Wealth Distribution Databases (IDD/WDD) | OECD | Portal (Data Explorer, SDMX/API, Excel key indicators) | OECD and partner countries; IDD 2012 onward under the current definition; WDD updated every two to three years | B |
| labour-poverty-005 | Women and men in the informal economy: A statistical picture (third edition), 2018 | International Labour Organization | Report (PDF, statistical brief) | 107 countries, about 86% of world employment; 2016 reference year for global/regional estimates | C |
| labour-poverty-006 | Global Multidimensional Poverty Index (global MPI) | OPHI with the UNDP Human Development Report Office | Portal (release pages, methodology, data downloads) | 108 developing countries/areas; annual statistical update; 2026 edition | B |
| labour-poverty-007 | World Inequality Database (WID.world) | World Inequality Lab | Portal (web app, API, bulk downloads, methodology library) | Most countries worldwide plus global and regional aggregates; long historical series | B |
| labour-poverty-008 | Current Population Survey (CPS) — Labour Force Statistics | U.S. Bureau of Labor Statistics | Portal (monthly/annual tables, data files) | United States; national and some state/metro tables; monthly | A |
| labour-poverty-009 | EU-SILC income and living conditions datasets | Eurostat, European Commission | Portal (thematic data page, data browser, bulk, SDMX/API) | EU-27 and participating/neighbour countries; annual, as transmitted and validated | B |

Access is free with no login or payment for any row. Licence is recorded as `unknown` for most portals rather than guessed, because the pages state reuse terms at the dataset or API level rather than on the landing page. The BLS row is the exception: U.S. government works are public domain, subject to the specific page.

## What is strong

- **ILOSTAT (001)** is the anchor for global labour-market definition and coverage: it explicitly distinguishes ILO/ICLS definitions, survey-based and modelled estimates, and older versus current labour-force definitions. Its weakness is that it is a compilation layer, not the underlying microdata.
- **PIP (003)** is the strongest single entry for comparable cross-country monetary poverty and inequality, with documented lines, PPP vintage and a nowcast series that distinguishes historical estimates from recent extrapolations. Its country coverage and survey frequency are the binding constraints.
- **Global Wage Report 2024-25 (002)** is the best open source for wage *distribution* and real wage growth, not just average wages; the downloadable XLSX is more traceable than the report's charts.
- **The OECD IDD/WDD (004)** is the best harmonised high-income and partner-country series for Gini, income shares and relative poverty, with a separate wealth database.
- **WID.world (007)** is the only source here that deliberately combines fiscal data with surveys and national accounts to reach top incomes and wealth; its long historical series are not matched elsewhere in the unit.

## Where it breaks

1. **Informal and platform work are the weakest link.** The ILO 2018 statistical picture is the only dedicated global treatment in the unit, and it is a 2016-data, one-off publication. ILOSTAT carries informal-employment indicators, but definitions vary by country and platform work is often folded into self-employment. There is no open source in this unit with a single harmonised global definition of informal or gig work.
2. **Wage averages exclude the self-employed.** The Global Wage Report and most national wage series cover employees or wage and salary workers. In many low-income countries that is a minority of employment, so wage evidence systematically understates the earnings distribution.
3. **Survey-based poverty and inequality understate the top.** PIP, OECD and Eurostat rely largely on household surveys, which are known to underreport top incomes and wealth. WID corrects for this using fiscal data, which makes its top shares differ from the others by design rather than by mistake.
4. **Model versus observation.** PIP, ILOSTAT, the global MPI and WID all mix survey observations with modelling, imputation and projection. Divergence between them is often methodological. The MPI's 2026 figures are also a different construct from a monetary headcount and should not be netted against them.
5. **Coverage holes.** PIP covers 170+ economies but not all; OECD covers its network, leaving much of low- and middle-income Africa and South Asia thin or absent; ILOSTAT and Eurostat are strong where statistical capacity is strong. Subnational coverage is partial almost everywhere.
6. **Freshness is uneven.** The 2018 ILO publication has no regular update and its reference year is 2016. PIP and ILOSTAT refresh more often but still lag fieldwork. WID updates continuously with no single global release date.

## Contradictions recorded

- ILO harmonised estimates versus a country's own labour force survey: adjustment, modelling and projection can change the same country-year.
- World Bank monetary poverty at the $2.15 line versus the global MPI: a fixed per-day welfare threshold versus a weighted count of deprivations; they need not move together.
- WID top shares versus OECD/PIP survey-based shares: fiscal corrections and source mix produce different top-income estimates for the same country and year.
- Eurostat at-risk-of-poverty (relative EU-SILC threshold) versus World Bank absolute international lines: different welfare concepts and price bases, not comparable levels.

## Verification log

All nine URLs were opened and confirmed to be the source described. I loaded the ILOSTAT homepage and its data-tools page, the PIP homepage, the OECD IDD/WDD page, the Global Wage Report page, the 2018 ILO informal-economy publication page, the WID data page, the OPHI global MPI page, the BLS CPS page and the Eurostat income-and-living-conditions data page. No API was called and no bulk file was downloaded, so machine-readable access is recorded from the pages' own claims. The PIP `/api` page returned no content to automated fetch, so the PIP API is described as documented but untested. The earlier OECD data-explorer URL from search results was not used; the canonical dataset page was used instead.

## What I would check next

Run one small query through the ILOSTAT, PIP and OECD SDMX APIs to confirm endpoints, required parameters, rate limits and the licence of machine-readable files, then compare a single country-year across ILOSTAT and the underlying national survey. Separately, confirm the current global MPI release and data vintage, and check whether PIP's API is reachable for automated use before relying on it in a build.

## Files

- `sources.json` — 9 source rows, 5 structured gaps, 4 recorded contradictions.