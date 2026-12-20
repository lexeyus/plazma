from __future__ import annotations

from collections.abc import Iterator
from pathlib import Path
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient

from app.config import DEFAULT_SEED_DIR, Settings
from app.main import create_app


@pytest.fixture()
def app(tmp_path: Path):
    settings = Settings(
        database_path=tmp_path / "test.db",
        data_dir=tmp_path / "data",
        seed_dir=DEFAULT_SEED_DIR,
    )
    return create_app(settings)


@pytest.fixture()
def client(app) -> Iterator[TestClient]:
    with TestClient(app) as test_client:
        test_client.headers["X-Demo-Session"] = str(uuid4())
        yield test_client


@pytest.fixture()
def session_id(client: TestClient) -> str:
    return client.headers["X-Demo-Session"]


@pytest.fixture()
def new_session(client: TestClient) -> str:
    session = str(uuid4())
    client.headers["X-Demo-Session"] = session
    return session
