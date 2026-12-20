from dataclasses import dataclass
from datetime import UTC, datetime, timedelta


@dataclass(frozen=True)
class DemoState:
    """Internal preset for the seeded training orders."""

    key: str
    title: str
    description: str
    workflow_status: str
    payment_status: str
    item_10_status: str
    clarification_positions: tuple[int, ...] = ()


DEMO_STATES: tuple[DemoState, ...] = (
    DemoState(
        key="sourcing",
        title="Подбираем товары",
        description="Исходное состояние: 9 из 10 позиций подобраны, последняя ожидает подбора.",
        workflow_status="sourcing",
        payment_status="unpaid",
        item_10_status="pending",
    ),
    DemoState(
        key="clarification",
        title="Нужно уточнение",
        description="По двум позициям предложены варианты с разными ценами — нужен выбор покупателя.",
        workflow_status="clarification",
        payment_status="unpaid",
        item_10_status="not_offered",
        clarification_positions=(3, 4),
    ),
    DemoState(
        key="offer_ready",
        title="Предложение готово",
        description="Счёт сформирован; до оплаты можно изменить состав и количество.",
        workflow_status="offer_ready",
        payment_status="unpaid",
        item_10_status="not_offered",
    ),
    DemoState(
        key="payment_processing",
        title="Платёж обрабатывается",
        description="Предложение готово, платёж ещё подтверждается; редактирование недоступно.",
        workflow_status="offer_ready",
        payment_status="processing",
        item_10_status="not_offered",
    ),
    DemoState(
        key="processing",
        title="Заказ в работе",
        description="Оплата получена, заказ собирается и готовится к отгрузке.",
        workflow_status="processing",
        payment_status="paid",
        item_10_status="not_offered",
    ),
    DemoState(
        key="shipped",
        title="Отгружено",
        description="Заказ передан в доставку.",
        workflow_status="shipped",
        payment_status="paid",
        item_10_status="not_offered",
    ),
    DemoState(
        key="completed",
        title="Завершено",
        description="Заказ получен, заявка закрыта.",
        workflow_status="completed",
        payment_status="paid",
        item_10_status="not_offered",
    ),
    DemoState(
        key="cancelled",
        title="Отменено",
        description="Обработка остановлена до отгрузки.",
        workflow_status="cancelled",
        payment_status="unpaid",
        item_10_status="not_offered",
    ),
)

DEMO_STATE_BY_KEY: dict[str, DemoState] = {state.key: state for state in DEMO_STATES}


@dataclass(frozen=True)
class DemoOrderSpec:
    """A dated copy of the source request to create for a new demo session."""

    number: str
    state: DemoState
    created_at: datetime


# A fresh session always has every former demo state inside the rolling year.
RECENT_ORDER_STATES: tuple[tuple[str, int], ...] = (
    ("sourcing", 2),
    ("offer_ready", 5),
    ("payment_processing", 9),
    ("shipped", 14),
    ("clarification", 20),
    ("processing", 28),
    ("completed", 47),
    ("cancelled", 63),
)

# (years before the current calendar year, state key, month, day)
HISTORICAL_ORDER_STATES: tuple[tuple[int, str, int, int], ...] = (
    (1, "completed", 11, 18),
    (1, "cancelled", 8, 9),
    (1, "offer_ready", 5, 22),
    (1, "processing", 2, 14),
    (2, "completed", 10, 7),
    (2, "cancelled", 7, 19),
    (2, "shipped", 4, 3),
    (2, "clarification", 1, 20),
    (3, "completed", 9, 12),
    (3, "cancelled", 3, 5),
)

SOURCE_NUMBER = 853933


@dataclass(frozen=True)
class ClarificationOptionPreset:
    title: str
    supplier_sku: str
    unit_price_kopecks: int
    shipping_eta: str


@dataclass(frozen=True)
class ClarificationPreset:
    question: str
    options: tuple[ClarificationOptionPreset, ...]


CLARIFICATION_PRESETS: dict[int, ClarificationPreset] = {
    3: ClarificationPreset(
        question="Уточните тип соединения: раструбное, клеевое или усиленное?",
        options=(
            ClarificationOptionPreset(
                "Отвод ПВХ DN110, 45°, раструбный", "DEMO-003-R", 41_000, "2-3 рабочих дня после оплаты"
            ),
            ClarificationOptionPreset(
                "Отвод ПВХ DN110, 45°, клеевой", "DEMO-003-K", 39_800, "2-3 рабочих дня после оплаты"
            ),
            ClarificationOptionPreset(
                "Отвод ПП DN110, 45°, усиленный", "DEMO-003-PP", 44_900, "5-7 рабочих дней после оплаты"
            ),
        ),
    ),
    4: ClarificationPreset(
        question="Уточните исполнение: стандартное раструбное или усиленное?",
        options=(
            ClarificationOptionPreset(
                "Отвод ПВХ DN110, 87°, раструбный", "DEMO-004-R", 45_500, "2-3 рабочих дня после оплаты"
            ),
            ClarificationOptionPreset(
                "Отвод ПП DN110, 87°, усиленный", "DEMO-004-PP", 48_900, "5-7 рабочих дней после оплаты"
            ),
        ),
    ),
}


def build_demo_order_specs(now: datetime) -> tuple[DemoOrderSpec, ...]:
    """Return 18 deterministic copies of request 853933 for a new session."""
    current = now.astimezone(UTC)
    specs: list[DemoOrderSpec] = []

    for index, (key, days_ago) in enumerate(RECENT_ORDER_STATES):
        specs.append(
            DemoOrderSpec(
                number=str(SOURCE_NUMBER - index),
                state=DEMO_STATE_BY_KEY[key],
                created_at=current - timedelta(days=days_ago),
            )
        )

    next_index = len(specs)
    for year_offset, key, month, day in HISTORICAL_ORDER_STATES:
        specs.append(
            DemoOrderSpec(
                number=str(SOURCE_NUMBER - next_index),
                state=DEMO_STATE_BY_KEY[key],
                created_at=datetime(current.year - year_offset, month, day, 10, 0, tzinfo=UTC),
            )
        )
        next_index += 1

    return tuple(specs)
