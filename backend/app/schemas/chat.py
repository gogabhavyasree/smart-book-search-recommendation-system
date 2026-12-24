from typing import List, Optional
from pydantic import BaseModel, Field

from app.schemas.book import BookResponse


class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=2000)
    conversation_id: Optional[str] = Field(default=None, max_length=64)


class ChatMessageSchema(BaseModel):
    id: str
    role: str
    text: str
    timestamp: str
    bookIds: List[str] = Field(default_factory=list)
    books: List[BookResponse] = Field(default_factory=list)


class ChatResponse(BaseModel):
    conversation_id: str
    reply: str
    recommended_book_ids: List[str] = Field(default_factory=list)
    recommended_books: List[BookResponse] = Field(default_factory=list)
    model: str
    assistant_message: ChatMessageSchema


class ChatHistoryResponse(BaseModel):
    conversation_id: str
    messages: List[ChatMessageSchema] = Field(default_factory=list)
