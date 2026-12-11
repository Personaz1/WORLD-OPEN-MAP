# Lower Segura: attributed reach for the existing Costa Blanca story

Use [lower-segura.geojson](lower-segura.geojson) instead of the schematic
Orihuela–Guardamar straight segment. It is an IGN network line, not a pipe,
desalination route, bank polygon or surveyed navigable channel. Use the
original water story; no new application, local service or UI change.

## Geometry

- [IDEE / IGN WaterCourseLink](https://api-features.idee.es/collections/watercourselink?f=html),
  [API licence CC BY 4.0](https://api-features.idee.es/?f=html). Credit Instituto
  Geográfico Nacional (IGN) / IDEE and mark the subset and 2D rounding. The
  20 directed links start west of central Orihuela, run past Rojales and
  terminate at the mapped Guardamar outlet. WGS84 GeoJSON longitude/latitude;
  preserve link IDs. Link endpoints and node IDs agree for every join; no
  gaps were bridged. This subset is not the whole designated water body.
- The IGN field `ficticio` is retained: this is a hydrographic **network axis**
  representation; do not imply a surveyed bank, current conditions, or
  measurements along every vertex.
- A [CHS layer 80](https://www.chsegura.es/server/rest/services/VISOR_CHSIC3/VISOR_PUBLICO_ETRS89_v5_vectorial_dinamico/MapServer/80)
  GET on exact ID `ES070MSPF002080116` verified a 29-part reference geometry.
  It only anchors the choice at parallel links: the selected branch is
  within 27.8 m of CHS at every retained vertex, not a cross-agency accuracy
  guarantee. The CHS service attribute is 49.299 km for the full feature;
  the [approved plan](https://www.chsegura.es/export/sites/chs/descargas/planificacionydma/planificacion21-27/docsdescarga/docplan2227BOE/A01_masas_hmwb_aw/Anejo_01_masas_artificiales.pdf#page=61)
  reports 49.04 km. Do not copy either length into the displayed subset.
  [CHS cartography terms](https://www.chsegura.es/es/cuenca/cartografia/condiciones-de-uso-y-descarga-de-los-mapas/)
  restrict commercial redistribution; no CHS geometry is bundled.

## Historical station replay (link only for now)

The [CEDEX Segura archive index](https://ceh.cedex.es/anuarioaforos/SEGURA_csv.asp)
links the 2021–2022 archive's monthly CSV. Rechecked September–November 2010
for [Orihuela 7128](https://ceh.cedex.es/AnuarioAforos/afo/estaf-datos_mes.asp?indroea=7128),
[Rojales 7129](https://ceh.cedex.es/AnuarioAforos/afo/estaf-datos_mes.asp?indroea=7129)
and [Guardamar–San Antonio 7030](https://ceh.cedex.es/anuarioaforos/afo/estaf-datos_mes.asp?indroea=7030).
Eight station-months exist: Orihuela October is absent, whereas Guardamar
October has a reported zero. San Antonio is not the river mouth. Use monthly
means (`qmedmes`, m³/s), not peaks. Calendar conversion checked against the
publisher's monthly volume (0.003 hm³ tolerance).
The [CEH reuse notice](https://ceh.cedex.es/web/aviso_legal.htm) is restrictive
and an archive-specific open redistribution grant was not confirmed. No
numerical station fixture is bundled or recommended for a public view yet.

If rights are verified, show archived station badges with a clear month,
explicit missing indicator, and separate zero. Do not infer withdrawals
from differences between gauges; ecological planning minima are not
observations. Keep 2025 desalination and river discharge separate.

## Reproduction

Observed 2026-12-11. Use the IGN source URL in the fixture; download CHS
layer 80 `/query` with `where=EUMSPFCOD='ES070MSPF002080116'`,
`outFields=EUMSPFCOD,MSPF_NAME,LONG_KM`, `returnGeometry=true`, `outSR=4326`,
`f=geojson`. Run `python verify.py --ign ign.json --chs chs.json`
or `python verify.py --cedex mensual_a_v.csv` with the respective original
downloads retained locally. A changed input hash fails closed. No PDF,
live feeds, unlicensed geometry or source archive needed at runtime.
