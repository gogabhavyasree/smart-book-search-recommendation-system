from sqlalchemy import ForeignKey, Integer, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class ShelfLocation(Base):
    __tablename__ = "shelf_locations"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    book_id: Mapped[str] = mapped_column(
        String(32), ForeignKey("books.id", ondelete="CASCADE"), unique=True, index=True, nullable=False
    )
    floor: Mapped[str] = mapped_column(String(40), nullable=False)
    block: Mapped[str] = mapped_column(String(40), index=True, nullable=False)
    rack: Mapped[str] = mapped_column(String(40), nullable=False)
    shelf: Mapped[str] = mapped_column(String(40), nullable=False)
    call_number: Mapped[str] = mapped_column(String(64), nullable=False)
    qr_payload: Mapped[str] = mapped_column(String(255), nullable=False)

    book = relationship("Book", back_populates="shelf_location")
