from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.models.book import Book
from app.models.user import User
from app.schemas.book import BookRecommendationResponse, SimilarBookResponse
from app.services.recommendation_service import (
    get_personalized_book_recommendations,
    get_similar_books_rule_based,
)
from app.services.serializers import serialize_book
from app.utils.security import get_current_user_optional

router = APIRouter(tags=["Recommendations"])


@router.get("/api/recommendations", response_model=List[BookRecommendationResponse])
def get_recommendations(
    department: Optional[str] = Query(default=None),
    interests: Optional[str] = Query(default=None, description="Comma-separated interest tags"),
    limit: int = Query(default=12, ge=1, le=34),
    current_user: Optional[User] = Depends(get_current_user_optional),
    db: Session = Depends(get_db),
):
    books = (
        db.query(Book)
        .options(joinedload(Book.inventory), joinedload(Book.shelf_location))
        .all()
    )
    interests_list = (
        [i.strip() for i in interests.split(",") if i.strip()]
        if interests is not None
        else None
    )

    ranked = get_personalized_book_recommendations(
        books=books,
        user=current_user,
        department_override=department,
        interests_override=interests_list,
    )[:limit]

    return [
        BookRecommendationResponse(
            **serialize_book(book).model_dump(),
            matchPercent=match_percent,
            explanation=explanation,
        )
        for book, match_percent, explanation in ranked
    ]


@router.get("/api/books/{book_id}/similar", response_model=List[SimilarBookResponse])
def get_similar_books(
    book_id: str,
    limit: int = Query(default=4, ge=1, le=10),
    db: Session = Depends(get_db),
):
    books = (
        db.query(Book)
        .options(joinedload(Book.inventory), joinedload(Book.shelf_location))
        .all()
    )
    target = next((b for b in books if b.id == book_id), None)
    if not target:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Book not found.")

    similar = get_similar_books_rule_based(target, books, limit=limit)
    return [
        SimilarBookResponse(
            **serialize_book(book).model_dump(),
            similarityScore=sim_score,
            similarityReason=reason,
        )
        for book, sim_score, reason in similar
    ]
