from app.schemas.auth import (
    TokenResponse,
    UserRegisterRequest,
    UserLoginRequest,
    UserProfileUpdate,
    PasswordResetRequest,
    UserResponse,
)
from app.schemas.book import (
    ShelfLocationSchema,
    InventorySchema,
    BookResponse,
    BookAvailabilityResponse,
    BookRecommendationResponse,
    SimilarBookResponse,
    ShelfFinderResponse,
)
from app.schemas.reading_list import (
    ReadingListAddRequest,
    ReadingListUpdateRequest,
    ReadingListItemResponse,
)
from app.schemas.dashboard import DashboardStatsResponse
from app.schemas.chat import ChatHistoryResponse, ChatMessageSchema, ChatRequest, ChatResponse

__all__ = [
    "TokenResponse",
    "UserRegisterRequest",
    "UserLoginRequest",
    "UserProfileUpdate",
    "PasswordResetRequest",
    "UserResponse",
    "ShelfLocationSchema",
    "InventorySchema",
    "BookResponse",
    "BookAvailabilityResponse",
    "BookRecommendationResponse",
    "SimilarBookResponse",
    "ShelfFinderResponse",
    "ReadingListAddRequest",
    "ReadingListUpdateRequest",
    "ReadingListItemResponse",
    "DashboardStatsResponse",
    "ChatRequest",
    "ChatResponse",
    "ChatMessageSchema",
    "ChatHistoryResponse",
]
