# Статус

**Issue #7, 6 декабря 2026 UTC.** Ветка `research/dot`; [PR #2](https://github.com/Personaz1/WORLD-OPEN-MAP/pull/2). Foundation/UI/core и main не изменяются; без merge.

- [Связи систем](systems/README.md): 4 отношения проверены на ограниченных реальных входах; 4 годовых отношения генерации к населению, 6 пар урбанизация/интернет, 2 экспортных направления и 4 интеграла электрических перетоков/графиков.
- [Отчёт, сценарий и ограничения](reports/world-systems.md). Сценарий гипотетический, не прогноз; сырой Comtrade не опубликован. Транспортные маршруты из точек аэропортов не выводились.
- Issue #5: [6 проверенных рядов WDI](history/wdi-indicators.md), [ограниченный ZIP-ридер Pleiades](history/pleiades-zip-reader.md) сохранены.
- Issue #4: [глобальный WDI населения](history/global-demography.md), [авторство Pleiades](history/pleiades-attribution.md), [приватный атлас](reports/atlas-handoff.md) сохранены.
- Issue #3: [кроссворк](standards/crosswalk.md) и [его TTL-замеры](verification/issue3-pilot-recheck.json) раздельны с Issue #7. Естественный суточный повтор ожидает запуска; здесь не выполнен и не переносился.
- [Исходный каталог](catalog/sources.json), [100 контрактов](connectors/index.json), [23 платформы](platforms/comparison.md) сохранены.

Проверки: `python3 research/dot/scripts/test_issue7.py -v` (10 новых тестов) плюс прежние регрессии. Полные исходные данные вне Git.
