# Архитектура прототипа

## Компоненты

```text
Браузер
  │ HTTPS / same-origin
  ▼
Caddy (prod)  ── /api/* ──►  FastAPI (api:8000)  ──►  SQLite /data/app.db
  │                              │
  └──── всё остальное ──► Nuxt (web:3000)  ──►  generated PDFs /data/invoices

В dev: браузер → Nuxt dev server (:3000) → proxy /api → FastAPI (:8000).
```

- **Frontend** — Nuxt 4 (SSR) + Vue 3 + Nuxt UI 4 + Tailwind CSS 4. Layout: хэдер с кнопкой пользователя, левый сайдбар «Заказы / Счета», контент и учебный футер. На узком экране сайдбар становится нижней панелью.
- **Backend** — FastAPI + SQLAlchemy 2 + SQLite. Правила статусов, уточнений, правок и оплаты — в `app/domain` и `app/services`.
- **Данные** — SQLite в named volume `/data`; PDF — в `/data/invoices/<order-id>/`. Исходный `invoice-demo.pdf` остаётся в seed-каталоге. Счёт формируется только после `offer_ready`.
- **Прод** — три контейнера: `api`, `web` (собранный `.output/server/index.mjs`), `caddy` с автоматическим HTTPS.

## Страницы

| Маршрут | Содержимое |
| --- | --- |
| `/` | Главная: список заказов, фильтры, карточки |
| `/orders/[number]` | Детальная заявка: шапка с реквизитами, «Ход обработки», карточка цены, товары, редактор, оплата |
| `/invoices` | Счета по заявкам, у которых счёт доступен |

Навигация — только в сайдбаре. Хэдер — бренд-ссылка и кнопка текущего пользователя; в её поповере профиль и «Сбросить демо-данные». Прежние якоря в хэдере и кнопка «Демо-состояния» удалены.

На главной по умолчанию `period=12m`, `hideCancelled=false`. Фильтр статуса — Popover с чекбоксами и счётчиками; период — «За 12 месяцев», годы из данных и «Всё время»; «Скрыть отменённые» — switch. Состояние пишется в query `status`, `period`, `hideCancelled` через `router.replace`; фильтрация клиентская, чистыми функциями `app/utils/orderFilters.ts`.

Строка «Показано … из …» в фильтрах резервирует высоту под кнопку «Сбросить фильтры», поэтому карточка не меняет высоту при её появлении. Карточка списка содержит номер, дату, бейдж состояния с иконкой, пять миниатюр, итог и число обработанных товаров (`matchedCount/totalCount` до оплаты и только `matchedCount` при `paymentStatus = paid`). Заголовочные подсказки списка и счетов не дублируют текст: остаются H1 и количество. На мобильном угловая стрелка карточки скрыта, а компактный бейдж статуса остаётся в верхнем правом углу на одной строке с номером. После правки/оплаты/подтверждения уточнений очищается кэш `orders`.

## Детальная заявка

- В шапке только H1 «Заявка №…», ссылка «Все заказы» и компактный `dl` с реквизитами рядом с H1 (на узком экране — под ним). Нет eyebrow «Кабинет покупателя», лид-строки, бейджа «Учебные данные» и большой карточки плательщика.
- `OrderProgress` — единая верхняя карточка «Ход обработки» с тональностью прежнего героя. В ней таймлайн, справа виджет `matchedCount / totalCount` с подписью «позиций обработано», ниже информер «Что дальше» с иконкой текущего отображаемого состояния.
- Для `clarification` в информере — имена уточняемых позиций, вопросы по ним, кнопка «Подтвердить» (disabled до выбора по всем позициям, UTooltip при наведении) и ошибка подтверждения. На мобильном кнопка переносится под текст на отдельную полноширинную строку. В статусах без уточнения кнопки нет.
- `OrderSummary` — единственный заголовок «Сумма заявки»; ссылка на не вошедшие товары к якорю `#excluded-items`; блок оплаты только при `paymentStatus !== "unpaid"`; скачивание только при `order.invoice`; «Оплатить» / «Редактировать».
- `DemoPayModal` перед суммой показывает красную рамку «Некоторые товары не вошли в счёт» со списком не `matched`-позиций и миниатюрами.
- `OrderItems` делит позиции на `clarification` (сверху), `matched` и нижний блок `#excluded-items` (`pending`, `not_offered`, `removed`). `OrderItemCard` — две колонки: слева фото и сумма, справа «Вы запросили» → «Предложено»; количество стоит справа на одной строке с названием запрошенного товара, бейдж статуса — в правом верхнем углу. Номера позиций не выводятся. Для `clarification` вместо одного предложения — radio-карточки вариантов и «Удалить позицию»; у каждого варианта видны цена за единицу и сумма за количество.

