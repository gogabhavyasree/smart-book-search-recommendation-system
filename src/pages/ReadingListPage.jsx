import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, Search, Trash2, MapPin, Plus, BookOpen } from 'lucide-react';
import { BOOK_CATEGORIES } from '../data/booksData';
import { useLibrary } from '../context/LibraryContext';
import { getBookCoverUrl } from '../utils/bookCoverGenerator';

const STATUS_OPTIONS = ['Want to Read', 'Currently Reading', 'Completed'];

export default function ReadingListPage() {
  const { books, readingList, toggleReadingList, updateReadingStatus } = useLibrary();
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');

  const savedBooks = useMemo(() => {
    return readingList
      .map((entry) => {
        const book = books.find((b) => b.id === entry.bookId);
        return book ? { ...book, readingStatus: entry.status, addedAt: entry.addedAt } : null;
      })
      .filter(Boolean);
  }, [books, readingList]);

  const filtered = useMemo(() => {
    return savedBooks.filter((b) => {
      const matchesCat = categoryFilter === 'All' || b.category === categoryFilter;
      const q = searchTerm.trim().toLowerCase();
      const matchesQuery =
        !q ||
        b.title.toLowerCase().includes(q) ||
        b.author.toLowerCase().includes(q) ||
        b.category.toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [savedBooks, categoryFilter, searchTerm]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:flex-row sm:items-center sm:p-6">
        <div>
          <h2 className="font-serif text-xl font-bold text-[#1E3557]">My Saved Reading List</h2>
          <p className="mt-1 text-xs text-[#68737D]">
            Persisted locally in your browser. Organize books you plan to borrow or study.
          </p>
        </div>
        <Link
          to="/search"
          className="inline-flex items-center gap-2 rounded-lg bg-[#1E3557] px-4 py-2 text-xs font-semibold text-white hover:bg-[#365B7D]"
        >
          <Plus className="h-4 w-4" />
          Browse &amp; Add Books
        </Link>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#68737D]" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Filter saved books by title or author..."
            className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm outline-none focus:border-[#365B7D]"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#263238] sm:w-56"
        >
          <option value="All">All Categories ({savedBooks.length})</option>
          {BOOK_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      {/* List */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
          <Bookmark className="h-10 w-10 text-[#68737D]" />
          <h3 className="mt-3 font-serif text-lg font-bold text-[#1E3557]">
            {savedBooks.length === 0 ? 'Your Reading List is empty' : 'No saved books match your filter'}
          </h3>
          <p className="mt-1 max-w-md text-xs text-[#68737D]">
            {savedBooks.length === 0
              ? 'Save textbooks from Search Books, AI Recommendations, or Dashboard to track them here.'
              : 'Try clearing your search or category filter.'}
          </p>
          <Link
            to="/search"
            className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#1E3557] px-4 py-2 text-xs font-semibold text-white hover:bg-[#365B7D]"
          >
            <BookOpen className="h-4 w-4" />
            Explore Catalog
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((book) => (
            <div
              key={book.id}
              className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center"
            >
              <div className="flex gap-4">
                <Link to={`/books/${book.id}`} className="shrink-0">
                  <img
                    src={getBookCoverUrl(book)}
                    alt={`${book.title} cover`}
                    className="h-24 w-18 rounded border border-slate-200 object-cover"
                  />
                </Link>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded bg-[#1E3557]/10 px-2 py-0.5 text-[11px] font-semibold text-[#1E3557]">
                      {book.category}
                    </span>
                    <span className="text-[11px] text-[#68737D]">Saved on {book.addedAt}</span>
                  </div>
                  <Link
                    to={`/books/${book.id}`}
                    className="mt-1 block font-serif text-base font-bold text-[#1E3557] hover:text-[#365B7D]"
                  >
                    {book.title}
                  </Link>
                  <p className="text-xs text-[#68737D]">{book.author}</p>
                  <Link
                    to={`/qr-shelf-finder?bookId=${book.id}`}
                    className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-[#527C78] hover:text-[#1E3557]"
                  >
                    <MapPin className="h-3.5 w-3.5" />
                    {book.shelfLocation.floor}, {book.shelfLocation.block}, {book.shelfLocation.rack}
                  </Link>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 sm:justify-end">
                <select
                  value={book.readingStatus}
                  onChange={(e) => updateReadingStatus(book.id, e.target.value)}
                  aria-label={`Reading status for ${book.title}`}
                  className="rounded-lg border border-slate-300 bg-[#F5F6F4] px-3 py-1.5 text-xs font-medium text-[#263238]"
                >
                  {STATUS_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>

                <Link
                  to={`/books/${book.id}`}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-[#1E3557] hover:bg-[#F5F6F4]"
                >
                  Details
                </Link>

                <button
                  type="button"
                  onClick={() => toggleReadingList(book.id)}
                  className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Remove
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
