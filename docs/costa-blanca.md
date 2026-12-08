# Costa Blanca regional story — first concentrated vertical slice

No separate application or duplicate world. The existing Cesium Connected Earth gains a regional story controller, available through the camera toolbar and the optional region=costa-blanca entry URL. It retains global navigation, existing imagery, national accounts and MapLibre street view. This is a geographically scoped enrichment, not a reconstruction of municipal accounts.

Eight rounded geographic reference anchors identify Alicante, Elche, Alicante–Elche airport, Guardamar, Torrevieja, Orihuela, La Mata lagoon and Torrevieja lagoon. The coordinates are approximate place anchors, not surveyed facility points. Seven documented relationships are rendered as illustrative links, with no route geometry or traffic estimates. Chapters group those links, dim other context nodes, and show explanatory movement only during playback. Bus pulses alternate direction; the salt process points from concentration to crystallisation. Reduced motion is respected. Street exploration uses the existing real vector renderer; wetland chapters open nearby Torrevieja rather than empty water. World reset exits the story. No tracking, real-time traffic, pipe alignment, historical reconstruction or estimated local consumption.

Sources accessed 2026-12-08:
- Aena, Alicante-Elche airport business data: https://www.aena.es/es/aerolineas/aeropuertos-y-destinos/nuestros-aeropuertos/alicante-elche-miguel-hernandez.html — around 20 million passenger movements in 2025, not distinct people or Torrevieja visitors.
- Aena bus connections: https://www.aena.es/es/alicante-elche-miguel-hernandez/como-llegar/autobus.html — C-6 Alicante, R11 Elche, Guardamar connection. No route alignment imported.
- Torrevieja tourism authority mobility: https://turismo.torrevieja.es/es/planifica/como-desplazarse — direct airport bus and regular Alicante intercity connection.
- Torrevieja tourism authority salt system: https://turismo.torrevieja.es/es/que-hacer/las-salinas — La Mata concentration, Torrevieja crystallisation/extraction, indicative roughly 500,000 tonnes/year, undated and not a yearly observation.
- Torrevieja tourism authority park: https://turismo.torrevieja.es/es/poi/parque-natural-de-las-lagunas-de-la-mata-torrevieja — 3,700 ha natural park. No legal boundary polygon imported.

All text paraphrased; each chapter and place links to its publisher. The local story is present-day reference information independent of the global historical year selector. No new large statistical archives; no paid services or inference. Next local work should prioritize visual legibility, local topography/real route geometry, and measured municipal inputs only where evidence permits.

## Water, cities and agriculture

Four chapters add the lower Segura, desalination as a complementary resource, the 2023 administrative allocation decision and irrigation return water near the coast. The documented April 26, 2023 request was 20 hm³ for public supply out of an authorized annual maximum of 40 hm³; the remaining 20 hm³ were released to transfer-dependent irrigators. The graphic represents that particular administrative decision, not observed delivery, total plant production, current supply or allocations to individual municipalities. The Orihuela–Guardamar line is a schematic lower-river relationship and not the channel geometry. No facility coordinates, pipeline paths or inferred deliveries are introduced. Camera framing varies by chapter; place selection offers independent focus. Playback toggles existing markers without rebuilding primitives and pauses when outside the displayed region.

Sources:
- https://www.orihuela.es/servicios-basicos/medio-ambiente/el-rio-segura/
- https://www.acuamed.es/actuaciones/alicante-planta-desaladora-para-garantizar-los-regadios-del-trasvase-tajo-segura-torrevieja/
- https://www.chsegura.es/es/confederacion/prensa-publicaciones-y-difusion/noticias/La-CHS-tramita-la-peticion-de-la-MCT-de-20-hm3-de-agua-para-abastecimiento-procedentes-de-la-desaladora-de-Torrevieja/
- https://www.chsegura.es/va/confederacion/prensa-publicaciones-y-difusion/noticias/La-CHS-ha-venido-actuando-en-la-desembocadura-del-Rio-Segura-como-una-muestra-mas-del-compromiso-del-organismo-de-cuenca-con-la-Vega-Baja./

No browser run or server start on the user's Mac. Browser acceptance for this iteration remains pending.

## Inspectable regional network

The overview chapter displays all seven admitted relationships, with no inferred bus routes or river paths. Select a place to list its documented incoming/outgoing or bidirectional connections. Select a relationship from the list or pick its map line to pause playback and frame both endpoints. Sources stay attached to relationships. Regional playback requests extra frames at intervals of at least 67 ms, stops when paused, and suspends the animation clock when hidden or outside the region. Cesium itself can still render at other rates during normal camera interaction and tile loading; this is not a measured total-GPU performance result.

The pinned Natural Earth 1:10m water archive was inspected; it has no named Segura, Torrevieja or La Mata feature and no retained vertices within the tested local extent (-1.08,-0.45 longitude; 37.85,38.36 latitude). The river relationship remains schematic. IGN IGR-Hidrografía is a candidate for detailed geometry: https://www.ign.es/web/seccion-hidrografia. Its WMS capabilities could not be retrieved from the current environment; no unverified overlay or geometry is admitted. No browser run or server start on the user's Mac.

## Municipal population — quantitative map mode

Added a population chapter to the existing regional menu with five municipality anchors and no inferred flows. Circle area is proportional to the registered population; the comparison bars use the same dated counts, with a linear width scale. Selecting a city displays its count and source. The sum (813,435) covers only the five distinct municipalities, not Costa Blanca as a whole; the airport and lagoons are not independent population units. Municipality counts include territory beyond the urban core (notably Orihuela). The snapshot does not respond to the global historical time slider and is explicitly dated 1 January 2025, not a 2026 estimate.

Source: INE Padrón table 2856, https://www.ine.es/jaxiT3/Tabla.htm?t=2856; figures and municipality codes transcribed from https://inestats.es/provincias/alicante (accessed 2026-12-08). The 2025 administrative figures are defined by https://www.boe.es/buscar/doc.php?id=BOE-A-2025-25362. Primary INE table and API payload could not be retrieved in this session; evidence is explicitly marked as a secondary transcription, not a verified primary ingestion. No census figures mixed in. A newer release exists; this is a fixed baseline, not a latest-data claim. Pure model tests added; browser and Node test execution not performed in this iteration. No server or process started on the owner's Mac.

## Seasonal pressure — Torrevieja

Three new chapters in the same regional map separate hotel observations, historical water demand and arithmetic demand sensitivity. Seven 2025 months of hotel nights are transcribed from the independently published INE EOH tabulation at https://ocupacionhotelera.online/puntos-turisticos/torrevieja/ (accessed 2026-12-08); source catalogue: https://datos.gob.es/es/catalogo/ea0042823-pernoctaciones-de-los-viajeros-por-puntos-turisticos-y-meses-eoh-identificador-api-59876. Missing months remain null, the sum is only for seven months, and nights divided by days gives mean occupied hotel places, not unique visitors or total population. Direct INE raw data not verified. The Torrevieja municipal report dated 2024-10-03, https://torrevieja.es/va/node/8097, records an approximate peak of 47,000 m³ on 2024-08-12 and an equivalent population above 460,000 using 100 litres/person/day. This is a consumption-equivalent estimate rather than a count; no dubious waste tonnage from the report was imported. Scenario controls compute demand = assumed people × litres/day ÷ 1000 and compare it with the historical peak, not system capacity. No links, supply deficits or causal tourism estimates are fabricated. No new external service or server process. Unit tests added; browser/Node execution pending.
