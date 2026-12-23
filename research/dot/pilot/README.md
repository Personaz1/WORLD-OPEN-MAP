# Ingest pilot: пять бесплатных источников

Исследовательская песочница внутри `research/dot`; не компонент приложения и не деплой. Python 3.12, стандартная библиотека. Для `--cache`, `--report` и `--out` используйте отдельную незакоммиченную директорию.

```sh
tmp=$(mktemp -d)
python3 research/dot/scripts/test_ingest_pilot.py
python3 research/dot/scripts/ingest_pilot.py --cache "$tmp/cache" --report "$tmp/cold.json"
python3 research/dot/scripts/ingest_pilot.py --cache "$tmp/cache" --report "$tmp/warm.json"
python3 research/dot/scripts/ingest_pilot.py --cache "$tmp/cache" --mode revalidate --report "$tmp/revalidate.json"
python3 research/dot/scripts/ingest_pilot.py --cache "$tmp/cache" --mode offline --report "$tmp/offline.json"
python3 research/dot/scripts/export_pilot.py --cache "$tmp/cache" --report "$tmp/revalidate.json" --out "$tmp/bundle"
```

- `normal` пользуется TTL; повторный вызов не нужен для каждого пользователя.
- `revalidate` отправляет известные HTTP-валидаторы; если источник всё равно присылает 200, различает изменение по SHA-256. При сетевой ошибке или непригодном формате возвращает последний валидный объект с явным `stale_if_error`. Если объекта нет, запуск падает.
- `offline` проверяет целостность локальных объектов и не обращается к сети. Проверка не называется свежей.
- Экспорт содержит локальный `manifest.json`, GeoJSON/JSON и gzip с SHA-256, ссылку на отдельную таблицу сопоставления. Сначала опробовать выдачу обычных файлов; gzip использовать только с корректным Content-Encoding. Полные исходные и нормализованные выгрузки не опубликованы в Git и не раздаются с сервера.
- Слой Natural Earth описывает картографическую географию и не устанавливает суверенитет. Ember использует 2024 для сравнимости. Air layer содержит только аэропорты с признаком регулярных рейсов. USGS использует плавающее окно в сутки. Pleiades хранит исходные границы дат, а не даты основания и исчезновения, и не получает современный ISO.
- Перед production: протестировать параллельность фоновых сборщиков, lifecycle/export, политику границ и валидаторы/повторные попытки, проверить deployment-совместимость с основным проектом и соответствие условий всех слоёв. Исследовательский кэш не имеет встроенного удаления старых снимков.

[Отчёт и выводы](../reports/ingest-pilot.md) · [Машиночитаемые результаты](../verification/ingest-pilot-results.json).
