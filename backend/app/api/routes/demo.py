from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.deps import get_db, get_session_id, get_settings_dep
from app.config import Settings
from app.domain.scenarios import list_scenarios
from app.errors import OrderNotFoundError
from app.schemas import ApplyScenarioIn, OrderOut, ScenarioOut
from app.services.orders import apply_scenario, get_or_create_order, order_to_dto

DEMO_ORDER_NUMBER = "853933"

router = APIRouter(prefix="/api/demo", tags=["demo"])


@router.get("/scenarios", response_model=list[ScenarioOut])
def read_scenarios() -> list[ScenarioOut]:
    return [
        ScenarioOut(key=item.key, title=item.title, description=item.description) for item in list_scenarios()
    ]


@router.post("/scenarios/apply", response_model=OrderOut)
def apply_demo_scenario(
    payload: ApplyScenarioIn,
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings_dep),
    session_id: str = Depends(get_session_id),
) -> OrderOut:
    if not settings.demo_mode:
        raise OrderNotFoundError("Демо-режим отключён")
    order = get_or_create_order(db, session_id, DEMO_ORDER_NUMBER, settings)
    return order_to_dto(apply_scenario(db, order, payload.key, settings))
