from pydantic import BaseModel, Field


class ReadingListAddRequest(BaseModel):
    bookId: str
    status: str = Field(default="Want to Read", max_length=40)


class ReadingListUpdateRequest(BaseModel):
    status: str = Field(min_length=2, max_length=40)


class ReadingListItemResponse(BaseModel):
    bookId: str
    status: str
    addedAt: str
