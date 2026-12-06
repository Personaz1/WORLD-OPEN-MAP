# Статус

**Issue #4, 6 декабря 2026 UTC.** Ветка `research/dot`; [PR #2](https://github.com/Personaz1/WORLD-OPEN-MAP/pull/2). Foundation/UI/core и main не изменяются, merge не выполняется.

- [Глобальная демография](history/global-demography.md): 217 экономик и 49 агрегатов, 17 556 строк с сохранёнными null/пропусками. 21 GET, 18 страниц. Основной v1 и отдельные агрегаты, roster и coverage; полные данные только в приватной выгрузке.
- [Pleiades JSON](history/pleiades-attribution.md): 6 pinned мест, сохранены роли авторства и неопределённость. Контрольный образец разрешённой маленькой проекции. ZIP ~286,6 MB не скачивался; описана отдельная безопасная обработка полного региона.
- [Hermes/local handoff](reports/atlas-handoff.md): приватный пятислойный v1 воспроизведён из локального кэша и проверен; v2 identity предложен, не реализован.
- [Issue #3](standards/crosswalk.md) и [его TTL-замеры](verification/issue3-pilot-recheck.json) раздельны. Офлайн replay Issue #4 не является суточной проверкой; ранее запланированный повтор остаётся pending, новый не создан.
- [Исходный каталог](catalog/sources.json), [100 контрактов](connectors/index.json), [23 платформы](platforms/comparison.md) сохранены.

Проверки: `python3 research/dot/scripts/test_issue4.py -v` (10 тестов), независимый валидатор проверил все пять v1 файлов. В Git только минимальные атрибутированные образцы, код, методология и хеши.
