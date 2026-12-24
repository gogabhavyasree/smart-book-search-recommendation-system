from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.models.book import Book
from app.models.inventory import BookInventory
from app.models.user import User
from app.schemas.book import BookAvailabilityResponse, BookResponse
from app.services.search_service import score_books_by_query
from app.services.serializers import serialize_book
from app.utils.security import get_current_user_optional

router = APIRouter(prefix="/api/books", tags=["Books & Search"])


@router.get("", response_model=List[BookResponse])
def list_or_search_books(
    q: Optional[str] = Query(default=None, description="Search query (title, author, subject, or natural language)"),
    category: Optional[str] = Query(default=None),
    author: Optional[str] = Query(default=None),
    min_rating: float = Query(default=0.0, ge=0.0, le=5.0),
    availability: str = Query(default="all", pattern="^(all|available|unavailable)$"),
    popular: Optional[bool] = Query(default=None),
    recently_added: Optional[bool] = Query(default=None),
    sort: str = Query(default="relevance", pattern="^(relevance|rating|newest|title)$"),
    db: Session = Depends(get_db),
):
    query_stmt = db.query(Book).options(
        joinedload(Book.inventory),
        joinedload(Book.shelf_location),
    )

    if category and category != "All":
        query_stmt = query_stmt.filter(Book.category == category)
    if author and author != "All":
        query_stmt = query_stmt.filter(Book.author.ilike(f"%{author}%"))
    if min_rating > 0:
        query_stmt = query_stmt.filter(Book.rating >= min_rating)
    if popular is not None:
        query_stmt = query_stmt.filter(Book.is_popular.is_(popular))
    if recently_added is not None:
        query_stmt = query_stmt.filter(Book.is_recently_added.is_(recently_added))

    if availability == "available":
        query_stmt = query_stmt.join(BookInventory).filter(BookInventory.available_copies > 0)
    elif availability == "unavailable":
        query_stmt = query_stmt.join(BookInventory).filter(BookInventory.available_copies == 0)

    books = query_stmt.all()

    if q and q.strip():
        scored = score_books_by_query(books, q)
        serialized = [serialize_book(book, score, reason) for book, score, reason in scored]
    else:
        serialized = [serialize_book(book) for book in books]

    if sort == "rating":
        serialized.sort(key=lambda b: (b.rating, b.reviewCount), reverse=True)
    elif sort == "newest":
        serialized.sort(key=lambda b: b.year, reverse=True)
    elif sort == "title":
        serialized.sort(key=lambda b: b.title.lower())

    return serialized


@router.get("/{book_id}", response_model=BookResponse)
def get_book_details(book_id: str, db: Session = Depends(get_db)):
    book = (
        db.query(Book)
        .options(joinedload(Book.inventory), joinedload(Book.shelf_location))
        .filter(Book.id == book_id)
        .first()
    )
    if not book:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Book not found.")
    return serialize_book(book)


@router.get("/{book_id}/availability", response_model=BookAvailabilityResponse)
def get_book_availability(book_id: str, db: Session = Depends(get_db)):
    book = (
        db.query(Book)
        .options(joinedload(Book.inventory))
        .filter(Book.id == book_id)
        .first()
    )
    if not book:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Book not found.")

    inv = book.inventory
    total = inv.total_copies if inv else 0
    avail = inv.available_copies if inv else 0
    checked_out = inv.checked_out_copies if inv else max(0, total - avail)
    avail_status = f"Available ({avail}/{total} copies)" if avail > 0 else "Checked Out"

    return BookAvailabilityResponse(
        bookId=book.id,
        bookCode=book.book_code,
        title=book.title,
        totalCopies=total,
        availableCopies=avail,
        checkedOutCopies=checked_out,
        status=avail_status,
    )


@router.post("/{book_id}/view")
def record_book_view(
    book_id: str,
    current_user: Optional[User] = Depends(get_current_user_optional),
    db: Session = Depends(get_db),
):
    book = db.query(Book).filter(Book.id == book_id).first()
    if not book:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Book not found.")

    if current_user:
        viewed = list(current_user.viewed_book_ids or [])
        if book_id not in viewed:
            viewed.append(book_id)
            current_user.viewed_book_ids = viewed
            db.commit()
        return {"recorded": True, "viewedCount": len(viewed)}

    return {"recorded": False, "viewedCount": 0}
