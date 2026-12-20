from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.deps import get_db, get_session_id, get_settings_dep
from app.config import Settings
from app.schemas import ResetOut
from app.services.orders import ensure_demo_cabinet, reset_demo_cabinet

router = APIRouter(prefix="/api/demo", tags=["demo"])


@router.post("/reset", response_model=ResetOut)
def reset_session(
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings_dep),
    session_id: str = Depends(get_session_id),
) -> ResetOut:
    ensure_demo_cabinet(db, session_id, settings)
    reset_demo_cabinet(db, session_id, settings)
    return ResetOut(ok=True)
