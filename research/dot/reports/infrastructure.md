# Ресурсы и эксплуатация

Плановые ориентиры, не измерения и не требования производителей. Допущения: 5–10 слоёв, уровни 0–8 для глобального обзора, агрегаты, без полного зеркала OSM/AIS/растров.

| Профиль | Стартовый бюджет | Граница применимости |
|---|---|---|
| Статический фронтенд + PMTiles | HTTPS-хост с Range; без выделенной БД. При самостоятельном хостинге: 1 vCPU, 1 GiB RAM, 20 GiB SSD | Сборка отдельно, только готовые тайлы и небольшие JSON |
| Пакетный ETL | 2 vCPU, 8 GiB RAM, 60 GiB SSD; одна тяжёлая сборка | <10 GiB входа за цикл; DuckDB 2 потока, memory_limit=3GB как старт, spill на SSD; параметр не строгий предел RSS |
| Динамические тайлы, если измерен спрос | 4 vCPU, 16 GiB RAM, 150 GiB SSD как старт для PostGIS/Martin | Пространственные индексы, увеличивать по фактической конкуренции и времени ответов |

[PMTiles](https://docs.protomaps.com/pmtiles/) читает byte ranges: проверить 206/Content-Range, ETag, HTTPS, CORS и CDN; имя архивов включает версию, манифест переключается только после полной загрузки версии. [DuckDB environment](https://duckdb.org/docs/stable/guides/performance/environment) и [tuning](https://duckdb.org/docs/stable/guides/performance/how_to_tune_workloads); [Martin](https://maplibre.org/martin/using/) и [PostGIS MVT](https://postgis.net/docs/ST_AsMVT.html).

Оценка диска: raw + staging + spill + текущий релиз + предыдущий релиз + резерв. 5 000 сессий в месяц × 2 MB видимых данных ≈ 10 GB клиентского трафика до браузерного кеша (не прогноз и не трафик origin). Не разворачивать 100 постоянно работающих коннекторов: подключать малыми партиями, кэшировать по dataset/version, соблюдать Retry-After и conditional GET, хранить последнюю удачную версию, без платного fallback. Измерить peak RSS, spill, wall time, bytes/viewport, cold/warm p95 и ошибки Range/CORS. Бесплатность API не делает хостинг бесплатным.
