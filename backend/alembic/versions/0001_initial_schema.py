"""initial schema with btree_gist exclusion constraints

Revision ID: 0001_initial_schema
Revises:
Create Date: 2026-12-26 12:30:00

"""
from collections.abc import Sequence

from alembic import op

from app.modules.all_models import Base

revision: str = "0001_initial_schema"
down_revision: str | Sequence[str] | None = None
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.execute("CREATE EXTENSION IF NOT EXISTS btree_gist")
    bind = op.get_bind()
    Base.metadata.create_all(bind=bind)

    op.execute(
        """
        ALTER TABLE lessons ADD CONSTRAINT no_instructor_clash
        EXCLUDE USING gist (instructor_id WITH =, tstzrange(block_start, stop_at, '[)') WITH &&)
        WHERE (status IN ('booked', 'done'))
        """
    )
    op.execute(
        """
        ALTER TABLE lessons ADD CONSTRAINT no_vehicle_clash
        EXCLUDE USING gist (vehicle_id WITH =, tstzrange(block_start, stop_at, '[)') WITH &&)
        WHERE (status IN ('booked', 'done'))
        """
    )
    op.execute(
        """
        ALTER TABLE lessons ADD CONSTRAINT no_learner_clash
        EXCLUDE USING gist (learner_id WITH =, tstzrange(block_start, stop_at, '[)') WITH &&)
        WHERE (status IN ('booked', 'done'))
        """
    )


def downgrade() -> None:
    op.execute("ALTER TABLE lessons DROP CONSTRAINT IF EXISTS no_learner_clash")
    op.execute("ALTER TABLE lessons DROP CONSTRAINT IF EXISTS no_vehicle_clash")
    op.execute("ALTER TABLE lessons DROP CONSTRAINT IF EXISTS no_instructor_clash")
    bind = op.get_bind()
    Base.metadata.drop_all(bind=bind)
