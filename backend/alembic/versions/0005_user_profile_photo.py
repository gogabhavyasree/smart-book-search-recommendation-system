"""Add profile_photo column to users table

Revision ID: 0005_user_profile_photo
Revises: 0004_user_token_version
Create Date: 2026-12-09
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "0005_user_profile_photo"
down_revision: Union[str, None] = "0004_user_token_version"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("users", sa.Column("profile_photo", sa.Text(), nullable=True))


def downgrade() -> None:
    op.drop_column("users", "profile_photo")
