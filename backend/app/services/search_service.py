import re
from typing import List, Tuple

from app.models.book import Book

CONCEPT_EXPANSIONS = {
    "dsa": ["data structures", "algorithms", "trees", "graphs", "sorting", "recursion", "dynamic programming", "complexity"],
    "algorithm": ["algorithms", "dsa", "sorting", "graphs", "dynamic programming", "searching"],
    "algorithms": ["dsa", "data structures", "trees", "graphs", "complexity"],
    "beginner": ["fundamentals", "introduction", "crash course", "head first", "basics", "starter"],
    "starter": ["beginner", "fundamentals", "introduction"],
    "basics": ["beginner", "fundamentals", "introduction"],
    "oop": ["object oriented", "java", "classes", "inheritance", "design patterns"],
    "java": ["oop", "object oriented", "collections", "threads", "concurrency", "generics"],
    "python": ["scripting", "pandas", "numpy", "automation", "data analysis", "django"],
    "ml": ["machine learning", "scikit-learn", "tensorflow", "regression", "classification", "bayesian"],
    "ai": ["artificial intelligence", "deep learning", "neural networks", "llm", "transformers", "nlp"],
    "llm": ["large language model", "transformers", "attention", "generative ai", "nlp"],
    "nlp": ["natural language processing", "transformers", "embeddings", "text"],
    "dbms": ["database", "sql", "relational", "normalization", "transactions", "indexing", "nosql"],
    "database": ["dbms", "sql", "relational", "normalization", "acid", "replication"],
    "sql": ["dbms", "database", "relational", "joins", "queries"],
    "web": ["web development", "javascript", "react", "html", "css", "frontend", "system design"],
    "frontend": ["react", "html", "css", "javascript", "web development"],
    "backend": ["system design", "distributed", "microservices", "database", "java", "python"],
    "math": ["mathematics", "linear algebra", "discrete", "calculus", "probability", "matrices"],
    "electronics": ["digital logic", "circuits", "microelectronic", "mosfet", "verilog", "analog"],
    "os": ["operating systems", "processes", "scheduling", "memory", "deadlocks"],
    "network": ["computer networking", "tcp/ip", "http", "routing"],
}

STOP_WORDS = {
    "i", "am", "a", "an", "the", "to", "want", "learn", "who", "and", "or", "for", "of",
    "with", "in", "on", "about", "looking", "book", "books", "find", "me", "some", "good",
    "best", "that", "eventually", "master", "understand", "how", "need", "guide",
}


def tokenize_query(query: str) -> List[str]:
    cleaned = re.sub(r"[^a-z0-9\s+.#-]", " ", (query or "").lower())
    return [t.strip() for t in cleaned.split() if len(t.strip()) > 1 and t.strip() not in STOP_WORDS]


def score_books_by_query(books: List[Book], query: str) -> List[Tuple[Book, int, str]]:
    clean_query = (query or "").strip()
    if not clean_query:
        return [(b, 80, "Catalog browse — sorted by selected criteria.") for b in books]

    raw_tokens = tokenize_query(clean_query)
    expanded_terms = set(raw_tokens)
    for token in raw_tokens:
        for syn in CONCEPT_EXPANSIONS.get(token, []):
            expanded_terms.add(syn)

    lower_query = clean_query.lower()
    wants_beginner = any(w in lower_query for w in ("beginner", "start", "basic", "intro"))
    wants_advanced = any(w in lower_query for w in ("advanced", "deep", "master"))

    results: List[Tuple[Book, int, str]] = []

    for book in books:
        score = 0.0
        matched_concepts: List[str] = []

        title_l = book.title.lower()
        author_l = book.author.lower()
        cat_l = book.category.lower()
        subjects_l = [s.lower() for s in (book.subjects or [])]
        desc_l = book.description.lower()
        diff_l = book.difficulty.lower()

        if lower_query in title_l:
            score += 65
            matched_concepts.append(book.title)
        if lower_query in author_l:
            score += 55
            matched_concepts.append(book.author)
        if cat_l == lower_query:
            score += 50
            matched_concepts.append(book.category)

        for term in expanded_terms:
            weight = 1.0 if term in raw_tokens else 0.65
            if term in title_l:
                score += 24 * weight
                matched_concepts.append(term)
            if term in cat_l:
                score += 20 * weight
                matched_concepts.append(book.category)
            if term in author_l:
                score += 18 * weight
                matched_concepts.append(book.author)
            if any(term in s for s in subjects_l):
                score += 18 * weight
                matched_concepts.append(term)
            if term in desc_l:
                score += 10 * weight
                matched_concepts.append(term)
            if term in diff_l:
                score += 12 * weight

        if wants_beginner and book.difficulty == "Beginner":
            score += 16
        if wants_advanced and book.difficulty == "Advanced":
            score += 16

        if score > 0:
            normalized = min(99, max(58, round(52 + min(47.0, score * 0.65))))
            unique_concepts = list(dict.fromkeys(matched_concepts))[:4]
            reason = (
                f"Matched concepts: {', '.join(unique_concepts)} ({book.difficulty} level)."
                if unique_concepts
                else f"Relevant {book.category} resource matching your search."
            )
            results.append((book, normalized, reason))

    results.sort(key=lambda item: (item[1], item[0].rating), reverse=True)
    return results