## Демо-сессия, уточнения и данные

Каждый браузер получает UUID-cookie `buyer_demo_session` (HttpOnly, SameSite=Lax, Secure в prod). Nuxt middleware передаёт её в SSR как `X-Demo-Session`; браузерные запросы идут через прокси на ту же cookie. Все выборки заказа ограничены парой `session_id + number`.

При первом обращении `ensure_demo_cabinet` создаёт 18 заявок из `build_demo_order_specs`, привязанных к `DemoSession.created_at`. Восемь свежих покрывают все прежние состояния; ещё 10 — прошлые три года (4 + 4 + 2). Номер 853933 — исходный `sourcing`, остальные последовательные. В сиде `clarification` две позиции (3 и 4) переводятся в статус `clarification`; им задаются вопросы и варианты из `CLARIFICATION_PRESETS`. Их начальная сумма не входит в `totalKopecks`: 122 316 ₽ против 131 786 ₽ у готового предложения.

База:

- `demo_sessions` — сессия, `created_at` (якорь дат), `last_seen_at`; один-ко-многим с заявками;
- `orders` — номер, даты, статусы, `offer_revision`, реквизиты; unique `(session_id, number)`;
- `order_items` — позиции: оба наименования, SKU, количество, единица, цена в копейках, срок, `status` (`matched | pending | not_offered | removed | clarification`), `image_key`, `clarification_question`;
- `order_item_options` — варианты для уточнения: id, `order_item_id`, `sort_order`, `title`, `supplier_sku`, `unit_price_kopecks`, `shipping_eta`;
- `invoices` — редакции счёта: номер, ревизия, файл, `storage_key`, учебный признак, заметка, дата.

Сумма и счётчики считаются сервером из позиций: в итог входят только `matched`. `clarificationCount` — число неразрешённых уточнений. У позиции в DTO есть `clarificationQuestion` и `clarificationOptions` (`id`, `title`, `supplierSku`, `unitPriceKopecks`, `shippingEta`).

`confirm_clarification` проверяет, что заявка в `clarification`, `expectedRevision` совпадает, даны выборы ровно для всех уточняемых позиций и только из их вариантов. `optionId = null` — удалить. Изменения применяются атомарно; должен остаться хотя бы один `matched`. После успеха `clarificationCount = 0`, `workflowStatus = sourcing`, `offerRevision` увеличивается на единицу, `totalIsFinal = false`: заявка возвращается в «Подбираем товары», чтобы менеджер перепроверил новый состав и сформировал предложение. Новая редакция счёта готовится, но остаётся недоступной до `offer_ready`. При ошибке — откат. Повторный вызов даёт 409. Черновик выбора до подтверждения живёт только в состоянии страницы (position → optionId | remove).

## Счета, правка и reset

`available_invoice(order)` возвращает редакцию только для workflow `offer_ready`, `processing`, `shipped`, `completed`, `cancelled` и только при наличии записи счёта. Для `received`, `sourcing`, `clarification` DTO отдаёт `invoice: null`, ссылки в UI нет, а `GET /api/orders/{number}/invoice` возвращает 404. После правки `apply_order_edit` переводит заявку в `sourcing` (и сбрасывает `failed → unpaid`), увеличивает `offerRevision` и формирует новую редакцию, но она снова недоступна до нового `offer_ready`. После подтверждения уточнений заявка также возвращается в `sourcing`, а счёт остаётся недоступным до нового `offer_ready`.

`POST /api/demo/reset` для текущей сессии удаляет все её заказы и каталоги `data/invoices/<id>`, затем сидирует набор заново от `session.created_at`. Чужие сессии не меняются. Действие вызывается из меню пользователя после UModal-подтверждения; frontend очищает `clearNuxtData()` и переходит на `/`.

Схема вновь несовместима: добавлены `clarification_question`, таблица `order_item_options`, новый статус и nullable invoice. Alembic нет; локальный демо-том нужно пересоздать (`docker compose down -v`, затем `docker compose up -d --build`).

## API

