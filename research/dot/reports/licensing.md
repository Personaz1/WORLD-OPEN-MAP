# Допуск данных к публикации

Доступ, серверный кэш, производный слой, публичный показ, скачивание сырья, публичный API, фикстура в Git и коммерческое применение проверяются отдельно. Фиксировать publisher, версию, лицензию, service terms, дату проверки, атрибуцию и исключения. **unknown = hold** для публичного показа и фикстур; HTTP 200 и индекс гранул не подтверждают право на ассет. Без токенов, подписанных URL, персональных данных, чувствительных координат, чужих статей и фотографий.

| Источник | Решение |
|---|---|
| [CC](https://creativecommons.org/faq/) | CC0/PD после проверки области лицензии; CC BY с атрибуцией, ссылкой и отметкой изменений; SA отдельный совместимый слой; NC/ND не в стандартный дистрибутив. |
| [OSM](https://www.openstreetmap.org/copyright) · [tile policy](https://operations.osmfoundation.org/policies/tiles/) | ODbL с атрибуцией, соблюдать share-alike производной БД; отдельное происхождение OSM; не bulk/prefetch стандартных публичных тайлов. |
| [World Bank](https://www.worldbank.org/ext/en/legal/terms-conditions/datasets) · [Eurostat](https://ec.europa.eu/eurostat/help/copyright-notice) · [FAO](https://www.fao.org/contact-us/terms/db-terms-of-use/en) · [NASA](https://www.earthdata.nasa.gov/engage/open-data-services-software-policies/data-use-guidance) | Условия учреждения не заменяют ревизию сторонних наборов. NASA CC0 по умолчанию для NASA-led миссий без других ограничений, не для всего CMR. Для Eurostat проверить исключения и внешние географии. |
| [UN Comtrade](https://uncomtrade.org/docs/re-dissemination-of-data/) | Только допустимая аналитика, не зеркало. Квота доступа не равна лимиту повторной выдачи; фильтр/переформатирование не делает производный результат автоматически допустимым. Без сырых фикстур. |
| [RIPEstat, §3.3](https://www.ripe.net/about-us/legal/ripestat-service-terms-and-conditions/) | Link-only/hold: не переупаковывать и не распространять сервис или его данные. Другая публикация upstream требует отдельного правового основания. |
| [Global Fishing Watch](https://globalfishingwatch.org/our-apis/documentation/docs/license-rate-limits) | CC BY-NC 4.0, не базовая зависимость. |
| [GDELT](https://gdeltproject.org/about.html) · [GBIF sensitive species](https://docs.gbif.org/sensitive-species-best-practices/en/index.en.html) | Открытый набор GDELT не открывает статьи/иллюстрации издателей. Для GBIF фиксировать лицензию и DOI набора; агрегировать географию и сохранять dataGeneralizations/informationWithheld. |
| [World Monitor](https://github.com/koala73/worldmonitor) и аналогичные платформы | Код, брендинг и данные лицензируются независимо. |

Образец должен иметь дату, endpoint, атрибуцию, явное разрешение и только нужные поля. До релиза запускать политику проверки по версии источника; остановить новую публикацию при изменении прав, историю проверок не удалять.
