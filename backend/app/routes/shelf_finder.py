from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import or_
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.models.book import Book
from app.schemas.book import BookAvailabilityResponse, ShelfFinderResponse, ShelfLocationSchema
from app.services.serializers import serialize_book

router = APIRouter(prefix="/api/shelf-finder", tags=["QR Shelf Finder"])


@router.get("", response_model=ShelfFinderResponse)
def find_shelf_location(
    book_id: Optional[str] = Query(default=None),
    book_code: Optional[str] = Query(default=None),
    q: Optional[str] = Query(default=None),
    db: Session = Depends(get_db),
):
    query_stmt = db.query(Book).options(
        joinedload(Book.inventory),
        joinedload(Book.shelf_location),
    )

    book = None
    if book_id:
        book = query_stmt.filter(Book.id == book_id.strip()).first()
    elif book_code:
        code = book_code.strip().upper()
        book = query_stmt.filter(or_(Book.book_code == code, Book.id == book_code.strip())).first()
    elif q:
        term = f"%{q.strip()}%"
        book = query_stmt.filter(
            or_(Book.title.ilike(term), Book.book_code.ilike(term), Book.author.ilike(term))
        ).first()
    else:
        book = query_stmt.order_by(Book.id).first()

    if not book:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No matching book found for shelf lookup.",
        )

    serialized = serialize_book(book)
    inv = book.inventory
    total = inv.total_copies if inv else 0
    avail = inv.available_copies if inv else 0
    checked_out = inv.checked_out_copies if inv else max(0, total - avail)

    return ShelfFinderResponse(
        book=serialized,
        shelfLocation=ShelfLocationSchema(**serialized.shelfLocation.model_dump()),
        availability=BookAvailabilityResponse(
            bookId=book.id,
            bookCode=book.book_code,
            title=book.title,
            totalCopies=total,
            availableCopies=avail,
            checkedOutCopies=checked_out,
            status=f"Available ({avail}/{total} copies)" if avail > 0 else "Checked Out",
        ),
    )
