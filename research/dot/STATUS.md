# Статус

**7 декабря 2026 UTC: исторические энергоагрегаты в research/dot.** [PR #2](https://github.com/Personaz1/WORLD-OPEN-MAP/pull/2). Foundation/UI/core и main не изменяются; без merge.

- [EIA-930](reports/grid-balance-followup.md): подтверждён CSV-префикс; явно перевёрнут знак относительно Energy-Charts.
- [Электроэнергия дата-центров](reports/compute-electricity-followup.md): открытый слой CSO Ireland, IEA Annex только ссылка по отдельной NC-лицензии, TOP500 не перепись. Добавлена сценарная арифметика, не оценка вычислительной мощности.
- [Торговля и спрос](reports/trade-compute-followup.md): 40 числовых WDI–Ember пар на два индикатора, 4 экономики × 5 лет; ключ страна–год, не причинная связь. Подтверждены физические ячейки Eurostat отдельно.
- Второй национальный ряд CBS добавлен: 9 годовых значений, с явной границей сопоставимости с CSO. Следующий этап: проверить источники вне ЕС и США. Для мировой сетевой картины искать открытый исторический региональный агрегат вне ЕС/США. Суточный повтор Issue #3 завершён 7 декабря: [отдельный протокол](verification/issue3-post-ttl.json).

**Issue #7, 6 декабря 2026 UTC.** Ветка `research/dot`; [PR #2](https://github.com/Personaz1/WORLD-OPEN-MAP/pull/2). Foundation/UI/core и main не изменяются; без merge.

- [Связи систем](systems/README.md): 4 отношения проверены на ограниченных реальных входах; 4 годовых отношения генерации к населению, 6 пар урбанизация/интернет, 2 экспортных направления и 4 интеграла электрических перетоков/графиков.
- [Отчёт, сценарий и ограничения](reports/world-systems.md). Сценарий гипотетический, не прогноз; сырой Comtrade не опубликован. Транспортные маршруты из точек аэропортов не выводились.
- Issue #5: [6 проверенных рядов WDI](history/wdi-indicators.md), [ограниченный ZIP-ридер Pleiades](history/pleiades-zip-reader.md) сохранены.
- Issue #4: [глобальный WDI населения](history/global-demography.md), [авторство Pleiades](history/pleiades-attribution.md), [приватный атлас](reports/atlas-handoff.md) сохранены.
- Issue #3: [кроссворк](standards/crosswalk.md) и [его TTL-замеры](verification/issue3-pilot-recheck.json) раздельны с Issue #7. [Естественный суточный повтор](verification/issue3-post-ttl.json) прошёл отдельно 7 декабря.
- [Исходный каталог](catalog/sources.json), [100 контрактов](connectors/index.json), [23 платформы](platforms/comparison.md) сохранены.

Проверки: `python3 research/dot/scripts/test_issue7.py -v` (10 новых тестов) плюс прежние регрессии. Полные исходные данные вне Git.
