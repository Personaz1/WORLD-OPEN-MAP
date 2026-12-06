# Статус

**Issue #5, 6 декабря 2026 UTC.** Ветка `research/dot`; [PR #2](https://github.com/Personaz1/WORLD-OPEN-MAP/pull/2). Foundation/UI/core и main не изменяются; без merge.

- [Шесть рядов WDI](history/wdi-indicators.md): 8 экономик, 3 168 строк, 990 явных null и 48 не вернувшихся слотов 2026. ППС в постоянных международных долларах 2021. Предложен раздельный контракт; глобальная загрузка этих шести рядов не выполнялась.
- [ZIP-ридер Pleiades](history/pleiades-zip-reader.md): 6/6 проверенных локальных членов из закреплённого релиза, 4 кандидата bbox + 2 без координаты. Отдельно проверен частичный проход 2/6. Полный официальный архив не скачивался, региональная полнота не утверждается.
- Issue #4: [глобальный WDI населения](history/global-demography.md), [права и авторство Pleiades](history/pleiades-attribution.md), [приватный атлас](reports/atlas-handoff.md) сохранены.
- Issue #3: [кроссворк](standards/crosswalk.md) и [TTL-замеры](verification/issue3-pilot-recheck.json) раздельны. Уже запланированный суточный повтор всё ещё pending; в Issue #5 он не выполнялся и не переносился.
- [Каталог](catalog/sources.json), [100 контрактов](connectors/index.json), [23 платформы](platforms/comparison.md) сохранены.

Проверки: `python3 research/dot/scripts/test_issue5.py -v` (13 новых тестов) плюс прежние 35 регрессионных тестов и аудит каталога. В Git только минимальные атрибутированные образцы, код, методология и хеши.
