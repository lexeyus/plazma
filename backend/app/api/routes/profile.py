from fastapi import APIRouter, Depends

from app.api.deps import get_session_id, get_settings_dep
from app.config import Settings
from app.schemas import ProfileOut
from app.services.seed import load_seed

router = APIRouter(prefix="/api", tags=["profile"])


@router.get("/profile", response_model=ProfileOut)
def read_profile(
    settings: Settings = Depends(get_settings_dep),
    _session_id: str = Depends(get_session_id),
) -> ProfileOut:
    payer = load_seed(settings.seed_dir).payer
    return ProfileOut(name=payer.name, email=payer.email, inn=payer.inn)
