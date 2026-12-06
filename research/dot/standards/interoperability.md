# Идентификаторы и стандарты обмена

## Модель географии

`place_id` неизменен только внутри проекта. Внешние ссылки: `place_xref(namespace, code, dataset_version, place_id, valid_from, valid_to, relation, source_url)`; геометрия: `geometry_version(place_id, boundary_model, valid_from, valid_to, geom, source, license)`. Отношения `exact | approximate | overlapping | unresolved`; при нескольких кандидатах не выбирать молча. Типы `country | territory | subdivision | aggregate | historical_entity`; не соединять по имени, центроиду или H3-ячейке. Связывать историческое наблюдение с версией границ того периода либо показывать явный пересчёт.

| Представление | Правило |
|---|---|
| [ISO 3166](https://www.iso.org/iso-3166-country-codes.html) | ISO 3166-1 alpha-2/-3/numeric для стран и территорий; -2 для подразделений; -3 для ранее использовавшихся наименований. Хранить namespace, версию, даты действия. Внутренние и провайдерские коды не маркировать ISO. |
| [UN M49](https://unstats.un.org/unsd/methodology/m49/) · [Таблица](https://unstats.un.org/unsd/methodology/m49/overview/) | Строка из трёх цифр, включая нули (`001` мир, `004` Афганистан). Региональный агрегат не считать государством; классификация не определяет суверенитет. |
| [Wikidata QID](https://www.wikidata.org/wiki/Wikidata:Identifiers) | Ссылка на понятие, имена и связи, не политический статус и не геометрия. Сохранять исходный и канонический QID после перенаправлений, проверять тип и даты. |
| [H3](https://h3geo.org/docs/api/indexing/) · [Разрешение и площадь](https://h3geo.org/docs/core-library/restable/) · [Полигоны](https://h3geo.org/docs/api/regions/) | Сетка для агрегации; хранить hex-строкой, не JS Number, с разрешением 0–15. Площади ячеек различаются. API часто принимает lat/lon, GeoJSON lon/lat. polygonToCells по центру не заменяет точный point-in-polygon. |

## Поток данных

| Стандарт | Профиль |
|---|---|
| [GeoJSON / RFC 7946](https://www.rfc-editor.org/rfc/rfc7946.html) | CRS84, [lon,lat,optional height], градусы, без нестандартного поля crs. Нормализовать ориентацию колец, разрезать антимеридиан при экспорте; antimeridian bbox может иметь east < west. |
| [GeoParquet 1.1](https://geoparquet.org/releases/v1.1.0/) | Пакетное хранение: WKB, geo metadata и primary_column; CRS в PROJJSON. Отсутствующий crs означает CRS84, явный null означает неизвестный CRS, без молчаливой перепроекции. Проверять геометрические типы и совместимость движков. |
| [STAC](https://www.ogc.org/standards/stac/) · [Item Search](https://docs.ogc.org/cs/25-005/25-005.html) | Collection описывает продукт; Item экземпляр с временем, геометрией и assets. Ключ provider/collection/id; conformance, bbox или intersects, datetime, collections, next. Не хранить подписанные URL, проверять отдельно индекс, бинарный доступ и права. |
| [SDMX REST API](https://docs.sdmx.org/latest/rest_api/) | Dataflow + DSD + codelists; порядок измерений часть контракта; ключ provider/agency/flow/version/dimension key. Хранить частоту, единицы, множитель, статус и пересмотры. Шаблоны 2.1/3.0 не взаимозаменяемы. |
| [OGC Features Core](https://docs.ogc.org/is/17-069r4/17-069r4.html) · [Tiles Core](https://docs.ogc.org/is/20-057/20-057.html) | Читать conformance, collections, items и пагинацию next. bbox/datetime/limit по объявленному профилю. Tiles это представление по tile matrix set; проверять CRS и матрицу, строки/колонки и media type. Не принимать тайлы за исходные наблюдения. |

Контрольные случаи: ведущие нули M49, перекрывающиеся границы, разрыв через ±180°, порядок осей GeoJSON/H3, WKB round-trip, пагинация STAC/OGC, различие отсутствующего и нулевого наблюдения, изменение единиц или версии DSD, исторический кроссворк с явной методологией.