| Метод и путь | Назначение |
| --- | --- |
| `GET /api/health` | Проверка API и SQLite. |
| `GET /api/orders` | Список `OrderSummaryOut` сессии, новые сверху; создаёт набор при первом обращении. |
| `GET /api/orders/{number}` | Полный `OrderOut` по номеру. |
| `PATCH /api/orders/{number}/items` | Правка количества/состава; `{ expectedRevision, items: [{ position, quantity, included }] }`; после изменений — `sourcing`. |
| `POST /api/orders/{number}/clarification/confirm` | `{ expectedRevision, choices: [{ position, optionId }] }`; `optionId: null` — удалить. Переводит в `sourcing` и увеличивает `offerRevision`; счёт остаётся недоступным. |
| `GET /api/orders/{number}/invoice` | Текущая доступная редакция PDF; 404, если счёта ещё нет. |
| `POST /api/orders/{number}/demo-pay` | `{ expectedRevision }` — переход в `processing + paid`. |
| `GET /api/profile` | Учебный профиль: name, email, inn. |
| `POST /api/demo/reset` | Сброс текущей сессии к исходному набору; `{ ok: true }`. |

`OrderSummaryOut`: number, createdAt, workflowStatus, paymentStatus, totalCount, matchedCount, pendingCount, notOfferedCount, removedCount, clarificationCount, totalKopecks, totalIsFinal, previewItems (до 5), `invoice: InvoiceOut | null`. `OrderOut` дополнительно: offerRevision, canEdit, canDemoPay, payer, invoice | null, items; у позиции — clarificationQuestion и clarificationOptions. `InvoiceOut`: number, revision, filename, downloadUrl, isTraining, note, createdAt.

Ошибки: 400 — нет/битый id сессии; 404 — неизвестная заявка или недоступный счёт; 422 — неверные поля/выбор, пустой заказ; 409 — неверное состояние или устаревшая ревизия. Тексты в `detail` показывает UI.

## Frontend

- `app/layouts/default.vue`, `app/components/layout/*` — каркас, AppHeader, AppSidebar, AppUserButton (включая reset), TrainingNotice.
- `app/pages/index.vue` — список и фильтры; `app/pages/orders/[number].vue` — детальная; `app/pages/invoices.vue` — счета (фильтрует `invoice === null`).
- `app/components/orders/*` — карточка списка, фильтры, статусный бейдж/иконки, два SVG.
- `app/components/order/*` — OrderProgress, OrderItems, OrderItemCard, OrderSummary, OrderEditDrawer, DemoPayModal. Старые OrderHero, StatusTimeline и PayerCard удалены.
- `app/composables` — useDemoApiContext, useOrders, useOrder (правка, demoPay, confirmClarification), useProfile, useDemoReset.
- `app/utils` — workflow (подписи, состояния, next-тексты, таймлайн, черновик), clarification (черновик, суммы, payload, группировка), orderFilters, date, money.
- Стилизация: общие темы Nuxt UI в `app/app.config.ts`, токены и база в `app/assets/css/main.css`, раскладка — Tailwind и `U*`-компоненты. Проектные решения и правило слоёв — в [ui-theme.md](ui-theme.md), переносимый skill — в `.agents/skills/nuxt-ui-theme/`.
- Тесты: backend 33, Vitest 28 (24 доменных + 4 style guard), Playwright 12 (включая мобильный 390 px).

## Технические решения и ограничения

- **SSR + демо-сессии.** Данные приходят при серверном рендере; токен на SSR идёт заголовком, на клиенте — cookie. После мутаций чистится кэш `orders`; после reset — все данные Nuxt.
- **SQLite без Alembic.** Схема создаётся при старте; обновление несовместимой схемы требует пересоздать демо-том. Для прод-данных нужна настоящая миграция.
- **Уточнение — интерактивный черновик.** Выборы не сохраняются до нажатия «Подтвердить»; при уходе со страницы выбор сбрасывается. После подтверждения сервер — источник истины.
- **Правка меняет этап.** Сохранение правки переводит в `sourcing`; автоматического возврата в `offer_ready` без менеджера нет. После правки счёт недоступен.
- **Оплата демонстрационная**, платёжный шлюз не подключён. После `demo-pay` блок «Оплата» появляется.
- **Ограничения прототипа**: нет авторизации, админки, каталога новых товаров, истории статусов и фискальной значимости PDF. Демо-сессии не являются защищёнными аккаунтами.
