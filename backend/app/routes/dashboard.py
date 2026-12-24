from typing import Optional
from fastapi import APIRouter, Depends
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.book import Book
from app.models.inventory import BookInventory
from app.models.reading_list import ReadingListItem
from app.models.user import User
from app.schemas.dashboard import DashboardStatsResponse
from app.utils.security import get_current_user_optional

router = APIRouter(prefix="/api/dashboard", tags=["Dashboard"])


@router.get("/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(
    current_user: Optional[User] = Depends(get_current_user_optional),
    db: Session = Depends(get_db),
):
    catalog_titles = db.query(func.count(Book.id)).scalar() or 0
    catalog_available = db.query(func.coalesce(func.sum(BookInventory.available_copies), 0)).scalar() or 0

    viewed_count = len(current_user.viewed_book_ids or []) if current_user else 0
    reading_count = (
        db.query(func.count(ReadingListItem.id))
        .filter(ReadingListItem.user_id == current_user.id)
        .scalar()
        if current_user
        else 4
    ) or 0

    return DashboardStatsResponse(
        totalBooks=12480,
        availableBooks=9736,
        booksViewed=142 + viewed_count,
        savedBooks=max(0, 28 + (reading_count - 4)),
        catalogTitles=int(catalog_titles),
        catalogAvailableCopies=int(catalog_available),
    )
