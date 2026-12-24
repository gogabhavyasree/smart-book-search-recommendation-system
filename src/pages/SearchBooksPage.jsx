import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Search,
  SlidersHorizontal,
  History,
  X,
  Sparkles,
  RotateCcw,
  BookX,
} from 'lucide-react';
import { BOOK_CATEGORIES } from '../data/booksData';
import { useLibrary } from '../context/LibraryContext';
import { runSemanticSearch } from '../utils/semanticSearch';
import { api } from '../services/api';
import BookCard from '../components/BookCard';

const SEARCH_SUGGESTIONS = [
  'I am a beginner who wants to learn Java programming and DSA',
  'Neural networks, transformers, and LLMs',
  'SQL normalization, indexing, and distributed databases',
  'Linear algebra and mathematics for machine learning',
  'Digital logic design and MOSFET microelectronics',
];

export default function SearchBooksPage() {
  const { books, searchHistory, addSearchHistory, clearSearchHistory } = useLibrary();
  const [searchParams, setSearchParams] = useSearchParams();

  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [selectedCategory, setSelectedCategory] = useState(searchParams.get('category') || 'All');
  const [selectedAuthor, setSelectedAuthor] = useState('All');
  const [minRating, setMinRating] = useState('0');
  const [availabilityFilter, setAvailabilityFilter] = useState('all');
  const [sortBy, setSortBy] = useState(searchParams.get('sort') || 'relevance');
  const [isSearching, setIsSearching] = useState(false);
  const [remoteResults, setRemoteResults] = useState(null);

  useEffect(() => {
    let active = true;
    api
      .listBooks({
        q: query.trim() || undefined,
        category: selectedCategory,
        author: selectedAuthor,
        min_rating: minRating !== '0' ? minRating : undefined,
        availability: availabilityFilter,
        sort: sortBy,
      })
      .then((data) => {
        if (active && Array.isArray(data)) {
          setRemoteResults(data);
        }
      })
      .catch(() => {
        if (active) setRemoteResults(null);
      });
    return () => {
      active = false;
    };
  }, [query, selectedCategory, selectedAuthor, minRating, availabilityFilter, sortBy]);

  const uniqueAuthors = useMemo(() => {
    const authors = Array.from(new Set(books.map((b) => b.author.split(',')[0].trim()))).sort();
    return ['All', ...authors];
  }, [books]);

  const triggerSimulatedSearch = (term) => {
    setIsSearching(true);
    if (term.trim()) {
      addSearchHistory(term.trim());
      setSearchParams({ q: term.trim() });
    } else {
      setSearchParams({});
    }
    setTimeout(() => setIsSearching(false), 240);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    triggerSimulatedSearch(query);
  };

  const handleSuggestionClick = (suggestion) => {
    setQuery(suggestion);
    triggerSimulatedSearch(suggestion);
  };

  const clearAllFilters = () => {
    setQuery('');
    setSelectedCategory('All');
    setSelectedAuthor('All');
    setMinRating('0');
    setAvailabilityFilter('all');
    setSortBy('relevance');
    setSearchParams({});
  };

  const localResults = useMemo(() => {
    let base = runSemanticSearch(books, query);

    if (selectedCategory !== 'All') {
      base = base.filter((b) => b.category === selectedCategory);
    }
    if (selectedAuthor !== 'All') {
      base = base.filter((b) => b.author.toLowerCase().includes(selectedAuthor.toLowerCase()));
    }
    if (Number(minRating) > 0) {
      base = base.filter((b) => b.rating >= Number(minRating));
    }
    if (availabilityFilter === 'available') {
      base = base.filter((b) => b.availableCopies > 0);
    } else if (availabilityFilter === 'unavailable') {
      base = base.filter((b) => b.availableCopies === 0);
    }

    if (sortBy === 'rating') {
      base = [...base].sort((a, b) => b.rating - a.rating);
    } else if (sortBy === 'title') {
      base = [...base].sort((a, b) => a.title.localeCompare(b.title));
    } else if (sortBy === 'newest') {
      base = [...base].sort((a, b) => b.year - a.year);
    }

    return base;
  }, [books, query, selectedCategory, selectedAuthor, minRating, availabilityFilter, sortBy]);

  const filteredResults = remoteResults ?? localResults;

  return (
    <div className="space-y-6">
      {/* Header + Natural Language Search Bar */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-serif text-xl font-bold text-[#1E3557]">
              Smart Semantic Book Search
            </h2>
            <p className="text-xs text-[#68737D]">
              Search by title, author, subject, or natural-language learning goals (Simulated Semantic Engine).
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#B79555]/40 bg-[#B79555]/10 px-3 py-1 text-[11px] font-semibold text-[#8C6D32]">
            <Sparkles className="h-3.5 w-3.5" />
            Demo Semantic Matcher Active
          </span>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#68737D]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder='Try: "I am a beginner who wants to learn Java programming and DSA"'
              className="w-full rounded-lg border border-slate-300 bg-[#F5F6F4]/50 py-2.5 pl-10 pr-9 text-sm text-[#263238] outline-none focus:border-[#365B7D] focus:bg-white"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#68737D] hover:text-[#1E3557]"
                aria-label="Clear query"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          <button
            type="submit"
            className="rounded-lg bg-[#1E3557] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#365B7D]"
          >
            Search
          </button>
        </form>

        {/* Suggestions */}
        <div className="mt-4 space-y-2">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#68737D]">
            Try Natural-Language Queries
          </p>
          <div className="flex flex-wrap gap-2">
            {SEARCH_SUGGESTIONS.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => handleSuggestionClick(s)}
                className="rounded-full border border-slate-200 bg-[#F5F6F4] px-3 py-1 text-xs text-[#1E3557] transition-colors hover:border-[#365B7D] hover:bg-white"
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        {/* Search History */}
        {searchHistory.length > 0 && (
          <div className="mt-4 border-t border-slate-100 pt-3">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#68737D]">
                <History className="h-3.5 w-3.5" />
                Recent Searches
              </span>
              <button
                type="button"
                onClick={clearSearchHistory}
                className="text-[11px] font-medium text-[#365B7D] hover:text-[#1E3557]"
              >
                Clear History
              </button>
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              {searchHistory.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => handleSuggestionClick(item)}
                  className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs text-[#263238] hover:border-[#365B7D]"
                >
                  {item}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Filters & Sorting Bar */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#1E3557]">
            <SlidersHorizontal className="h-4 w-4 text-[#365B7D]" />
            Refine Search Results
          </div>
          <button
            type="button"
            onClick={clearAllFilters}
            className="inline-flex items-center gap-1 text-xs font-medium text-[#365B7D] hover:text-[#1E3557]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Clear Filters
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label className="mb-1 block text-[11px] font-medium text-[#68737D]">Category</label>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-[#263238]"
            >
              <option value="All">All Categories</option>
              {BOOK_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-medium text-[#68737D]">Author</label>
            <select
              value={selectedAuthor}
              onChange={(e) => setSelectedAuthor(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-[#263238]"
            >
              {uniqueAuthors.map((auth) => (
                <option key={auth} value={auth}>
                  {auth === 'All' ? 'All Authors' : auth}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-medium text-[#68737D]">
              Minimum Rating
            </label>
            <select
              value={minRating}
              onChange={(e) => setMinRating(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-[#263238]"
            >
              <option value="0">Any Rating</option>
              <option value="4.5">4.5 Stars &amp; Up</option>
              <option value="4.7">4.7 Stars &amp; Up</option>
              <option value="4.8">4.8 Stars &amp; Up</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-medium text-[#68737D]">
              Availability
            </label>
            <select
              value={availabilityFilter}
              onChange={(e) => setAvailabilityFilter(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-[#263238]"
            >
              <option value="all">All Copies</option>
              <option value="available">Available Now</option>
              <option value="unavailable">Checked Out (0 copies)</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-medium text-[#68737D]">Sort By</label>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-[#263238]"
            >
              <option value="relevance">Semantic Relevance</option>
              <option value="rating">Highest Rated</option>
              <option value="newest">Recently Published</option>
              <option value="title">Title (A–Z)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Results Area */}
      <div className="space-y-4">
        <div className="flex items-center justify-between text-xs text-[#68737D]">
          <span>
            Showing <strong className="text-[#1E3557]">{filteredResults.length}</strong>{' '}
            {filteredResults.length === 1 ? 'book' : 'books'}
            {query.trim() ? ` for "${query.trim()}"` : ''}
          </span>
        </div>

        {isSearching ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-48 animate-pulse rounded-xl border border-slate-200 bg-white p-4"
              />
            ))}
          </div>
        ) : filteredResults.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
            <BookX className="h-10 w-10 text-[#68737D]" />
            <h3 className="mt-3 font-serif text-lg font-bold text-[#1E3557]">
              No matching books found
            </h3>
            <p className="mt-1 max-w-md text-xs text-[#68737D]">
              Try broadening your semantic query or clearing one or more active filters.
            </p>
            <button
              type="button"
              onClick={clearAllFilters}
              className="mt-4 rounded-lg bg-[#1E3557] px-4 py-2 text-xs font-semibold text-white hover:bg-[#365B7D]"
            >
              Reset All Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filteredResults.map((book) => (
              <BookCard
                key={book.id}
                book={book}
                badgeText={query.trim() ? `${book.relevanceScore}% Match` : undefined}
                reason={query.trim() ? book.matchReason : undefined}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
