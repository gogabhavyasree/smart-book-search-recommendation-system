from datetime import datetime, timezone
from typing import Optional
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session, joinedload

from app.config import settings
from app.database import get_db
from app.models.book import Book
from app.models.chat import ChatMessage, ChatSession
from app.models.user import User
from app.schemas.chat import (
    ChatHistoryResponse,
    ChatMessageSchema,
    ChatRequest,
    ChatResponse,
)
from app.services.llm_service import LLMServiceError, call_gemini_assistant
from app.services.serializers import serialize_book
from app.utils.security import get_current_user

router = APIRouter(prefix="/api/chat", tags=["AI Library Assistant (Gemini)"])


def _format_timestamp(dt: datetime) -> str:
    local_dt = dt.astimezone()
    return local_dt.strftime("%I:%M %p").lstrip("0")


def _serialize_message(msg: ChatMessage, books_by_id: dict) -> ChatMessageSchema:
    hydrated_books = [
        serialize_book(books_by_id[bid])
        for bid in (msg.book_ids or [])
        if bid in books_by_id
    ]
    return ChatMessageSchema(
        id=f"msg-{msg.id}",
        role=msg.role,
        text=msg.content,
        timestamp=_format_timestamp(msg.created_at),
        bookIds=[b.id for b in hydrated_books],
        books=hydrated_books,
    )


def _get_or_create_session(
    db: Session,
    user: User,
    conversation_id: Optional[str],
    first_message: Optional[str] = None,
) -> ChatSession:
    if conversation_id:
        session = (
            db.query(ChatSession)
            .filter(ChatSession.id == conversation_id, ChatSession.user_id == user.id)
            .first()
        )
        if session:
            return session

    new_id = conversation_id or f"chat-{uuid4().hex[:12]}"
    title = (first_message or "Library Consultation").strip()[:120]
    session = ChatSession(id=new_id, user_id=user.id, title=title)
    db.add(session)
    db.flush()
    return session


@router.get("/history", response_model=ChatHistoryResponse)
def get_chat_history(
    conversation_id: Optional[str] = Query(default=None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    session = None
    if conversation_id:
        session = (
            db.query(ChatSession)
            .filter(ChatSession.id == conversation_id, ChatSession.user_id == current_user.id)
            .first()
        )
    else:
        session = (
            db.query(ChatSession)
            .filter(ChatSession.user_id == current_user.id)
            .order_by(ChatSession.updated_at.desc())
            .first()
        )

    if not session:
        return ChatHistoryResponse(conversation_id=conversation_id or "", messages=[])

    books = (
        db.query(Book)
        .options(joinedload(Book.inventory), joinedload(Book.shelf_location))
        .all()
    )
    books_by_id = {b.id: b for b in books}

    return ChatHistoryResponse(
        conversation_id=session.id,
        messages=[_serialize_message(m, books_by_id) for m in session.messages],
    )


@router.delete("/history", status_code=status.HTTP_204_NO_CONTENT)
def clear_chat_history(
    conversation_id: Optional[str] = Query(default=None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = db.query(ChatSession).filter(ChatSession.user_id == current_user.id)
    if conversation_id:
        query = query.filter(ChatSession.id == conversation_id)
    sessions = query.all()
    for s in sessions:
        db.delete(s)
    db.commit()


@router.post("", response_model=ChatResponse)
def chat_with_assistant(
    payload: ChatRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    clean_message = payload.message.strip()
    if not clean_message:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Message cannot be empty.",
        )

    books = (
        db.query(Book)
        .options(joinedload(Book.inventory), joinedload(Book.shelf_location))
        .all()
    )
    books_by_id = {b.id: b for b in books}

    session = _get_or_create_session(
        db=db,
        user=current_user,
        conversation_id=payload.conversation_id,
        first_message=clean_message,
    )
    prior_history = list(session.messages)

    try:
        reply_text, valid_book_ids = call_gemini_assistant(
            user_message=clean_message,
            history=prior_history,
            books=books,
            user=current_user,
        )
    except LLMServiceError as exc:
        db.rollback()
        raise HTTPException(status_code=exc.status_code, detail=exc.detail) from exc

    now = datetime.now(timezone.utc)
    user_msg = ChatMessage(
        session_id=session.id,
        role="user",
        content=clean_message,
        book_ids=[],
        created_at=now,
    )
    assistant_msg = ChatMessage(
        session_id=session.id,
        role="assistant",
        content=reply_text,
        book_ids=valid_book_ids,
        created_at=now,
    )
    session.updated_at = now
    db.add(user_msg)
    db.add(assistant_msg)
    db.commit()
    db.refresh(assistant_msg)

    hydrated_books = [
        serialize_book(books_by_id[bid]) for bid in valid_book_ids if bid in books_by_id
    ]

    return ChatResponse(
        conversation_id=session.id,
        reply=reply_text,
        recommended_book_ids=valid_book_ids,
        recommended_books=hydrated_books,
        model=settings.GEMINI_MODEL,
        assistant_message=_serialize_message(assistant_msg, books_by_id),
    )
