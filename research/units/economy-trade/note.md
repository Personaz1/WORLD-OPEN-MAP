# economy-trade — trade flows, commodities, tariffs, supply chains

**Unit:** `economy-trade` · **Family:** Economic · **Domain:** trade · **Era:** 2 · **Sources:** 12 (11 verified, 1 unverified — network-level bot block)

## What the unit covers

Merchandise and commercial-services trade flows, commodity-level detail, tariffs and non-tariff measures, and the supply-chain lenses that sit on top of reported flows. The inventory is deliberately split between primary reporters/standards and derived platforms, because the same trade pair can look different depending on who reports it and how it is valued.

## Source map

| Source | Role | Grade | Verified |
|---|---|---|---|
| UN Comtrade | Primary global flows by reporter, partner, product; goods HS + services EBOPS; monthly and annual | A | Yes |
| WTO Stats | Official WTO trade and tariff time series (annual, quarterly, monthly) | A | Yes |
| WTO Tariff & Trade Data | Applied/bound tariffs and import data for 150+ economies; IDB/CTS plus ADB | A | Yes |
| US Census Bureau | National customs reporter: goods/services by country, commodity, end use, related party | A | Yes |
| IMF IMTS (formerly DOTS) | Merchandise trade by partner country on the IMF Data platform | A | Yes |
| WITS | Country trade, tariff and NTM indicators and policy tools | B | Yes |
| MACMAP | Tariffs, TRQs, trade remedies and NTMs by good and market; 400+ agreements | B | Yes |
| WCO HS | Classification standard, not a data series; 5,000+ groups, 6-digit, 200+ economies | B | Yes |
| OEC | Derived trade profiles, complexity and tariff-simulation tools; API and custom tables | B | Yes |
| UNCTAD Data Hub | UNCTADstat indicators plus trade/investment policy and agreement databases | B | Yes |
| World Bank LPI | Logistics and customs performance from a logistics-professional survey | B | Yes |
| ITC Trade Map | Country trade and market-intelligence portal | B | No — HTTP 403 Cloudflare challenge on every path |

## The definitions that change the answer

**Reporter versus mirror.** An exporter records FOB exports; an importer typically records CIF imports. The same bilateral pair therefore differs by freight, insurance and reporting convention, and neither side is "wrong". Use reporter data for the reporting economy's own position, and never add or difference an export value against its mirror import value as if they were a matched identity.

**Customs versus balance of payments.** Customs records are clearance-based and cover a particular transaction set; BOP records are ownership- and residence-based and handle special items differently. The US page's gold-adjustment notice is a small, concrete example: a BOP adjustment for gold imports moves the two measures in opposite directions. Cross-check any discrepancy against the producing agency's notes before calling it a data error.

**Tariff concepts.** Bound rates are legally agreed ceilings; applied rates are what is actually charged; preferential rates depend on an agreement and rules of origin; MFN is the baseline. A tariff schedule is not a duty-paid series. TRQs, contingent safeguards and anti-dumping duties also affect effective market access but are not simple ad valorem lines.

**Classification drift.** The HS is amended every five to six years and changes six-digit codes, so a series crossing an edition boundary is not strictly comparable without a concordance. National lines, legal notes and binding rulings sit above the international six-digit level and are where a lot of real tariff detail lives.

**Non-tariff measures.** NTMs are the weakest link in the open inventory. Counts are uneven across sources, some records are project-based or self-reported, and a zero in one database means "not recorded there", not "no measure exists".

**Supply chains are not flows.** The LPI is a perception survey of logistics professionals, not transaction data; OEC and UNCTAD-derived profiles inherit reporter errors and classification revisions. Neither measures value added at a border. OECD TiVA / EU–WTO TiVA would be the natural value-added complement, but I did not verify a current TiVA data page in this batch.

## Access and licensing reality

- Comtrade: portal, API and bulk files, but bulk files and higher API limits are positioned as premium; confirm the current tier before building a pipeline.
- WTO Tariff & Trade Data: IDB/CTS dissemination is restricted under Annex 4 of decision G/MA/367; users must agree to conditions. ADB downloads have different provenance and need tracing.
- Trade Map: the portal is live but returns a Cloudflare bot-management challenge — HTTP 403, `cf-mitigated: challenge`, body "Just a moment... Enable JavaScript and cookies to continue" — on both `trademap.org` and `www.trademap.org`, over https and http, and on every path I tried (`/`, `/index.aspx`, `/TMModev.aspx`, `/en-US/TradeMap`, `/en-US/Default.aspx`), from plain HTTP with full browser headers and from a headless browser. That is bot mitigation, not a dead service, and no content could be retrieved, so the row stays `verified: false` with that reason recorded. I probed whether a substitute was warranted: the unit already holds UN Comtrade, WTO Stats, WTO Tariff & Trade Data and IMF IMTS for the flow dimension, Eurostat Comext returned a "Server temporarily unavailable" page, and CEPII's BACI data path returned 404, so no replacement source was added. ITC's own site is behind the same challenge, so the producer's description could not be used to corroborate the row either.
- OEC and Trade Map are freemium/account-based for downloads; MACMAP and WITS are free but some analysis or bulk access requires registration.
- Licenses are often "unknown" rather than clean CC-BY. That is a finding, not a gap in the research: several platforms restate producer data without publishing a single machine-readable license.

## Gaps recorded

Three structured gaps: reporter/mirror definitional drift (IMF IMTS row); systematic NTM coverage bias (MACMAP row); and the absence of open country-level customs, rules-of-origin and NTM administrative detail (WITS row). The note flags the same issue in prose: NTM counts are indicative, and a source's silence is not evidence of no barrier.

## What I would check next

1. Exercise the Comtrade and IMF IMTS APIs on a small query to pin down endpoints, keys and rate limits.
2. Confirm whether WTO Tariff & Trade Data requires account acceptance for IDB/CTS versus ADB downloads, and whether the ADB raw download carries a usable license.
3. Retry Eurostat Comext through a browser; the direct fetch returned a "Server temporarily unavailable" page, and EU regional trade data would fill the regional gap left by the global reporters.
4. Re-test Trade Map in a normal interactive browser or a Cloudflare-aware session. The block is bot mitigation on every path, so a real browser may reach it and settle whether its market-intelligence layer adds anything the existing flow rows do not; until then the row stays unverified.