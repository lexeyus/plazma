from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

APP_ROOT = Path(__file__).resolve().parent
DEFAULT_SEED_DIR = APP_ROOT / "seed"


class Settings(BaseSettings):
    app_name: str = "Buyer Cabinet API"
    app_env: str = "development"
    database_path: Path = Path("data/app.db")
    data_dir: Path = Path("data")
    seed_dir: Path = DEFAULT_SEED_DIR
    session_cookie_name: str = "buyer_demo_session"
    session_cookie_max_age: int = 60 * 60 * 24 * 30
    demo_mode: bool = True

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )


def get_settings() -> Settings:
    return Settings()
