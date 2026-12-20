from dataclasses import dataclass


@dataclass(frozen=True)
class Scenario:
    key: str
    title: str
    description: str
    workflow_status: str
    payment_status: str
    item_10_status: str


SCENARIOS: tuple[Scenario, ...] = (
    Scenario(
        key="sourcing",
        title="Подбираем товары",
        description="Исходное состояние: 9 из 10 позиций подобраны, последняя ожидает подбора.",
        workflow_status="sourcing",
        payment_status="unpaid",
        item_10_status="pending",
    ),
    Scenario(
        key="clarification",
        title="Нужно уточнение",
        description="Менеджеру нужен ответ покупателя по одной из позиций.",
        workflow_status="clarification",
        payment_status="unpaid",
        item_10_status="pending",
    ),
    Scenario(
        key="offer_ready",
        title="Предложение готово",
        description="Счёт сформирован; до оплаты можно изменить состав и количество.",
        workflow_status="offer_ready",
        payment_status="unpaid",
        item_10_status="not_offered",
    ),
    Scenario(
        key="payment_processing",
        title="Платёж обрабатывается",
        description="Предложение готово, платёж ещё подтверждается; редактирование недоступно.",
        workflow_status="offer_ready",
        payment_status="processing",
        item_10_status="not_offered",
    ),
    Scenario(
        key="processing",
        title="Заказ в работе",
        description="Оплата получена, заказ собирается и готовится к отгрузке.",
        workflow_status="processing",
        payment_status="paid",
        item_10_status="not_offered",
    ),
    Scenario(
        key="shipped",
        title="Отгружено",
        description="Заказ передан в доставку.",
        workflow_status="shipped",
        payment_status="paid",
        item_10_status="not_offered",
    ),
    Scenario(
        key="completed",
        title="Завершено",
        description="Заказ получен, заявка закрыта.",
        workflow_status="completed",
        payment_status="paid",
        item_10_status="not_offered",
    ),
    Scenario(
        key="cancelled",
        title="Отменено",
        description="Обработка остановлена до отгрузки.",
        workflow_status="cancelled",
        payment_status="unpaid",
        item_10_status="not_offered",
    ),
)

SCENARIO_BY_KEY: dict[str, Scenario] = {scenario.key: scenario for scenario in SCENARIOS}


def list_scenarios() -> tuple[Scenario, ...]:
    return SCENARIOS


def get_scenario(key: str) -> Scenario | None:
    return SCENARIO_BY_KEY.get(key)
