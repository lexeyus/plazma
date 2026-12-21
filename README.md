# Кабинет покупателя

Учебный прототип кабинета клиента торговой компании: ход обработки заявки, предложение, цены, итог, счёт, ответ на уточнение и изменение заказа до оплаты.

- Демо: <https://dev.lexiy.ru>
- Исходный код: <https://github.com/lexeyus/plazma>

Все данные и PDF вымышлены; счёт не предназначен для оплаты.

## Что реализовано

- `/` — 18 демо-заявок в разных состояниях, фильтры по статусу и периоду, скрытие отменённых; состояние фильтров хранится в URL.
- `/orders/{number}` — реквизиты, ход обработки, товарные позиции, предложение поставщика, цены, сроки, итог и оплата.
- `/invoices` — доступные счета с номером, заявкой, датой, суммой, статусом оплаты и скачиванием PDF.
- Отмена заказа до отгрузки с подтверждением. После отмены заявка получает статус «Отменено»; для оплаченного заказа возврат оформляется автоматически, счёт остаётся доступным.
- Уточнение: выбор варианта по каждой позиции или её удаление с пересчётом суммы. После подтверждения заявка возвращается в «Подбираем товары».
- Сброс демо-данных текущей сессии в меню пользователя.

## Статусы и переходы

Статусы описывают работу с заявкой и отвечают на вопросы, что уже сделано, что происходит сейчас и нужно ли действие покупателю.

| Статус | Что означает |
| --- | --- |
| `received` | Заявка получена. |
| `sourcing` | Подбираем товары и цены. |
| `clarification` | Нужно решение покупателя по части позиций. |
| `offer_ready` | Предложение готово, итог финальный, доступен счёт. |
| `processing` | Оплата получена, заказ собирается. |
| `shipped` | Заказ отгружен. |
| `completed` | Заказ получен и заявка закрыта. |
| `cancelled` | Заявка отменена. |

Основной путь: `received → sourcing → offer_ready → processing → shipped → completed`. `clarification` — ответвление из `sourcing`: после выбора заявка возвращается в `sourcing`, а новая ревизия предложения остаётся на проверке. Из `sourcing` доступен переход в `offer_ready`. Отмена возможна до отгрузки.

Оплата ведётся отдельной шкалой (`unpaid`, `processing`, `paid`, `failed`, `refunded`) и не заменяет этап обработки: оплата при готовом предложении показывается как «Платёж обрабатывается». Счёт доступен начиная с `offer_ready`; после правки или уточнения заявка возвращается в `sourcing`, и счёт снова недоступен.

## Стек и реализация

- **Frontend:** Nuxt 4 (SSR), Vue 3, TypeScript strict, Nuxt UI 4, Tailwind CSS 4. Общая тема задана в `app.config`, токены — в одном CSS-файле, адаптивность — в Tailwind.
- **Backend:** FastAPI, SQLAlchemy 2, SQLite, ReportLab. Сервер проверяет переходы статусов и суммы, изолирует данные браузеров демо-сессией и формирует учебные PDF-счета.
- **Инфраструктура:** Docker Compose; в production Caddy завершает HTTPS и проксирует запросы.

Изменение состава и количества, подтверждение уточнения, оплата, отмена и сброс выполняются через API. Подтверждённые суммы рассчитывает сервер; интерфейс показывает предварительный итог до подтверждения выбора.

## Локальный запуск

Нужны Docker Engine или Docker Desktop с Docker Compose. Node и Python на хосте не требуются.

```bash
docker compose up --build -d
docker compose ps
```

Приложение: <http://localhost:3000>. API и Swagger: <http://localhost:8000/api/docs>. Оба сервиса должны перейти в `healthy`.

```bash
docker compose logs -f api web
docker compose exec -T api pytest -q
cd frontend && pnpm install && pnpm typecheck && pnpm lint && pnpm test && pnpm build
cd frontend && pnpm exec playwright install chromium && pnpm test:e2e
docker compose down       # остановить
docker compose down -v    # остановить и удалить демо-данные
```

Если локальный том остался от несовместимой версии схемы, его нужно пересоздать: `docker compose down -v`, затем `docker compose up --build -d`.

## Публикация

Прототип опубликован на VDS с Ubuntu 26.04: Docker Compose, Caddy для HTTPS и обратного прокси. A-запись `dev.lexiy.ru` указывает на сервер, входящие 80/443 открыты. Caddy получает и продлевает сертификат сам; SQLite и сертификаты хранятся в volumes.

Развёртывание на чистом Ubuntu VDS из-под root:

```bash
apt-get update
apt-get install -y git docker.io docker-compose-v2
systemctl enable --now docker
git clone https://github.com/lexeyus/plazma.git /opt/buyer-cabinet
cd /opt/buyer-cabinet
cp .env.example .env.production
docker compose -f compose.prod.yaml --env-file .env.production up -d --build
docker compose -f compose.prod.yaml --env-file .env.production ps
```

Проверка:

```bash
curl -fsS https://dev.lexiy.ru/api/health
# {"status":"ok"}
```

Обновление после изменений:

```bash
cd /opt/buyer-cabinet
git pull --ff-only
docker compose -f compose.prod.yaml --env-file .env.production up -d --build
```

## Ограничения

- Нет авторизации: браузеры разделены только демо-cookie и сессиями на сервере.
- Нет кабинета менеджера и новых товаров: редактируются только оценённые позиции и их количество. После правки или уточнения заявка остаётся в `sourcing`.
- Реальной оплаты нет: оплата и возврат демонстрационные, PDF учебный и не фискальный.
- История статусов и аудит не ведутся, миграций Alembic нет. При изменении схемы пересоздаётся демо-volume.

## Использование AI

Код, тексты интерфейса, тесты и документация подготовлены с помощью DeepSeek Harness (AI).
