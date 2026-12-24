import React, { useEffect, useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  MapPin,
  Star,
  BookOpen,
  Building2,
  Hash,
  Calendar,
  Layers,
} from 'lucide-react';
import { useLibrary } from '../context/LibraryContext';
import { getBookCoverUrl } from '../utils/bookCoverGenerator';
import { getSimilarBooks } from '../utils/semanticSearch';
import { api } from '../services/api';
import BookCard from '../components/BookCard';

export default function BookDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { books, isInReadingList, toggleReadingList, recordBookView } = useLibrary();

  const fallbackBook = books.find((b) => b.id === id);
  const [remoteBook, setRemoteBook] = useState(null);
  const [remoteSimilar, setRemoteSimilar] = useState(null);

  useEffect(() => {
    let active = true;
    if (!id) return undefined;
    recordBookView(id);

    Promise.all([api.getBook(id), api.getSimilarBooks(id, 3)])
      .then(([bookData, simData]) => {
        if (!active) return;
        if (bookData) setRemoteBook(bookData);
        if (Array.isArray(simData)) setRemoteSimilar(simData);
      })
      .catch(() => {
        // Fallback to local book data if backend is unavailable
      });

    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const book = remoteBook?.id === id ? remoteBook : fallbackBook;

  if (!book) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
        <h2 className="font-serif text-xl font-bold text-[#1E3557]">Book Not Found</h2>
        <p className="mt-2 text-sm text-[#68737D]">
          The requested book ID does not exist in the university catalog.
        </p>
        <Link
          to="/search"
          className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#1E3557] px-4 py-2 text-xs font-semibold text-white"
        >
          Back to Search Books
        </Link>
      </div>
    );
  }

  const saved = isInReadingList(book.id);
  const available = book.availableCopies > 0;
  const similarBooks = remoteSimilar ?? getSimilarBooks(book, books, 3);

  return (
    <div className="space-y-8">
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#365B7D] hover:text-[#1E3557]"
      >
        <ArrowLeft className="h-4 w-4" />
        Back
      </button>

      {/* Main Details Card */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
        <div className="flex flex-col gap-8 md:flex-row">
          {/* Cover */}
          <div className="mx-auto shrink-0 md:mx-0">
            <img
              src={getBookCoverUrl(book)}
              alt={`${book.title} cover`}
              className="h-80 w-56 rounded-lg border border-slate-200 object-cover shadow-md"
            />
          </div>

          {/* Info */}
          <div className="flex-1 space-y-5">
            <div>
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <span className="rounded bg-[#1E3557]/10 px-2.5 py-1 text-xs font-semibold text-[#1E3557]">
                  {book.category}
                </span>
                <span className="rounded bg-[#F5F6F4] px-2.5 py-1 text-xs font-medium text-[#263238]">
                  {book.difficulty} Level
                </span>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    available
                      ? 'bg-[#527C78]/15 text-[#3B5E5A]'
                      : 'border border-amber-200 bg-amber-50 text-amber-800'
                  }`}
                >
                  {available
                    ? `Available (${book.availableCopies} of ${book.totalCopies} copies)`
                    : `Currently Checked Out (0 of ${book.totalCopies} copies)`}
                </span>
              </div>

              <h2 className="font-serif text-2xl font-bold text-[#1E3557] sm:text-3xl">
                {book.title}
              </h2>
              <p className="mt-1.5 text-sm font-medium text-[#365B7D]">by {book.author}</p>

              <div className="mt-3 flex items-center gap-2">
                <div className="flex items-center gap-1">
                  <Star className="h-4 w-4 fill-[#B79555] text-[#B79555]" />
                  <span className="text-sm font-bold text-[#263238]">
                    {book.rating.toFixed(1)}
                  </span>
                </div>
                <span className="text-xs text-[#68737D]">
                  ({book.reviewCount} academic reviews)
                </span>
              </div>
            </div>

            <p className="text-sm leading-relaxed text-[#263238]">{book.description}</p>

            {/* Subject Tags */}
            <div className="flex flex-wrap gap-2">
              {book.subjects.map((subject) => (
                <span
                  key={subject}
                  className="rounded-md border border-slate-200 bg-[#F5F6F4] px-2.5 py-1 text-xs text-[#263238]"
                >
                  {subject}
                </span>
              ))}
            </div>

            {/* Metadata Grid */}
            <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-[#F5F6F4]/70 p-4 sm:grid-cols-2 lg:grid-cols-3">
              <div className="flex items-center gap-2.5 text-xs">
                <Hash className="h-4 w-4 text-[#365B7D]" />
                <div>
                  <p className="text-[#68737D]">ISBN</p>
                  <p className="font-semibold text-[#263238]">{book.isbn}</p>
                </div>
              </div>
              <div className="flex items-center gap-2.5 text-xs">
                <Building2 className="h-4 w-4 text-[#365B7D]" />
                <div>
                  <p className="text-[#68737D]">Publisher</p>
                  <p className="font-semibold text-[#263238]">{book.publisher}</p>
                </div>
              </div>
              <div className="flex items-center gap-2.5 text-xs">
                <Calendar className="h-4 w-4 text-[#365B7D]" />
                <div>
                  <p className="text-[#68737D]">Edition &amp; Year</p>
                  <p className="font-semibold text-[#263238]">
                    {book.edition} ({book.year})
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2.5 text-xs">
                <BookOpen className="h-4 w-4 text-[#365B7D]" />
                <div>
                  <p className="text-[#68737D]">Book ID / Pages</p>
                  <p className="font-semibold text-[#263238]">
                    {book.bookCode} • {book.pages} pp.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2.5 text-xs sm:col-span-2">
                <Layers className="h-4 w-4 text-[#527C78]" />
                <div>
                  <p className="text-[#68737D]">Shelf Location</p>
                  <p className="font-semibold text-[#1E3557]">
                    {book.shelfLocation.floor}, {book.shelfLocation.block},{' '}
                    {book.shelfLocation.rack}, {book.shelfLocation.shelf} ({book.shelfLocation.callNumber})
                  </p>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap gap-3 pt-1">
              <button
                type="button"
                onClick={() => toggleReadingList(book.id)}
                className={`inline-flex items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold transition-colors ${
                  saved
                    ? 'bg-[#527C78] text-white hover:bg-[#3f615e]'
                    : 'bg-[#1E3557] text-white hover:bg-[#365B7D]'
                }`}
              >
                {saved ? (
                  <>
                    <BookmarkCheck className="h-4 w-4" />
                    Saved in Reading List
                  </>
                ) : (
                  <>
                    <Bookmark className="h-4 w-4" />
                    Add to Reading List
                  </>
                )}
              </button>

              <Link
                to={`/qr-shelf-finder?bookId=${book.id}`}
                className="inline-flex items-center gap-2 rounded-lg border border-[#1E3557] bg-white px-5 py-2.5 text-sm font-semibold text-[#1E3557] transition-colors hover:bg-[#F5F6F4]"
              >
                <MapPin className="h-4 w-4 text-[#B79555]" />
                View Shelf Location
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Similar Books */}
      <section className="space-y-4">
        <h3 className="font-serif text-xl font-bold text-[#1E3557]">Similar Books</h3>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {similarBooks.map((sim) => (
            <BookCard
              key={sim.id}
              book={sim}
              badgeText={`${sim.similarityScore}% Similar`}
              reason={sim.similarityReason}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
