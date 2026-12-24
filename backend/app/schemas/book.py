from typing import List, Optional
from pydantic import BaseModel


class ShelfLocationSchema(BaseModel):
    floor: str
    block: str
    rack: str
    shelf: str
    callNumber: str
    qrPayload: Optional[str] = None


class InventorySchema(BaseModel):
    totalCopies: int
    availableCopies: int
    checkedOutCopies: int


class BookResponse(BaseModel):
    id: str
    bookCode: str
    title: str
    author: str
    isbn: str
    publisher: str
    year: int
    edition: str
    pages: int
    category: str
    subjects: List[str]
    difficulty: str
    rating: float
    reviewCount: int
    description: str
    department: str
    availableCopies: int
    totalCopies: int
    isPopular: bool
    isRecentlyAdded: bool
    shelfLocation: ShelfLocationSchema
    relevanceScore: Optional[int] = None
    matchReason: Optional[str] = None


class BookAvailabilityResponse(BaseModel):
    bookId: str
    bookCode: str
    title: str
    totalCopies: int
    availableCopies: int
    checkedOutCopies: int
    status: str


class BookRecommendationResponse(BookResponse):
    matchPercent: int
    explanation: str


class SimilarBookResponse(BookResponse):
    similarityScore: int
    similarityReason: str


class ShelfFinderResponse(BaseModel):
    book: BookResponse
    shelfLocation: ShelfLocationSchema
    availability: BookAvailabilityResponse
