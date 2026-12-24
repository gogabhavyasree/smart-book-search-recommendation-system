from typing import List, Optional, Tuple

from app.models.book import Book
from app.models.user import User


def get_personalized_book_recommendations(
    books: List[Book],
    user: Optional[User] = None,
    department_override: Optional[str] = None,
    interests_override: Optional[List[str]] = None,
) -> List[Tuple[Book, int, str]]:
    dept = (department_override or (user.department if user else "") or "").lower()
    year = (user.year_of_study if user else "") or ""
    interests = interests_override if interests_override is not None else (user.interests if user else [])

    is_early_year = "1st" in year.lower() or "2nd" in year.lower()
    dept_keywords = [w for w in dept.split() if len(w) > 3]

    scored: List[Tuple[Book, int, str]] = []

    for book in books:
        score = book.rating * 10
        reasons: List[str] = []

        book_dept = (book.department or "").lower()
        if dept_keywords and any(kw in book_dept for kw in dept_keywords):
            score += 24
            display_dept = department_override or (user.department if user else "your department")
            reasons.append(f"aligned with {display_dept}")

        if year:
            if is_early_year and book.difficulty == "Beginner":
                score += 14
                reasons.append("suited to foundational year coursework")
            elif not is_early_year and book.difficulty != "Beginner":
                score += 10
                reasons.append("matches upper-level academic depth")

        matched_interests = [
            tag
            for tag in interests
            if book.category.lower() == tag.lower()
            or any(tag.lower() in s.lower() for s in (book.subjects or []))
        ]
        if matched_interests:
            score += len(matched_interests) * 22
            reasons.append(f"matches your interest in {', '.join(matched_interests)}")

        if book.is_popular:
            score += 8

        explanation = (
            f"Recommended because it is {' and '.join(reasons)}."
            if reasons
            else f"High-rated ({book.rating:.1f}/5) academic reference in {book.category}."
        )
        match_percent = min(98, max(72, round(score)))
        scored.append((book, match_percent, explanation))

    scored.sort(key=lambda item: (item[1], item[0].rating), reverse=True)
    return scored


def get_similar_books_rule_based(
    target: Book,
    all_books: List[Book],
    limit: int = 4,
) -> List[Tuple[Book, int, str]]:
    target_subjects = {s.lower() for s in (target.subjects or [])}
    scored: List[Tuple[Book, int, str]] = []

    for candidate in all_books:
        if candidate.id == target.id:
            continue
        score = 0
        if candidate.category == target.category:
            score += 45
        if candidate.department == target.department:
            score += 15
        if candidate.difficulty == target.difficulty:
            score += 12

        shared_subjects = [s for s in (candidate.subjects or []) if s.lower() in target_subjects]
        score += len(shared_subjects) * 16

        sim_score = min(98, max(64, 58 + score))
        reason = (
            f"Shares {' & '.join(shared_subjects[:2])} topics in {candidate.category}."
            if shared_subjects
            else f"Related {candidate.category} title at {candidate.difficulty} level."
        )
        scored.append((candidate, sim_score, reason))

    scored.sort(key=lambda item: (item[1], item[0].rating), reverse=True)
    return scored[:limit]
