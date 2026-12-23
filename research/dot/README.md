# Civilization OS / Dot Research

Изолированный исследовательский контур Civilization OS. Этот каталог дополняет (и не заменяет) существующий реестр платформы. Он не меняет код, схему приложения или архитектурную ветку.

- [Статус](STATUS.md) и [изменения](CHANGELOG.md).
- [Снимок источников (JSON)](catalog/sources.json), [CSV](catalog/sources.csv), [656 рядов WDI](catalog/world-bank.json) и [схема](catalog/schema.json).
- [Результаты и контрольные суммы](verification/results.json), [исключения](verification/failures.json).
- [23 платформы и библиотеки](platforms/comparison.md), [первичный отчёт](reports/initial-research.md).

Идентичность записи задаёт издательский ключ / dataset ID, а не наблюдение, страна в таблице или числовое значение. Источники с общим API не являются независимыми поставщиками. Уровни `data`, `file-sample`, `file-signature`, `granule-index` и `stac-items` не взаимозаменяемы. Бесплатный доступ не даёт прав на публичное отображение или переиздание сам по себе.

- [100 контрактов и образцы](connectors/README.md), [повторные пробы](verification/shortlist-results.json).
- [Географические ключи и форматы](standards/interoperability.md), [исторический реестр](history/sources.json) и [временная модель](history/timeline.md).
- [Ресурсы и эксплуатация](reports/infrastructure.md), [допуск данных к публикации](reports/licensing.md).

Локальная проверка контрактов: `python3 research/dot/scripts/audit_contracts.py`.

[Воспроизводимый пилот пяти слоёв](pilot/README.md): холодная загрузка, кэш, сопоставление и локальный экспорт.

[Issue #3: crosswalk](standards/crosswalk.md) · [annual WDI series](history/annual-series.md) · [pilot release review](reports/pilot-release-review.md).

[Issue #4: global demography](history/global-demography.md) · [Pleiades preferred JSON and credits](history/pleiades-attribution.md) · [private atlas handoff](reports/atlas-handoff.md).

[Issue #5: six comparable WDI indicators](history/wdi-indicators.md) · [bounded Pleiades ZIP reader](history/pleiades-zip-reader.md).

[Issue #7: world systems, flows and scenario accounting](systems/README.md).
