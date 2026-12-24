import json
from typing import Any, Dict, List, Optional, Tuple

import httpx

from app.config import settings
from app.models.book import Book
from app.models.chat import ChatMessage
from app.models.user import User
from app.services.search_service import score_books_by_query


class LLMServiceError(Exception):
    def __init__(self, status_code: int, detail: str):
        self.status_code = status_code
        self.detail = detail
        super().__init__(detail)


def _format_catalog_context(books: List[Book], query: str) -> str:
    """Build compact, strictly factual PostgreSQL catalog records for Gemini context."""
    top_scored = score_books_by_query(books, query)[:8]
    prioritized_ids = {b.id for b, _, _ in top_scored}

    ordered_books = [b for b, _, _ in top_scored] + [
        b for b in books if b.id not in prioritized_ids
    ]

    lines = []
    for b in ordered_books:
        inv = b.inventory
        loc = b.shelf_location
        avail = inv.available_copies if inv else 0
        total = inv.total_copies if inv else 0
        loc_str = (
            f"{loc.floor}, {loc.block}, {loc.rack}, {loc.shelf} (Call: {loc.call_number})"
            if loc
            else "Location unavailable"
        )
        subjects = ", ".join(b.subjects or [])
        lines.append(
            f"- id={b.id} | code={b.book_code} | title=\"{b.title}\" | author=\"{b.author}\" | "
            f"category={b.category} | difficulty={b.difficulty} | rating={b.rating} | pages={b.pages} | "
            f"year={b.year} | available={avail}/{total} | shelf=\"{loc_str}\" | subjects=[{subjects}]"
        )
    return "\n".join(lines)


def _build_system_instruction(user: Optional[User], catalog_context: str) -> str:
    user_context = (
        f"Student/Faculty Profile: {user.full_name} ({user.role}), Department: {user.department}, "
        f"Year: {user.year_of_study}, Interests: {', '.join(user.interests or [])}."
        if user
        else "Authenticated University Library Reader."
    )

    return (
        "You are the Smart Library AI Assistant for a university digital library.\n"
        f"{user_context}\n\n"
        "STRICT FACTUAL GROUNDING RULES:\n"
        "1. ONLY recommend, compare, or cite books that appear in the PostgreSQL CATALOG RECORDS below.\n"
        "2. NEVER invent book titles, availability numbers, shelf locations, call numbers, or book IDs.\n"
        "3. When asked about availability or shelf locations, quote the exact `available=X/Y` and `shelf=...` values from the catalog record.\n"
        "4. Support: beginner/intermediate/advanced recommendations, subject & exam preparation guidance, side-by-side book comparisons, similar book suggestions, and multi-turn follow-up questions.\n"
        "5. Include `recommended_book_ids` containing 0 to 4 valid `id` strings (e.g. `bk-01`) from the catalog that directly support your answer.\n"
        "6. Format your `reply` clearly in concise academic prose using **bold** for book titles and bullet points where helpful.\n\n"
        "POSTGRESQL CATALOG RECORDS:\n"
        f"{catalog_context}"
    )


def _build_gemini_contents(
    history: List[ChatMessage],
    current_message: str,
    books_by_id: Dict[str, Book],
) -> List[Dict[str, Any]]:
    contents: List[Dict[str, Any]] = []
    # Include up to last 12 messages for multi-turn conversation context
    for msg in history[-12:]:
        role = "model" if msg.role == "assistant" else "user"
        text = msg.content
        if msg.role == "assistant" and msg.book_ids:
            titles = [
                f"{books_by_id[bid].title} ({bid})"
                for bid in msg.book_ids
                if bid in books_by_id
            ]
            if titles:
                text = f"{text}\n[Previously referenced books: {', '.join(titles)}]"
        contents.append({"role": role, "parts": [{"text": text}]})

    contents.append({"role": "user", "parts": [{"text": current_message}]})
    return contents


def call_gemini_assistant(
    user_message: str,
    history: List[ChatMessage],
    books: List[Book],
    user: Optional[User] = None,
) -> Tuple[str, List[str]]:
    api_key = (settings.GEMINI_API_KEY or "").strip()
    if not api_key or api_key == "your-google-gemini-api-key-here":
        raise LLMServiceError(
            status_code=503,
            detail="GEMINI_API_KEY is not configured. Add a valid Google Gemini API key to backend/.env and restart the backend.",
        )

    books_by_id = {b.id: b for b in books}
    catalog_context = _format_catalog_context(books, user_message)
    system_instruction = _build_system_instruction(user, catalog_context)
    contents = _build_gemini_contents(history, user_message, books_by_id)

    endpoint = (
        f"https://generativelanguage.googleapis.com/v1beta/models/"
        f"{settings.GEMINI_MODEL}:generateContent?key={api_key}"
    )

    payload = {
        "system_instruction": {"parts": [{"text": system_instruction}]},
        "contents": contents,
        "generationConfig": {
            "temperature": 0.3,
            "maxOutputTokens": 1024,
            "responseMimeType": "application/json",
            "responseSchema": {
                "type": "OBJECT",
                "properties": {
                    "reply": {"type": "STRING"},
                    "recommended_book_ids": {
                        "type": "ARRAY",
                        "items": {"type": "STRING"},
                    },
                },
                "required": ["reply", "recommended_book_ids"],
            },
        },
    }

    try:
        with httpx.Client(timeout=25.0) as client:
            response = client.post(endpoint, json=payload)
    except httpx.TimeoutException as exc:
        raise LLMServiceError(
            status_code=504,
            detail="Timed out waiting for Google Gemini API. Please retry.",
        ) from exc
    except httpx.RequestError as exc:
        raise LLMServiceError(
            status_code=502,
            detail=f"Network error contacting Google Gemini API: {exc}",
        ) from exc

    if response.status_code == 429:
        raise LLMServiceError(
            status_code=429,
            detail="Google Gemini API rate limit reached. Please wait a moment and retry.",
        )
    if response.status_code in (401, 403):
        raise LLMServiceError(
            status_code=502,
            detail="Google Gemini API key was rejected. Verify GEMINI_API_KEY in backend/.env.",
        )
    if response.status_code >= 400:
        err_msg = response.text[:300]
        try:
            err_json = response.json()
            err_msg = err_json.get("error", {}).get("message", err_msg)
        except Exception:
            pass
        raise LLMServiceError(
            status_code=502,
            detail=f"Google Gemini API error ({response.status_code}): {err_msg}",
        )

    try:
        data = response.json()
        raw_text = data["candidates"][0]["content"]["parts"][0]["text"]
        parsed = json.loads(raw_text)
        reply_text = str(parsed.get("reply") or "").strip()
        raw_ids = parsed.get("recommended_book_ids") or []
    except Exception as exc:
        raise LLMServiceError(
            status_code=502,
            detail="Received an unexpected response format from Google Gemini API.",
        ) from exc

    if not reply_text:
        raise LLMServiceError(
            status_code=502,
            detail="Google Gemini returned an empty response. Please retry.",
        )

    # Strictly filter recommended_book_ids against actual PostgreSQL book IDs
    valid_ids: List[str] = []
    for bid in raw_ids:
        clean_id = str(bid).strip()
        if clean_id in books_by_id and clean_id not in valid_ids:
            valid_ids.append(clean_id)

    return reply_text, valid_ids[:4]
