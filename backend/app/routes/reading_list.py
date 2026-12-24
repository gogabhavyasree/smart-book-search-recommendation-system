from datetime import datetime, timezone
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.book import Book
from app.models.reading_list import ReadingListItem
from app.models.user import User
from app.schemas.reading_list import (
    ReadingListAddRequest,
    ReadingListItemResponse,
    ReadingListUpdateRequest,
)
from app.utils.security import get_current_user

router = APIRouter(prefix="/api/reading-list", tags=["Reading List"])


@router.get("", response_model=List[ReadingListItemResponse])
def get_reading_list(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    items = (
        db.query(ReadingListItem)
        .filter(ReadingListItem.user_id == current_user.id)
        .order_by(ReadingListItem.added_at.desc())
        .all()
    )
    return [
        ReadingListItemResponse(
            bookId=item.book_id,
            status=item.status,
            addedAt=item.added_at.date().isoformat(),
        )
        for item in items
    ]


@router.post("", response_model=ReadingListItemResponse, status_code=status.HTTP_201_CREATED)
def add_to_reading_list(
    payload: ReadingListAddRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    book = db.query(Book).filter(Book.id == payload.bookId).first()
    if not book:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Book not found.")

    existing = (
        db.query(ReadingListItem)
        .filter(
            ReadingListItem.user_id == current_user.id,
            ReadingListItem.book_id == payload.bookId,
        )
        .first()
    )
    if existing:
        return ReadingListItemResponse(
            bookId=existing.book_id,
            status=existing.status,
            addedAt=existing.added_at.date().isoformat(),
        )

    item = ReadingListItem(
        user_id=current_user.id,
        book_id=payload.bookId,
        status=payload.status,
        added_at=datetime.now(timezone.utc),
    )
    db.add(item)
    db.commit()
    db.refresh(item)
    return ReadingListItemResponse(
        bookId=item.book_id,
        status=item.status,
        addedAt=item.added_at.date().isoformat(),
    )


@router.patch("/{book_id}", response_model=ReadingListItemResponse)
def update_reading_list_status(
    book_id: str,
    payload: ReadingListUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    item = (
        db.query(ReadingListItem)
        .filter(ReadingListItem.user_id == current_user.id, ReadingListItem.book_id == book_id)
        .first()
    )
    if not item:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Book is not in your reading list."
        )
    item.status = payload.status
    db.commit()
    db.refresh(item)
    return ReadingListItemResponse(
        bookId=item.book_id,
        status=item.status,
        addedAt=item.added_at.date().isoformat(),
    )


@router.delete("/{book_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_from_reading_list(
    book_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    item = (
        db.query(ReadingListItem)
        .filter(ReadingListItem.user_id == current_user.id, ReadingListItem.book_id == book_id)
        .first()
    )
    if not item:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Book is not in your reading list."
        )
    db.delete(item)
    db.commit()
