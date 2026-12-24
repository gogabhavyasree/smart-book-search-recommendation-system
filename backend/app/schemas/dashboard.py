from pydantic import BaseModel


class DashboardStatsResponse(BaseModel):
    totalBooks: int
    availableBooks: int
    booksViewed: int
    savedBooks: int
    catalogTitles: int
    catalogAvailableCopies: int
