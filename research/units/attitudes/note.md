# attitudes — Society / attitudes / era 3

**Scope of this unit:** open data on values, trust, happiness, discrimination and public opinion at global and country level, produced by surveys.

**Coverage in this batch (10 sources):** two large value programmes (World Values Survey 1981–2022; European Values Study 1981–2020), the pan-European European Social Survey (2002–, rounds 1–12 plus a CRONOS-3 panel), four regional opinion programmes (Afrobarometer, Arab Barometer, Latinobarómetro, Eurobarometer), Gallup World Poll (2005–), Pew's cross-national surveys, and the World Happiness Report (2012–) as the derived, widely cited product.

**What is strong**

- **Values and attitudes:** WVS and EVS are the only programmes with genuinely long, harmonized time series on core values; ESS adds rigorous probability sampling, self-completion modules and a strong correction/edition culture in a narrower European frame.
- **Trust:** measured by all of them, but with different objects (parliament, government, courts, neighbours). WVS and ESS are the most consistent for trend work; Eurobarometer is the best for EU-wide special-topic waves.
- **Happiness:** only WHR/Gallup supply a comparable 0–10 life-evaluation series across many countries; WHR data are free derived files, while the underlying World Poll is tiered.
- **Discrimination:** present as item sets in WVS, ESS, Eurobarometer and the barometers, not as a stand-alone open dataset. It is measured as perceived discrimination/experience, rarely as incidence with a defined reference group, so cross-country levels should be treated as indicative only.
- **Public opinion:** Afrobarometer (44 countries), Arab Barometer (16 MENA countries), Latinobarómetro (18 countries) and Pew fill regional gaps that WVS/EVS/ESS cannot cover.

**Where it breaks**

1. **Geography.** Coverage follows survey infrastructure, not need. Authoritarian, conflict-affected and very-low-income states are absent or sampled through non-probability frames; absence is correlated with the very attitudes the project may care about.
2. **Mode and sampling.** Face-to-face vs telephone vs online self-completion, and probability vs quota samples, change both levels and trends. Several programmes also show falling response rates. Any trend break should be tested against a mode change before being read as a real shift.
3. **Definitions.** "Trust" is asked about different institutions; "happiness" mixes life evaluation, satisfaction and affect. WVS/EVS/ESS share core items but rotate modules, and WHR aggregates Gallup data into three-year averages, so levels are not interchangeable across rows.
4. **Sensitivity.** Discrimination, crime and corruption items carry non-response and social-desirability bias, and underreport in contexts where admitting experience is costly.
5. **Access.** WVS, EVS and ESS require registration; Gallup is freemium; Afrobarometer, Latinobarómetro and Arab Barometer are free but their redistribution and reuse terms are only partly documented on the pages I opened.

**Not covered / deliberately skipped**

No dedicated discrimination dataset (e.g. an EU fundamental-rights survey microdata entry) is included: I did not open one and would rather leave a gap than add a source I had not verified. World Risk Poll (Lloyd's Register Foundation) was reachable neither through the extraction endpoint nor the browser in the time available, so it is not listed.

**What I would check next**

Test the ESS Data Portal's registration, bulk download and API path, and read its data-access policy for redistribution terms. Then open the Gallup public-datasets page linked from `worldhappiness.report/data-sharing/` to confirm which World Poll files are free and under what licence, and check the Arab Barometer methodology pages for the series start year and mode history.