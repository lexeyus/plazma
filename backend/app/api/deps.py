from collections.abc import Generator
from uuid import UUID

from fastapi import Depends, Request
from sqlalchemy.orm import Session

from app.config import Settings
from app.errors import SessionError


def get_settings_dep(request: Request) -> Settings:
    return request.app.state.settings


def get_db(request: Request) -> Generator[Session]:
    db: Session = request.app.state.session_factory()
    try:
        yield db
    finally:
        db.close()


def get_session_id(request: Request, settings: Settings = Depends(get_settings_dep)) -> str:
    raw = request.headers.get("x-demo-session") or request.cookies.get(settings.session_cookie_name)
    if not raw:
        raise SessionError("Демо-сессия не найдена. Откройте страницу заявки заново.")
    try:
        return str(UUID(raw.strip()))
    except (ValueError, AttributeError) as exc:
        raise SessionError(
            "Некорректный идентификатор демо-сессии. Откройте страницу заявки заново."
        ) from exc
