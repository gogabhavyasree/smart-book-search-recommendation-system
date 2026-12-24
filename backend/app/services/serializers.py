from typing import Optional
from app.models.book import Book
from app.models.user import User
from app.schemas.auth import UserResponse
from app.schemas.book import BookResponse, ShelfLocationSchema


def serialize_user(user: User) -> UserResponse:
    return UserResponse(
        id=user.id,
        fullName=user.full_name,
        email=user.email,
        institutionId=user.institution_id,
        department=user.department,
        role=user.role,
        yearOfStudy=user.year_of_study,
        interests=list(user.interests or []),
        profilePhoto=user.profile_photo,
    )


def serialize_book(
    book: Book,
    relevance_score: Optional[int] = None,
    match_reason: Optional[str] = None,
) -> BookResponse:
    inv = book.inventory
    loc = book.shelf_location

    return BookResponse(
        id=book.id,
        bookCode=book.book_code,
        title=book.title,
        author=book.author,
        isbn=book.isbn,
        publisher=book.publisher,
        year=book.year,
        edition=book.edition,
        pages=book.pages,
        category=book.category,
        subjects=list(book.subjects or []),
        difficulty=book.difficulty,
        rating=book.rating,
        reviewCount=book.review_count,
        description=book.description,
        department=book.department,
        availableCopies=inv.available_copies if inv else 0,
        totalCopies=inv.total_copies if inv else 0,
        isPopular=book.is_popular,
        isRecentlyAdded=book.is_recently_added,
        shelfLocation=ShelfLocationSchema(
            floor=loc.floor if loc else "1st Floor",
            block=loc.block if loc else "Block A",
            rack=loc.rack if loc else "Rack 01",
            shelf=loc.shelf if loc else "Shelf 1",
            callNumber=loc.call_number if loc else book.book_code,
            qrPayload=loc.qr_payload if loc else f"SMART-LIBRARY|{book.book_code}",
        ),
        relevanceScore=relevance_score,
        matchReason=match_reason,
    )
