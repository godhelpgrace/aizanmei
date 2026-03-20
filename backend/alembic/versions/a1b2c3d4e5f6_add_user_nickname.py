"""add user nickname and album release_date enhancements

Revision ID: a1b2c3d4e5f6
Revises: 4d24e7fcc8db
Create Date: 2026-02-26 12:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'a1b2c3d4e5f6'
down_revision: Union[str, None] = '4d24e7fcc8db'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Add nickname to users
    op.add_column('users', sa.Column('nickname', sa.String(length=100), nullable=True))


def downgrade() -> None:
    op.drop_column('users', 'nickname')
