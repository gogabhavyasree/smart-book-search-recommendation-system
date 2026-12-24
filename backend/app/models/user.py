from datetime import datetime, timezone
from sqlalchemy import Boolean, DateTime, Integer, JSON, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    full_name: Mapped[str] = mapped_column(String(120), nullable=False)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True, nullable=False)
    institution_id: Mapped[str] = mapped_column(String(64), index=True, nullable=False)
    department: Mapped[str] = mapped_column(String(120), nullable=False)
    role: Mapped[str] = mapped_column(String(40), nullable=False, default="Student")
    year_of_study: Mapped[str] = mapped_column(String(64), nullable=False, default="1st Year (Freshman)")
    hashed_password: Mapped[str] = mapped_column(String(255), nullable=False)
    interests: Mapped[list] = mapped_column(JSON, nullable=False, default=lambda: ["AI", "DSA", "Java", "DBMS"])
    viewed_book_ids: Mapped[list] = mapped_column(JSON, nullable=False, default=list)
    profile_photo: Mapped[str | None] = mapped_column(Text, nullable=True, default=None)
    token_version: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=lambda: datetime.now(timezone.utc)
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
    )

    reading_list_items = relationship(
        "ReadingListItem", back_populates="user", cascade="all, delete-orphan"
    )
