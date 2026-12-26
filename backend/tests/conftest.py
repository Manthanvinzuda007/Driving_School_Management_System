import os
from collections.abc import Generator

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, text
from sqlalchemy.orm import Session, sessionmaker

os.environ["APP_ENV"] = "test"
os.environ["ENABLE_SCHEDULER"] = "false"

from app.core.config import get_settings  # noqa: E402
from app.core.db import get_db  # noqa: E402
from app.core.security import clear_rate_limits  # noqa: E402
from app.main import create_app  # noqa: E402
from app.modules.all_models import Base  # noqa: E402
from seed import seed_database  # noqa: E402

get_settings.cache_clear()
settings = get_settings()

test_engine = create_engine(settings.test_database_url, pool_pre_ping=True, future=True)
TestSessionLocal = sessionmaker(
    bind=test_engine, autoflush=False, autocommit=False, expire_on_commit=False
)


def _ensure_test_schema() -> None:
    with test_engine.begin() as conn:
        conn.execute(text("CREATE EXTENSION IF NOT EXISTS btree_gist"))
        conn.execute(
            text("ALTER TABLE IF EXISTS lessons DROP CONSTRAINT IF EXISTS no_learner_clash")
        )
        conn.execute(
            text("ALTER TABLE IF EXISTS lessons DROP CONSTRAINT IF EXISTS no_vehicle_clash")
        )
        conn.execute(
            text("ALTER TABLE IF EXISTS lessons DROP CONSTRAINT IF EXISTS no_instructor_clash")
        )
        Base.metadata.drop_all(bind=conn)
        Base.metadata.create_all(bind=conn)
        conn.execute(
            text(
                """
                ALTER TABLE lessons ADD CONSTRAINT no_instructor_clash
                EXCLUDE USING gist (instructor_id WITH =, tstzrange(block_start, stop_at, '[)') WITH &&)
                WHERE (status IN ('booked', 'done'))
                """
            )
        )
        conn.execute(
            text(
                """
                ALTER TABLE lessons ADD CONSTRAINT no_vehicle_clash
                EXCLUDE USING gist (vehicle_id WITH =, tstzrange(block_start, stop_at, '[)') WITH &&)
                WHERE (status IN ('booked', 'done'))
                """
            )
        )
        conn.execute(
            text(
                """
                ALTER TABLE lessons ADD CONSTRAINT no_learner_clash
                EXCLUDE USING gist (learner_id WITH =, tstzrange(block_start, stop_at, '[)') WITH &&)
                WHERE (status IN ('booked', 'done'))
                """
            )
        )


@pytest.fixture()
def db_session() -> Generator[Session, None, None]:
    clear_rate_limits()
    _ensure_test_schema()
    with TestSessionLocal() as db:
        seed_database(db)
        yield db


@pytest.fixture()
def client(db_session: Session) -> Generator[TestClient, None, None]:
    app = create_app()

    def override_get_db() -> Generator[Session, None, None]:
        with TestSessionLocal() as session:
            yield session

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as tc:
        yield tc
