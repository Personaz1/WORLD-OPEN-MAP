# Costa Blanca: Torrevieja desalination, observed calendar 2025

**Map handoff.** In the existing Water / cities / agriculture story, add a separate
“2025 · reported volumes” view. Keep the 2023 20/20 hm³ administrative example and
the hypothetical capacity model separate; neither describes 2025 operations.
Use CHS data for the main card; compare MCT in a source note, not a second leg
of the same flow or a replacement for the CHS public-supply column. This is
historical research data, not a UI change.

| Publisher and scope | 2025 m³ | Share of CHS total |
| --- | ---: | ---: |
| CHS: reported distributed | 80,719,240 | 100% |
| CHS: designated for irrigation | 71,306,090 | 88.34% |
| CHS: supplied to MCT for regional public supply | 9,413,150 | 11.66% |
| MCT: Torrevieja entry in its desalinated-water accounts | 9,392,570 | not comparable |

The regional supply is not Torrevieja municipal or household use. CHS says
some irrigation-designated water was retained under precautionary measures,
so do not label it farm consumption. Its rounded production headline
(80.72 hm³) is not an extra observation on top of the distributed total.
CHS minus MCT is +20,580 m³ (0.22% of CHS's MCT figure); monthly differences
change sign. Neither report establishes why. Do not average, infer losses,
combine the publishers into a balance, or attribute these observations
causally to the 2023 decision. No pipe alignments or current facility state.

- [CHS annual report, TAB-04, pp. 44–45](https://www.chsegura.es/export/sites/chs/descargas/informaciongeneral/elorganismo/memoriaanual/docsdescarga/MEMORIA_CHS_2025.pdf#page=45).
  [CHS use terms](https://www.chsegura.es/es/aviso-legal/): the CHS extract is
  attributed to Confederación Hidrográfica del Segura and distributed
  under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
- [MCT 2025 report, §§4.2.1–2, p. 89](https://www.mct.es/documents/74411/0/Memoria%2Bde%2BGesti%C3%B3n%2Bdel%2BServicio%2Bde%2Bla%2BMCT%2B2025/62d54914-36d5-45b6-8b66-25ad9d30a8bb#page=89).
  The report's p. 2 notice permits reuse with source and last-update date
  if applicable; no generic license is inferred. Credit Mancomunidad de
  los Canales del Taibilla, 2025 report. Keep these two extracts under their
  respective terms, separate from application code.

Both PDF pages visually checked 2026-12-10. No source PDF bundled. To reproduce,
download the two reports linked above and run `python extract-water.py chs chs.pdf`
or `python extract-water.py mct mct.pdf` (Poppler required). The script checks
PDF byte lengths and SHA-256, 12 ordered unique months, each series against
the publisher's annual total, and each monthly CHS accounting identity.
For the map, divide m³ by 1,000,000 for hm³; keep raw integer values unchanged.
