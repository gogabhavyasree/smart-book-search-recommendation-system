"""Add active_user_sessions table for real-time LIVE Users presence

Revision ID: 0003_active_sessions
Revises: 0002_chat_tables
Create Date: 2026-12-09
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "0003_active_sessions"
down_revision: Union[str, None] = "0002_chat_tables"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "active_user_sessions",
        sa.Column("id", sa.String(length=64), nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column("connected_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("last_seen_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        "ix_active_user_sessions_last_seen_at",
        "active_user_sessions",
        ["last_seen_at"],
        unique=False,
    )
    op.create_index(
        "ix_active_user_sessions_user_id",
        "active_user_sessions",
        ["user_id"],
        unique=False,
    )


def downgrade() -> None:
    op.drop_index("ix_active_user_sessions_user_id", table_name="active_user_sessions")
    op.drop_index("ix_active_user_sessions_last_seen_at", table_name="active_user_sessions")
    op.drop_table("active_user_sessions")
